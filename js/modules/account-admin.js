// ===== وحدة حسابي ولوحة الإدارة الواحدة الموحّدة (v29): Paymob + Apple/Google Pay + البدائل الـ 3 بالتفصيل + سحب حصري للمدربين والمراكز + فيسبوك وجيميل خدمة العملاء + استيراد CSV + إنذار المدرب المتأخر =====
import { db } from "../config/firebase.js?v=31";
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
import { SPECIALTY_KEYS } from "../data/catalog.js?v=31";
import {
  openAdminBrandAssetsUploadModal,
  openBrandAssetsDownloadModal,
  openCertificateA4Modal as openCertA4Direct,
  releaseCoursePendingFunds,
  toggleCourseFundsFreeze,
  approveAndIssueCertificateFromBooking,
  ensureCourseGroupAndJoin
} from "./courses-system.js?v=31";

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

const ROLE_LABELS_AR = {
  seeker: "باحث عن عمل",
  company: "شركة",
  agency: "مكتب إلحاق عمالة",
  tourism: "شركة سياحة",
  service: "خدمات سفر وترجمة",
  trainer: "مدرب معتمد",
  center: "مركز تدريب / أكاديمية"
};

const CURRENCY_PRESETS = [
  { val: "ج.م", label: "جنيه مصري (ج.م)" },
  { val: "ر.س", label: "ريال سعودي (ر.س)" },
  { val: "د.إ", label: "درهم إماراتي (د.إ)" },
  { val: "د.ك", label: "دينار كويتي (د.ك)" },
  { val: "ر.ق", label: "ريال قطري (ر.ق)" },
  { val: "$", label: "دولار أمريكي ($)" }
];

const BUSINESS_ROLES = ["company", "agency", "tourism", "service"];
const TRAINING_ROLES = ["trainer", "center"];

let lastRenderedCtx = null;
let rbacListenerBound = false;

function getCur(ctx) {
  return ctx?.getCurrency?.() || ctx?.s?.transferSettings?.currencySymbol || window.AfaqCore?.getCurrency?.() || ctx?.core?.()?.t?.("egp") || "ج.م";
}

function getAccessState(ctx) {
  const rbac = window.AfaqRBAC;
  const isSuper = Boolean(ctx?.isSuperAdmin && ctx.isSuperAdmin()) || Boolean(rbac?.isSuper());
  const isStaff = isSuper || Boolean(rbac?.isStaff());
  const can = (perm) => {
    if (isSuper) return true;
    if (perm === "staff" || perm === "audit") return false;
    return Boolean(rbac?.can(perm));
  };
  return { isSuper, isStaff, can, dept: isSuper ? "المدير العام (Super Admin)" : (rbac?.get()?.dept || "موظف إدارة") };
}

export function renderAccountExtrasView(ctx) {
  lastRenderedCtx = ctx;
  if (!rbacListenerBound) {
    rbacListenerBound = true;
    window.addEventListener("afaq-rbac-ready", () => {
      if (lastRenderedCtx && document.getElementById("step3AccountExtra")) {
        renderAccountExtrasView(lastRenderedCtx);
      }
    });
  }

  const container = document.getElementById("step3AccountExtra");
  if (!container) return;
  const { core, s, isUnverifiedBusiness } = ctx;
  const { state, t } = core();
  if (!state.user || !state.userData) {
    container.innerHTML = "";
    return;
  }

  const access = getAccessState(ctx);
  const role = state.userData?.role || "seeker";
  const isSeeker = role === "seeker" && !access.isStaff;
  const isBusiness = BUSINESS_ROLES.includes(role);
  const isTraining = TRAINING_ROLES.includes(role);
  const showVerifyTab = !isSeeker && !access.isSuper;
  const isVerifiedAccount = Boolean(state.userData?.verified) || access.isStaff || isSeeker;
  const needsVerifyLock = !isVerifiedAccount || Boolean(isUnverifiedBusiness && isUnverifiedBusiness() && !access.isStaff);

  const primaryTabId = isBusiness ? "business_studio" : isTraining ? "training_studio" : "portfolio";
  const validTabs = [primaryTabId, "wallet", "settings"];
  if (showVerifyTab) validTabs.push("verify");
  if (access.isStaff) validTabs.push("admin");

  if (s.accountSubTab === "admin" && !access.isStaff) s.accountSubTab = primaryTabId;
  if (s.accountSubTab === "verify" && !showVerifyTab) s.accountSubTab = primaryTabId;
  if (!validTabs.includes(s.accountSubTab)) {
    s.accountSubTab = needsVerifyLock && showVerifyTab ? "verify" : (access.isStaff && !s.accountSubTab ? "admin" : primaryTabId);
  }

  const primaryTabLabel = isBusiness
    ? "🏢 صفحتي الرسمية"
    : isTraining
      ? "🎓 استوديو التدريب"
      : t("accTabPortfolio");

  container.innerHTML = `
    ${needsVerifyLock ? `
      <div class="expiry-banner danger" style="margin-top:10px;margin-bottom:6px">
        🔒 <b>حسابك مقفول لحين التوثيق (${ROLE_LABELS_AR[role] || role}):</b><br/>
        لا يُسمح بأي نشر أو إضافة كورسات أو بث محاضرات أو طلب عمالة إلا بعد رفع أوراقك من تبويب <b>«التوثيق»</b> وموافقة إدارة آفاق.
      </div>
    ` : ""}

    <div class="sub-tabs" style="margin-top:12px">
      <button class="sub-tab-btn ${s.accountSubTab === primaryTabId ? "active" : ""}" data-acctab="${primaryTabId}">${primaryTabLabel}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "wallet" ? "active" : ""}" data-acctab="wallet">${t("accTabWallet")}</button>
      ${showVerifyTab ? `<button class="sub-tab-btn ${s.accountSubTab === "verify" ? "active" : ""}" data-acctab="verify">${needsVerifyLock ? "🔒 " : "✅ "}${t("accTabVerify")}</button>` : ""}
      <button class="sub-tab-btn ${s.accountSubTab === "settings" ? "active" : ""}" data-acctab="settings">${t("accTabSettings")}</button>
      ${access.isStaff ? `<button class="sub-tab-btn ${s.accountSubTab === "admin" ? "active" : ""}" data-acctab="admin">🛡️ ${t("accTabAdmin")}</button>` : ""}
    </div>
    <div id="accountSubContent"></div>
  `;

  container.querySelectorAll("[data-acctab]").forEach((btn) =>
    btn.addEventListener("click", () => {
      s.accountSubTab = btn.dataset.acctab;
      renderAccountExtrasView(ctx);
    })
  );

  const body = document.getElementById("accountSubContent");
  if (s.accountSubTab === "portfolio") renderPortfolioSection(body, ctx);
  else if (s.accountSubTab === "business_studio") renderBusinessStudioSection(body, ctx, needsVerifyLock);
  else if (s.accountSubTab === "training_studio") renderTrainingStudioSection(body, ctx, needsVerifyLock);
  else if (s.accountSubTab === "wallet") renderWalletSection(body, ctx);
  else if (s.accountSubTab === "verify" && showVerifyTab) renderDynamicVerifyAndSubSection(body, ctx);
  else if (s.accountSubTab === "settings") renderAccountSettingsSection(body, ctx);
  else if (s.accountSubTab === "admin" && access.isStaff) renderAdminPanelSection(body, ctx, access);
}

// ===== 1-أ. استوديو المكاتب والشركات والسياحة =====
function renderBusinessStudioSection(body, ctx, needsVerifyLock) {
  const { core, s, compressImageFile, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast } = core();
  const u = state.userData;
  const role = u.role || "agency";
  const isCompany = role === "company";
  const myPage = (s.agencyPages || []).find((p) => p.id === state.user.uid) || {};

  let coverData = u.coverData || myPage.coverData || "";
  let logoData = u.logoData || myPage.logoBase64 || "";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #0B1F3A">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <div class="section-title" style="margin:0">🏢 استوديو صفحتك الرسمية (${ROLE_LABELS_AR[role] || role})</div>
          <div class="muted-xs">
            ${isCompany
              ? "حساب الشركات مجاني — يمكنك تصفح الباحثين عن عمل مباشرة وطلب العمالة من آفاق بشات متابعة مباشر (بدون نشر مباشر)."
              : "التسجيل والنشر مجاني حالياً بعد التوثيق — ويمكنك ⭐ تمييز أي إعلان وقت النشر أو بعده لتصدّر الرئيسية."}
          </div>
        </div>
        ${needsVerifyLock
          ? `<button type="button" id="bsGoVerifyBtn" class="btn-danger btn-sm">🔒 وثّق حسابك لتفعيل الصفحة</button>`
          : (isCompany
              ? `<button type="button" id="bsOpenFbPageBtn" class="btn-primary btn-sm">👁️ معاينة صفحة شركتي</button>`
              : `<button type="button" id="bsOpenFbPageBtn" class="btn-primary btn-sm">🚀 فتح صفحتي الرسمية والنشر الآن</button>`)}
      </div>

      ${needsVerifyLock ? `
        <div class="note-box" style="background:#FEF2F2;border-color:#FCA5A5;color:#991B1B;margin-bottom:10px">
          ⛔ <b>الحساب مقفول لحين التوثيق:</b> جهّز بيانات صفحتك الآن كمسوّدة، ولن تظهر للجمهور إلا بعد رفع أوراقك في تبويب «التوثيق» وموافقة إدارة آفاق.
        </div>
      ` : (isCompany ? `
        <div class="company-info-banner" style="margin-bottom:10px">
          🏬 <b>نظام الشركات (داخل وخارج مصر):</b> حسابك مسجّل ومعتمد لدينا، ولا يُتاح النشر المباشر للشركات — يمكنك تصفح «الباحثون عن عمل» مباشرة أو إرسال «طلب عمالة من آفاق» ليُفتح شات مباشر مع إدارة آفاق.
        </div>
      ` : "")}

      <div class="pro-studio-cover" id="bsCoverPrev" style="${coverData ? `background-image:url('${escapeHtml(coverData)}');color:#fff;text-shadow:0 1px 4px #000` : ""}">
        ${coverData ? "غلاف الصفحة محمّل ✅" : "صورة غلاف الصفحة (Cover) — اضغط الزر بالأسفل للرفع"}
      </div>

      <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <label class="btn-outline btn-sm" style="cursor:pointer;flex:1;text-align:center">🖼️ رفع صورة الغلاف (Cover)<input type="file" id="bsCoverFile" accept="image/*" style="display:none" /></label>
        <label class="btn-outline btn-sm" style="cursor:pointer;flex:1;text-align:center">🏷️ رفع اللوجو الرسمي<input type="file" id="bsLogoFile" accept="image/*" style="display:none" /></label>
      </div>

      <form id="bsPageForm">
        <input type="text" id="bsName" class="input" required value="${escapeHtml(getLocalizedText(myPage.name) || u.name || "")}" placeholder="الاسم الرسمي للمكتب أو الشركة *" />
        <input type="text" id="bsTagline" class="input" value="${escapeHtml(u.tagline || "")}" placeholder="شعار مختصر جذاب" />
        <textarea id="bsBio" class="textarea" rows="2" placeholder="نبذة رسمية عن المكتب/الشركة والخدمات...">${escapeHtml(u.bio || getLocalizedText(myPage.about) || "")}</textarea>
        <div class="form-row">
          <input type="text" id="bsCity" class="input" value="${escapeHtml(u.city || getLocalizedText(myPage.city) || "")}" placeholder="الدولة / المحافظة" />
          <input type="text" id="bsLicense" class="input" value="${escapeHtml(u.licenseNumber || myPage.license || "")}" placeholder="رقم الترخيص / السجل التجاري" />
        </div>
        <input type="text" id="bsAddress" class="input" value="${escapeHtml(u.address || getLocalizedText(myPage.address) || "")}" placeholder="العنوان التفصيلي للمقر" />
        <div class="form-row">
          <input type="tel" id="bsPhone" class="input" value="${escapeHtml(u.phone || myPage.phone || "")}" placeholder="رقم الهاتف" />
          <input type="tel" id="bsWa" class="input" value="${escapeHtml(u.whatsapp || "")}" placeholder="واتساب (مثل 2010...)" />
        </div>
        <input type="text" id="bsHours" class="input" value="${escapeHtml(u.workingHours || getLocalizedText(myPage.workingHours) || "")}" placeholder="مواعيد العمل" />
        <input type="text" id="bsServices" class="input" value="${escapeHtml((u.services || []).join("، "))}" placeholder="الخدمات / مجالات العمل (افصل بفاصلة)" />
        <input type="text" id="bsCountries" class="input" value="${escapeHtml((u.countries || []).join("، "))}" placeholder="الدول (افصل بفاصلة: السعودية، الإمارات، الكويت...)" />
        <button type="submit" id="bsSaveBtn" class="btn-primary full-width">💾 حفظ بيانات صفحتي الرسمية</button>
      </form>
    </div>
  `;

  body.querySelector("#bsGoVerifyBtn")?.addEventListener("click", () => { s.accountSubTab = "verify"; renderAccountExtrasView(ctx); });
  body.querySelector("#bsOpenFbPageBtn")?.addEventListener("click", () => window.AfaqProHome?.openEntityPage(state.user.uid));

  body.querySelector("#bsCoverFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    coverData = await compressImageFile(f, 950, 520, 0.72);
    const p = body.querySelector("#bsCoverPrev");
    p.style.backgroundImage = `url('${coverData}')`;
    p.style.color = "#fff";
    p.textContent = "تم تجهيز الغلاف — اضغط حفظ بالأسفل ✅";
  });

  body.querySelector("#bsLogoFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    logoData = await compressImageFile(f, 320, 320, 0.78);
    showToast("تم تجهيز اللوجو — اضغط حفظ بالأسفل ✓");
  });

  body.querySelector("#bsPageForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = body.querySelector("#bsSaveBtn");
    btn.disabled = true;
    try {
      const splitList = (v) => v.split(/[،,]/).map((x) => x.trim()).filter(Boolean);
      const nameVal = body.querySelector("#bsName").value.trim();
      const cityVal = body.querySelector("#bsCity").value.trim();
      const addrVal = body.querySelector("#bsAddress").value.trim();
      const hoursVal = body.querySelector("#bsHours").value.trim();
      const bioVal = body.querySelector("#bsBio").value.trim();
      const servicesArr = splitList(body.querySelector("#bsServices").value);
      const countriesArr = splitList(body.querySelector("#bsCountries").value);

      const [nameBi, cityBi, addrBi, hoursBi, bioBi] = await Promise.all([
        core().createBilingualText(nameVal),
        core().createBilingualText(cityVal),
        core().createBilingualText(addrVal),
        core().createBilingualText(hoursVal),
        core().createBilingualText(bioVal)
      ]);

      const userPatch = {
        name: nameVal, companyName: nameBi, tagline: body.querySelector("#bsTagline").value.trim(),
        bio: bioVal, city: cityVal, address: addrVal,
        phone: body.querySelector("#bsPhone").value.trim(), whatsapp: body.querySelector("#bsWa").value.trim(),
        workingHours: hoursVal, licenseNumber: body.querySelector("#bsLicense").value.trim(),
        services: servicesArr, countries: countriesArr, coverData, logoData, updatedAtMs: Date.now()
      };

      await setDoc(doc(db, "users", state.user.uid), userPatch, { merge: true });
      await setDoc(doc(db, "agency_pages", state.user.uid), {
        ownerId: state.user.uid, officeType: role, verified: Boolean(u.verified), activated: Boolean(u.verified),
        name: nameBi, city: cityBi, address: addrBi, workingHours: hoursBi,
        phone: userPatch.phone, license: userPatch.licenseNumber, about: bioBi,
        logoBase64: logoData, coverData,
        services: servicesArr.map((sv) => ({ title: sv, price: "", desc: "" })),
        countries: countriesArr, updatedAtMs: Date.now()
      }, { merge: true });

      Object.assign(state.userData, userPatch);
      showToast("تم حفظ بيانات صفحتك الرسمية بنجاح ✓");
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });
}

// ===== 1-ب. استوديو المدرب والأكاديمية (بدون تمييز مدفوع — التسويق تتولاه آفاق) =====
function renderTrainingStudioSection(body, ctx, needsVerifyLock) {
  const { core, s, getEffectiveCourses, openTrainerAttendanceDashboard, getCoursesCtx, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText } = core();
  const u = state.userData;
  const role = u.role || "trainer";
  const isCenter = role === "center";
  const myCourses = (s.homePosts || []).filter((c) => (c.type === "course" || c.category === "courses") && c.trainerId === state.user.uid);

  body.innerHTML = `
    <div class="section-card" style="margin-top:0;border-inline-start:4px solid #c89d3c">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <div class="section-title" style="margin:0">🎨 لوجو الأونلاين وبنر قاعات الأوفلاين (للطباعة والتعليق)</div>
          <div class="muted-xs">
            ${isCenter
              ? "حمّل بنر منصة آفاق الرسمي واطبعه وعلّقه في القاعة الأوفلاين، وصوّر القاعة وارفعها من داشبورد الكورس."
              : "يُدمج لوجو منصة آفاق تلقائياً وإجبارياً داخل كل شرائح البريزنتيشن والـ PDF في القاعة الأونلاين."}
            • <b>تُنشر الكورسات وتُسوّق باسم منصة آفاق بالكامل.</b>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" id="tsBrandKitBtn" class="btn-gold btn-sm">📥 تحميل اللوجو والبنر</button>
          ${!needsVerifyLock ? `<button type="button" id="tsOpenMyPageBtn" class="btn-outline btn-sm">📄 صفحتي الرسمية</button>` : ""}
        </div>
      </div>
    </div>

    ${needsVerifyLock ? `
      <div class="section-card" style="border:1.5px solid #DC2626;background:#FEF2F2;text-align:center;padding:22px 14px">
        <div style="font-size:28px;margin-bottom:6px">🔒</div>
        <div style="font-weight:800;font-size:15px;color:#991B1B;margin-bottom:6px">استوديو إنشاء الكورسات والبث مقفول لحين التوثيق</div>
        <p class="muted-sm" style="color:#7F1D1D;margin-bottom:12px">
          لا يمكن لـ <b>${ROLE_LABELS_AR[role] || role}</b> إضافة كورسات أو فتح بث مباشر إلا بعد رفع أوراق الاعتماد وموافقة إدارة آفاق.
        </p>
        <button type="button" id="tsGoVerifyBtn" class="btn-primary">الانتقال لرفع أوراق التوثيق الآن ←</button>
      </div>
    ` : `
      <div id="tsCourseBuilderMount"></div>

      <div class="section-card">
        <div class="section-title">📚 كورساتي وداشبورد الحضور (${myCourses.length})</div>
        ${myCourses.length ? myCourses.map((c) => {
          const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
          const stBadge = c.cancelled
            ? `<span class="status-badge status-rejected">⛔ ملغي</span>`
            : c.approvalStatus === "approved"
              ? `<span class="status-badge status-approved">✓ منشور باسم آفاق</span>`
              : c.approvalStatus === "rejected"
                ? `<span class="status-badge status-rejected">✕ مرفوض</span>`
                : `<span class="status-badge status-pending">⏳ بانتظار موافقة الإدارة</span>`;
          return `
            <div class="admin-audit-card">
              <div class="applicant-head">
                <div>
                  <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                  <div class="muted-xs">
                    ${c.deliveryMode === "offline" ? "📍 أوفلاين" : c.deliveryMode === "hybrid" ? "🔄 هجين" : "🎥 أونلاين"}
                    • 📅 ${escapeHtml(c.startDate || "-")} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)} - ${escapeHtml(c.timeTo || "")}` : ""}
                  </div>
                </div>
                ${stBadge}
              </div>
              <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
                <button type="button" class="btn-primary btn-sm btn-ts-open-dash" data-cid="${c.id}">📋 داشبورد الحضور والقاعة اللايف</button>
                ${isOff ? `<button type="button" class="btn-gold btn-sm btn-ts-off-media" data-cid="${c.id}" data-ctitle="${escapeHtml(getLocalizedText(c.title))}">📸 رفع صور وفيديو المحاضرة الأوفلاين</button>` : ""}
              </div>
            </div>
          `;
        }).join("") : `<p class="muted-sm">لم تقم برفع أي كورس بعد — استخدم النموذج أعلاه لإضافة أول كورس بجدوله الكامل.</p>`}
      </div>
    `}
  `;

  body.querySelector("#tsBrandKitBtn")?.addEventListener("click", () => openBrandAssetsDownloadModal(getCoursesCtx ? getCoursesCtx() : ctx));
  body.querySelector("#tsOpenMyPageBtn")?.addEventListener("click", () => window.AfaqProHome?.openEntityPage(state.user.uid));
  body.querySelector("#tsGoVerifyBtn")?.addEventListener("click", () => { s.accountSubTab = "verify"; renderAccountExtrasView(ctx); });

  if (!needsVerifyLock) {
    const mountEl = body.querySelector("#tsCourseBuilderMount");
    if (mountEl && window.AfaqStudios?.renderCourseBuilder) {
      window.AfaqStudios.renderCourseBuilder(mountEl, state.user, state.userData, async () => {
        await loadAllData();
        renderTrainingStudioSection(body, ctx, false);
      });
    }

    body.querySelectorAll(".btn-ts-open-dash").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = (getEffectiveCourses ? getEffectiveCourses() : myCourses).find((x) => x.id === btn.dataset.cid) || myCourses.find((x) => x.id === btn.dataset.cid);
        if (c && openTrainerAttendanceDashboard) openTrainerAttendanceDashboard(c, getCoursesCtx());
      });
    });

    body.querySelectorAll(".btn-ts-off-media").forEach((btn) => {
      btn.addEventListener("click", () => window.AfaqOfflineMedia?.open(btn.dataset.cid, btn.dataset.ctitle, { isAdmin: false }));
    });
  }
}

// ===== 1-ج. البورتفوليو الفردي للباحث عن عمل + الإعلان المميز + الشهادات A4 =====
function renderPortfolioSection(body, ctx) {
  const {
    core, s, compressImageFile, openSingleCVPreview,
    mergeUserCertificates, getCoursesCtx, openCertificateA4Modal,
    openHardcopyCertModal, getHardcopyCertPrice, getFeaturedPlanPrice,
    openFeaturePlanModal, openPostJobModal, formatDateShort
  } = ctx;
  const { state, t, escapeHtml, getLocalizedText } = core();
  const cur = getCur(ctx);
  const u = state.userData;
  const p = u.portfolio || {};
  const afaqCerts = mergeUserCertificates
    ? mergeUserCertificates(u.afaqCertificates || [])
    : (Array.isArray(u.afaqCertificates) ? u.afaqCertificates : []);
  const hcPrice = getHardcopyCertPrice ? getHardcopyCertPrice() : 300;
  const p7 = getFeaturedPlanPrice ? getFeaturedPlanPrice(7) : 100;
  const p30 = getFeaturedPlanPrice ? getFeaturedPlanPrice(30) : 250;

  const mySeekerAds = (s.jobs || []).filter((j) => j.category === "seeker" && j.posterId === state.user.uid);
  const activeFeaturedAd = mySeekerAds.find((j) => j.featured && (!j.featuredUntilMs || Number(j.featuredUntilMs) > Date.now()));
  const latestNormalAd = mySeekerAds.find((j) => !j.featured || (j.featuredUntilMs && Number(j.featuredUntilMs) <= Date.now()));

  s.tempPhotoBase64 = p.photoBase64 || "";
  s.draftExperiences = Array.isArray(p.experiences) ? [...p.experiences] : [];
  s.draftCertificates = Array.isArray(p.certificates) ? [...p.certificates] : [];

  const drawExps = () => {
    const box = document.getElementById("expsListBox");
    if (!box) return;
    box.innerHTML = s.draftExperiences.map((ex, i) => `
      <div class="repeater-item">
        <div><div style="font-size:13px;font-weight:700;color:var(--navy)">${escapeHtml(ex.role)}</div><div class="muted-xs">${escapeHtml(ex.company || "")}${ex.period ? ` • ${escapeHtml(ex.period)}` : ""}</div></div>
        <button type="button" class="btn-danger-outline btn-rem-exp" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-exp").forEach((b) => b.addEventListener("click", () => { s.draftExperiences.splice(Number(b.dataset.i), 1); drawExps(); }));
  };

  const drawCerts = () => {
    const box = document.getElementById("certsListBox");
    if (!box) return;
    box.innerHTML = s.draftCertificates.map((c, i) => `
      <div class="repeater-item">
        <div><div style="font-size:13px;font-weight:700;color:var(--navy)">${escapeHtml(c.title)}</div><div class="muted-xs">${escapeHtml(c.issuer || "")}${c.year ? ` • ${escapeHtml(c.year)}` : ""}</div></div>
        <button type="button" class="btn-danger-outline btn-rem-cert" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-cert").forEach((b) => b.addEventListener("click", () => { s.draftCertificates.splice(Number(b.dataset.i), 1); drawCerts(); }));
  };

  body.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #D4AF37;background:linear-gradient(135deg,#FFFDF5,#FFFBEB)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <div class="section-title" style="margin:0;color:#92400E">⭐ الإعلان المميز للباحثين عن عمل</div>
        ${activeFeaturedAd ? `<span class="featured-ribbon">⭐ مميز حتى ${formatDateShort(activeFeaturedAd.featuredUntilMs)}</span>` : `<span class="status-badge status-new">7 أيام: ${p7} ${cur} • شهر: ${p30} ${cur}</span>`}
      </div>
      <p class="muted-xs" style="color:#78350F;line-height:1.65;margin-bottom:9px">
        اجعل إعلانك وملف الـ CV يظهران بشارة ذهبية في <b>الشاشة الرئيسية</b> وفي <b>أول قائمة البحث</b> أمام الشركات ومكاتب إلحاق العمالة.
      </p>
      <div class="actions-row" style="margin-top:0;flex-wrap:wrap">
        ${latestNormalAd ? `<button type="button" id="btnPfBoostExistingAd" class="btn-gold btn-sm">⭐ ميّز إعلانك المنشور الآن</button>` : ""}
        <button type="button" id="btnPfCreateFeaturedAd" class="btn-primary btn-sm">🚀 نشر إعلان باحث مميز الآن (7 أيام / شهر)</button>
      </div>
    </div>

    <div class="section-card">
      <div class="section-title">${t("portfolioTitle")}</div>
      <p class="muted-sm">${t("portfolioSubtitle")}</p>

      ${afaqCerts.length ? `
        <div style="margin:12px 0">
          <div class="form-label">🏅 ${t("afaqCertsHeading")} (تم تدريبه بواسطة آفاق)</div>
          ${afaqCerts.map((ac, idx) => `
            <div class="afaq-cert-card">
              <div class="afaq-cert-card-title">✓ ${escapeHtml(ac.courseTitleEn || ac.courseTitle || "Afaq Course")}</div>
              <div class="afaq-cert-card-meta">
                <b>تم تدريبه بواسطة منصة آفاق للتدريب</b> • كود التحقق: <b>${escapeHtml(ac.code)}</b> • ${escapeHtml(ac.issueDate || "")}
                ${ac.studentNameEn ? `<br/>الاسم بالشهادة: <b dir="ltr">${escapeHtml(ac.studentNameEn)}</b>` : ""}
              </div>
              <div class="actions-row" style="margin-top:8px">
                <button type="button" class="btn-primary btn-sm btn-pf-view-cert" data-cidx="${idx}">🏅 عرض وطباعة الشهادة (A4)</button>
                <button type="button" class="btn-gold btn-sm btn-pf-hardcopy-cert" data-cidx="${idx}">📦 طلبها ورقياً (${hcPrice} ${cur})</button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : ""}

      <form id="portfolioForm">
        <div class="form-group">
          <label class="form-label">${t("photoLabel")}</label>
          <div class="photo-upload-row">
            <img id="portfolioAvatarPreview" class="avatar-preview" src="${s.tempPhotoBase64 || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}" alt="Avatar" />
            <input type="file" id="inpPortfolioPhoto" accept="image/*" style="font-size:12px;max-width:100%" />
          </div>
        </div>
        <div class="form-group"><label class="form-label">${t("fullName")}</label><input type="text" id="pfFullName" class="input" required value="${escapeHtml(getLocalizedText(p.fullName) || u.name || "")}" /></div>
        <div class="form-group"><label class="form-label">${t("jobTitleLabel")}</label><input type="text" id="pfJobTitle" list="professionsCatalogList" class="input" required placeholder="${t("jobTitlePlaceholder")}" value="${escapeHtml(getLocalizedText(p.jobTitle))}" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("specialtyLabel")}</label><select id="pfSpecialty" class="select-input">${SPECIALTY_KEYS.map((k) => `<option value="${k}" ${p.specialty === k ? "selected" : ""}>${t(k)}</option>`).join("")}</select></div>
          <div class="form-group"><label class="form-label">${t("experienceYears")}</label><input type="number" id="pfExpYears" class="input" min="0" max="60" value="${escapeHtml(p.experienceYears ?? "")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("educationLabel")}</label><input type="text" id="pfEducation" class="input" placeholder="${t("educationPlaceholder")}" value="${escapeHtml(getLocalizedText(p.education))}" /></div>
          <div class="form-group"><label class="form-label">${t("languagesLabel")}</label><input type="text" id="pfLanguages" class="input" placeholder="${t("languagesPlaceholder")}" value="${escapeHtml(getLocalizedText(p.languages))}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="pfCity" class="input" placeholder="${t("cityPlaceholder")}" value="${escapeHtml(getLocalizedText(p.city))}" /></div>
          <div class="form-group"><label class="form-label">${t("phoneLabel")}</label><input type="tel" id="pfPhone" class="input" required placeholder="${t("phonePlaceholder")}" value="${escapeHtml(p.phone || "")}" /></div>
        </div>
        <div class="form-group"><label class="form-label">${t("passportStatus")}</label><select id="pfPassport" class="select-input">${PASSPORT_STATUSES.map((ps) => `<option value="${ps.value}" ${p.passportStatus === ps.value ? "selected" : ""}>${t(ps.key)}</option>`).join("")}</select></div>
        <div class="form-group"><label class="form-label">${t("bioLabel")}</label><textarea id="pfBio" class="textarea" placeholder="${t("bioPlaceholder")}">${escapeHtml(getLocalizedText(p.bio))}</textarea></div>
        <div class="form-group"><label class="form-label">${t("skillsLabel")}</label><input type="text" id="pfSkills" class="input" placeholder="${t("skillsPlaceholder")}" value="${escapeHtml(getLocalizedText(p.skills))}" /></div>

        <div class="doc-capture-box">
          <div class="form-label">${t("experiencesHeading")}</div>
          <input type="text" id="inpExpRole" class="input" style="margin-bottom:6px" placeholder="${t("expRolePlaceholder")}" />
          <div class="form-row">
            <input type="text" id="inpExpComp" class="input" style="margin-bottom:0" placeholder="${t("expCompanyPlaceholder")}" />
            <input type="text" id="inpExpPeriod" class="input" style="margin-bottom:0" placeholder="${t("expPeriodPlaceholder")}" />
          </div>
          <button type="button" id="btnAddExpItem" class="btn-outline btn-sm" style="margin-top:8px">${t("addExpBtn")}</button>
          <div id="expsListBox" style="margin-top:8px"></div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">${t("certsHeading")}</div>
          <input type="text" id="inpCertTitle" class="input" style="margin-bottom:6px" placeholder="${t("certNamePlaceholder")}" />
          <div class="form-row">
            <input type="text" id="inpCertIssuer" class="input" style="margin-bottom:0" placeholder="${t("certIssuerPlaceholder")}" />
            <input type="text" id="inpCertYear" class="input" style="margin-bottom:0" placeholder="${t("certYearPlaceholder")}" />
          </div>
          <button type="button" id="btnAddCertItem" class="btn-outline btn-sm" style="margin-top:8px">${t("addCertBtn")}</button>
          <div id="certsListBox" style="margin-top:8px"></div>
        </div>

        <div class="actions-row">
          <button type="submit" id="btnSavePortfolio" class="btn-primary full-width">${t("savePortfolio")}</button>
          ${p.jobTitle ? `<button type="button" id="btnPreviewMyCV" class="btn-outline full-width">${t("previewPrintCV")}</button>` : ""}
        </div>
      </form>
    </div>
  `;

  drawExps();
  drawCerts();

  document.getElementById("btnPfBoostExistingAd")?.addEventListener("click", () => {
    if (latestNormalAd && openFeaturePlanModal) openFeaturePlanModal("jobs", latestNormalAd.id, getLocalizedText(latestNormalAd.title));
  });
  document.getElementById("btnPfCreateFeaturedAd")?.addEventListener("click", () => {
    if (openPostJobModal) openPostJobModal("seeker", "", 7);
  });

  body.querySelectorAll(".btn-pf-view-cert").forEach((b) =>
    b.addEventListener("click", () => {
      const cert = afaqCerts[Number(b.dataset.cidx)];
      if (cert) { const fn = openCertA4Direct || openCertificateA4Modal; if (fn) fn(cert, getCoursesCtx()); }
    })
  );
  body.querySelectorAll(".btn-pf-hardcopy-cert").forEach((b) =>
    b.addEventListener("click", () => {
      const cert = afaqCerts[Number(b.dataset.cidx)];
      if (cert && openHardcopyCertModal) openHardcopyCertModal(cert, getCoursesCtx());
    })
  );

  document.getElementById("btnAddExpItem").addEventListener("click", () => {
    const role = document.getElementById("inpExpRole").value.trim();
    if (!role) return;
    s.draftExperiences.push({ role, company: document.getElementById("inpExpComp").value.trim(), period: document.getElementById("inpExpPeriod").value.trim() });
    document.getElementById("inpExpRole").value = "";
    document.getElementById("inpExpComp").value = "";
    document.getElementById("inpExpPeriod").value = "";
    drawExps();
  });

  document.getElementById("btnAddCertItem").addEventListener("click", () => {
    const title = document.getElementById("inpCertTitle").value.trim();
    if (!title) return;
    s.draftCertificates.push({ title, issuer: document.getElementById("inpCertIssuer").value.trim(), year: document.getElementById("inpCertYear").value.trim() });
    document.getElementById("inpCertTitle").value = "";
    document.getElementById("inpCertIssuer").value = "";
    document.getElementById("inpCertYear").value = "";
    drawCerts();
  });

  document.getElementById("inpPortfolioPhoto").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempPhotoBase64 = await compressImageFile(file, 240, 280, 0.72);
    document.getElementById("portfolioAvatarPreview").src = s.tempPhotoBase64;
  });

  document.getElementById("portfolioForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSavePortfolio");
    btn.disabled = true;
    btn.textContent = t("translatingSaving");
    try {
      const [fullNameBi, jobTitleBi, eduBi, langBi, cityBi, bioBi, skillsBi] = await Promise.all([
        core().createBilingualText(document.getElementById("pfFullName").value),
        core().createBilingualText(document.getElementById("pfJobTitle").value),
        core().createBilingualText(document.getElementById("pfEducation").value),
        core().createBilingualText(document.getElementById("pfLanguages").value),
        core().createBilingualText(document.getElementById("pfCity").value),
        core().createBilingualText(document.getElementById("pfBio").value),
        core().createBilingualText(document.getElementById("pfSkills").value)
      ]);
      const portfolio = {
        fullName: fullNameBi, jobTitle: jobTitleBi, specialty: document.getElementById("pfSpecialty").value,
        experienceYears: Number(document.getElementById("pfExpYears").value || 0),
        education: eduBi, languages: langBi, city: cityBi, phone: document.getElementById("pfPhone").value.trim(),
        email: state.user.email, passportStatus: document.getElementById("pfPassport").value,
        bio: bioBi, skills: skillsBi, experiences: s.draftExperiences, certificates: s.draftCertificates,
        photoBase64: s.tempPhotoBase64 || "", updatedAtMs: Date.now()
      };
      await setDoc(doc(db, "users", state.user.uid), { portfolio }, { merge: true });
      state.userData.portfolio = portfolio;
      core().showToast(t("portfolioSaved"));
      renderPortfolioSection(body, ctx);
    } catch (err) { core().showToast(err.message); }
    finally { btn.disabled = false; btn.textContent = t("savePortfolio"); }
  });

  document.getElementById("btnPreviewMyCV")?.addEventListener("click", () =>
    openSingleCVPreview(state.userData.portfolio, state.user.email, afaqCerts, state.user.uid)
  );
}

// ===== 2. المحفظة (v29): Paymob الأساسي (فيزا + Apple Pay + Google Pay + محافظ) + الـ 3 بدائل بالتفصيل + سحب حصري للمدربين والمراكز (بنك / محفظة فقط) =====
function renderWalletSection(body, ctx) {
  const { core, s, compressImageFile, loadAllData, getCourseCommissionPct } = ctx;
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  const role = state.userData?.role || "seeker";
  const isTrainingProvider = TRAINING_ROLES.includes(role);
  const availableBal = Number(state.userData?.balanceEGP || 0);
  const pendingBal = Number(state.userData?.pendingBalanceEGP || 0);
  const commPct = getCourseCommissionPct ? getCourseCommissionPct() : 15;
  const ts = s.transferSettings || {};
  const paymobWorker = String(ts.paymobWorkerUrl || "").trim().replace(/\/+$/, "");
  const paymobDirectLink = String(ts.paymobPaymentLink || "").trim();
  const applePayOn = ts.paymobApplePayEnabled !== false;
  const googlePayOn = ts.paymobGooglePayEnabled !== false;
  const paymobOn = ts.paymobEnabled === true; // تظهر بوابة Paymob فقط لو الإدارة فعّلتها صراحةً

  // دعم التعبئة التلقائية عند التحويل من حجز كورس أو جدية 100 ج.م أو تمييز إعلان
  const prefillAmt = Number(s.walletPrefillAmount || 0);
  const prefillReason = String(s.walletPrefillReason || "").trim();
  s.tempWalletProofBase64 = "";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      ${prefillAmt > 0 ? `
        <div class="expiry-banner warn" style="margin-bottom:10px">
          ⚡ <b>مطلوب شحن مبلغ ${prefillAmt} ${cur}</b>${prefillReason ? ` لإتمام: <b>${escapeHtml(prefillReason)}</b>` : ""} — تم تجهيز المبلغ لك بالأسفل.
        </div>
      ` : ""}

      <div class="wallet-box" style="margin-bottom:10px">
        <span>${isTrainingProvider ? "💳 الرصيد المتاح / القابل للسحب" : "💳 رصيد محفظتك الحالي"}</span>
        <span class="wallet-amount">${availableBal} ${cur}</span>
      </div>

      ${isTrainingProvider ? `
        <div class="wallet-box" style="background:#FFFBEB;border:1px solid #F59E0B;margin-bottom:12px">
          <div>
            <div style="font-weight:800;color:#92400E">⏳ الرصيد المعلّق (مستحقات الكورسات الجارية)</div>
            <div class="muted-xs" style="color:#78350F">صافي مستحقاتك بعد عمولة آفاق (${commPct}%) — يُتاح للسحب بعد انتهاء الكورس واعتماده.</div>
          </div>
          <span class="wallet-amount" style="color:#B45309">${pendingBal} ${cur}</span>
        </div>
      ` : ""}

      ${paymobOn ? `
      <!-- الإيداع الأساسي الفوري عبر Paymob (Visa / Mastercard / Apple Pay / Google Pay / E-Wallets) -->
      <div class="pay-method-card primary-paymob">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px">
          <div class="section-title" style="color:#1E3A8A;margin:0">⚡ الإيداع الفوري عبر بوابة Paymob (الأساسي)</div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;font-size:10.5px;font-weight:800">
            <span style="background:#0B1F3A;color:#fff;padding:2px 7px;border-radius:6px">VISA / MC</span>
            ${applePayOn ? `<span style="background:#000;color:#fff;padding:2px 7px;border-radius:6px"> Apple Pay</span>` : ""}
            ${googlePayOn ? `<span style="background:#1A73E8;color:#fff;padding:2px 7px;border-radius:6px">G Pay</span>` : ""}
          </div>
        </div>
        <p class="muted-xs" style="margin-bottom:10px;color:#1E40AF;line-height:1.6">
          اشحن محفظتك فوراً عبر <b>Paymob</b> باستخدام الفيزا / ماستركارد${applePayOn ? " أو <b>Apple Pay</b>" : ""}${googlePayOn ? " أو <b>Google Pay</b>" : ""} أو المحافظ الإلكترونية.
        </p>
        <form id="paymobAutoForm">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">مبلغ الإيداع (${cur}) *</label>
              <input type="number" id="inpPaymobAmount" class="input" min="10" required placeholder="200" value="${prefillAmt > 0 ? prefillAmt : ""}" />
            </div>
            <div class="form-group">
              <label class="form-label">وسيلة الدفع عبر Paymob</label>
              <select id="inpPaymobMethod" class="select-input">
                <option value="card">💳 فيزا / ماستركارد (Visa / Mastercard)</option>
                ${applePayOn ? `<option value="apple_pay"> Apple Pay (عبر Paymob)</option>` : ""}
                ${googlePayOn ? `<option value="google_pay">🟢 Google Pay (عبر Paymob)</option>` : ""}
                <option value="wallet">📱 محفظة إلكترونية (فودافون / اتصالات / أورنج)</option>
              </select>
            </div>
          </div>
          <div id="paymobWalletPhoneWrap" class="form-group hidden">
            <label class="form-label">رقم المحفظة الإلكترونية *</label>
            <input type="tel" id="inpPaymobPhone" class="input" placeholder="01xxxxxxxxx" value="${escapeHtml(state.userData?.portfolio?.phone || state.userData?.phone || "")}" />
          </div>
          <button type="submit" id="btnPaymobPayNow" class="btn-success full-width" style="padding:11px;font-size:14px">
            ⚡ التحويل للدفع والإيداع فوراً عبر Paymob
          </button>
        </form>
      </div>
      ` : ""}

      <!-- الإيداع اليدوي (v30): محفظة إلكترونية / إنستا باي / حساب بنكي — نسخ بلمسة + مهلة 10 دقائق -->
      <div class="pay-method-card manual-deposit-card" id="manualDepositCard">
        <div class="md-head">
          <div class="section-title" style="margin:0">🏦 شحن المحفظة بالتحويل</div>
          <div class="md-timer" id="mdTimer" aria-live="polite" title="مهلة إتمام التحويل">⏳ <span id="mdTimerText" dir="ltr">10:00</span></div>
        </div>
        <div class="md-timer-bar"><span id="mdTimerBar"></span></div>
        <p class="muted-xs" style="margin:6px 0 8px;line-height:1.6">اختار وسيلة التحويل، انسخ البيانات بلمسة، حوّل المبلغ، وبعدين ارفع صورة الإيصال خلال <b>10 دقائق</b>.</p>

        <div class="md-owner-warn">
          ⚠️ <b>تنبيه مهم:</b> لازم التحويل يتم من محفظة أو حساب <b>باسم صاحب الحساب المسجّل على آفاق نفسه</b>${state.userData?.name ? ` (<b>${escapeHtml(state.userData.name)}</b>)` : ""}. أي تحويل من اسم شخص تاني بيتم رفضه ومش بيتضاف للرصيد.
        </div>

        <form id="topUpForm">
          <input type="hidden" id="inpTopUpMethod" value="ewallet" />
          <div class="md-methods" role="tablist" aria-label="وسيلة التحويل">
            <button type="button" class="md-method active" data-method="ewallet" role="tab">📱<span>محفظة إلكترونية</span></button>
            <button type="button" class="md-method" data-method="instapay" role="tab">⚡<span>إنستا باي</span></button>
            <button type="button" class="md-method" data-method="bank" role="tab">🏦<span>حساب بنكي</span></button>
          </div>

          <div id="walletReceiverInfoBox" class="md-receiver"></div>

          <div class="md-form-body">
            <div class="form-group">
              <label class="form-label">المبلغ اللي حوّلته (${cur}) *</label>
              <input type="number" id="inpTopUpAmount" class="input" min="10" required placeholder="500" value="${prefillAmt > 0 ? prefillAmt : ""}" />
            </div>
            <div id="walletDynamicFields"></div>
            <div class="form-group">
              <label class="form-label">📸 صورة إيصال / سكرين شوت التحويل (إلزامي) *</label>
              <input type="file" id="inpWalletProof" accept="image/*" required style="font-size:12px;max-width:100%" />
              <img id="walletProofPreview" class="doc-preview-img hidden" alt="Proof" />
            </div>
            <button type="submit" id="btnSendTopUp" class="btn-primary full-width">${t("sendTopUpBtn")}</button>
          </div>

          <div id="mdExpired" class="md-expired hidden">
            ⌛ <b>انتهت مهلة الـ 10 دقائق.</b> لو لسه ما حوّلتش، ابدأ مهلة جديدة. ولو حوّلت فعلاً، ابدأ مهلة جديدة وارفع الإيصال فوراً.
            <button type="button" id="btnMdRestart" class="btn-gold btn-sm" style="margin-top:8px">🔄 بدء مهلة جديدة (10 دقائق)</button>
          </div>
        </form>
      </div>
    </div>

    <!-- قسم السحب: حصري للمدربين ومراكز التدريب فقط (حساب بنكي أو محفظة إلكترونية فقط — خلال يوم عمل واحد) -->
    ${isTrainingProvider ? `
      <div class="section-card" style="border:1.5px solid #0B1F3A">
        <div class="section-title">⬇️ سحب مستحقات التدريب (حصري للمدربين ومراكز التدريب)</div>
        <div class="note-box" style="margin-top:8px;margin-bottom:10px">
          • السحب متاح من <b>الرصيد القابل للسحب</b> بعد انتهاء الكورس، ويُنفّذ خلال <b>يوم عمل واحد</b>.<br/>
          • وسائل السحب المتاحة: <b>حساب بنكي</b> أو <b>محفظة إلكترونية</b> (باسم صاحب الحساب المسجّل).
        </div>
        <form id="withdrawForm" style="margin-top:8px">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">المبلغ المطلوب سحبه (${cur}) *</label>
              <input type="number" id="inpWithdrawAmount" class="input" min="10" required placeholder="200" />
            </div>
            <div class="form-group">
              <label class="form-label">وسيلة استلام السحب *</label>
              <select id="inpWithdrawMethod" class="select-input">
                <option value="bank">🏦 حساب بنكي</option>
                <option value="ewallet">📱 محفظة إلكترونية</option>
              </select>
            </div>
          </div>
          <div id="withdrawDynamicFields"></div>
          <button type="submit" id="btnSendWithdraw" class="btn-primary full-width">إرسال طلب السحب للإدارة (التنفيذ خلال يوم عمل) ✓</button>
        </form>
      </div>
    ` : ""}
  `;

  // مسح prefill بعد قراءته
  s.walletPrefillAmount = 0;
  s.walletPrefillReason = "";

  // 1) Paymob
  const methodSel = document.getElementById("inpPaymobMethod");
  const phoneWrap = document.getElementById("paymobWalletPhoneWrap");
  methodSel?.addEventListener("change", () => phoneWrap?.classList.toggle("hidden", methodSel.value !== "wallet"));

  document.getElementById("paymobAutoForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const amountEGP = Number(document.getElementById("inpPaymobAmount")?.value || 0);
    const method = methodSel?.value || "card";
    const phone = (document.getElementById("inpPaymobPhone")?.value || state.userData?.portfolio?.phone || "01000000000").trim();
    if (amountEGP < 10) return showToast(`الحد الأدنى للإيداع 10 ${cur}.`);
    if (method === "wallet" && phone.length < 10) return showToast("أدخل رقم المحفظة الإلكترونية بشكل صحيح.");

    const btn = document.getElementById("btnPaymobPayNow");
    btn.disabled = true;
    btn.textContent = "⏳ جاري التحويل إلى بوابة Paymob الآمنة...";

    try {
      if (paymobWorker) {
        const res = await fetch(`${paymobWorker}/create-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountEGP, method, phone,
            userId: state.user.uid,
            userEmail: state.user.email,
            userName: state.userData?.name || "Afaq User"
          })
        });
        const data = await res.json();
        if (!res.ok || !data?.paymentUrl) throw new Error(data?.error || "تعذّر إنشاء رابط دفع Paymob");
        window.open(data.paymentUrl, "_blank", "noopener");
        showToast("تم فتح بوابة Paymob الآمنة — سينزل الرصيد فور إتمام الدفع ✓");
      } else if (paymobDirectLink) {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "topup",
          userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
          amountEGP, method: `paymob_${method}`, senderInfo: phone,
          reference: `Paymob (${method})`,
          status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
        }).catch(() => {});
        const sep = paymobDirectLink.includes("?") ? "&" : "?";
        window.open(`${paymobDirectLink}${sep}amount=${encodeURIComponent(amountEGP)}&method=${encodeURIComponent(method)}`, "_blank", "noopener");
        showToast("تم تحويلك لبوابة Paymob الآمنة لإتمام الإيداع ✓");
      } else {
        showToast(
          ctx.isSuperAdmin?.()
            ? "أضف رابط Paymob من لوحة الإدارة ← الرسوم والعملات ليتم التحويل الفوري."
            : "جاري ربط بوابة Paymob الآن — يمكنك الإيداع فوراً عبر أحد الخيارات البديلة بالأسفل (محفظة / إنستا باي / بنك)."
        );
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "⚡ التحويل للدفع والإيداع فوراً عبر Paymob";
    }
  });

  // 2) الإيداع اليدوي: بيانات الاستلام قابلة للنسخ بلمسة + مهلة 10 دقائق
  const DEPOSIT_WINDOW_MS = 10 * 60 * 1000;
  let depositStartedAt = Date.now();
  let depositDeadline = depositStartedAt + DEPOSIT_WINDOW_MS;
  let currentReceiver = { method: "ewallet", summary: "" };

  const cleanNum = (v) => String(v || "").replace(/\s+/g, "");
  const copyRow = (label, value, { ltr = true, clean = false } = {}) => {
    const v = String(value || "").trim();
    if (!v) {
      return `<div class="md-row md-row-empty"><span class="md-label">${label}</span><span class="md-val">لم يُحدَّد بعد من الإدارة</span></div>`;
    }
    const copyVal = clean ? cleanNum(v) : v;
    return `<button type="button" class="md-row copy-row" data-copy="${escapeHtml(copyVal)}" data-label="${escapeHtml(label)}">
      <span class="md-label">${label}</span>
      <span class="md-val"${ltr ? ' dir="ltr"' : ""}>${escapeHtml(v)}</span>
      <span class="md-copy">📋 نسخ</span>
    </button>`;
  };

  const getReceiver = (method) => {
    if (method === "instapay") {
      return {
        title: "⚡ بيانات التحويل عبر إنستا باي",
        rows: [
          ["رقم الحساب", ts.instapay, { clean: !String(ts.instapay || "").includes("@") }],
          ["اسم صاحب الحساب", ts.instapayName, { ltr: false }],
          ["اسم البنك", ts.instapayBankName, { ltr: false }]
        ],
        extra: ts.instapayLink
          ? `<a href="${escapeHtml(ts.instapayLink)}" target="_blank" rel="noopener" class="btn-gold btn-sm md-link-btn">⚡ افتح لينك الدفع المباشر على إنستا باي ←</a>`
          : ""
      };
    }
    if (method === "bank") {
      return {
        title: "🏦 بيانات التحويل البنكي",
        rows: [
          ["اسم البنك", ts.bankName, { ltr: false }],
          ["رقم الحساب", ts.bankAccountNo || ts.bank, { clean: true }],
          ["IBAN", ts.bankIban, { clean: true }],
          ["اسم صاحب الحساب", ts.bankAccountName, { ltr: false }]
        ],
        extra: ""
      };
    }
    return {
      title: "📱 بيانات التحويل للمحفظة الإلكترونية",
      rows: [
        ["رقم المحفظة", ts.ewallet, { clean: true }],
        ["اسم صاحب المحفظة", ts.ewalletName, { ltr: false }]
      ],
      extra: ""
    };
  };

  const renderMethodInputs = () => {
    const method = document.getElementById("inpTopUpMethod")?.value || "ewallet";
    const infoBox = document.getElementById("walletReceiverInfoBox");
    const dyn = document.getElementById("walletDynamicFields");
    if (!dyn || !infoBox) return;

    const rcv = getReceiver(method);
    currentReceiver = {
      method,
      summary: rcv.rows.filter(([, v]) => String(v || "").trim()).map(([l, v]) => `${l}: ${String(v).trim()}`).join(" • ")
    };
    infoBox.innerHTML = `
      <div class="md-receiver-title">${rcv.title}</div>
      <div class="md-receiver-hint">👆 دوس على أي رقم أو اسم وهيتنسخ على طول</div>
      ${rcv.rows.map(([l, v, o]) => copyRow(l, v, o)).join("")}
      ${rcv.extra}
    `;

    const userName = escapeHtml(state.userData?.name || "");
    if (method === "ewallet") {
      dyn.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">رقم المحفظة اللي حوّلت منها *</label>
            <input type="tel" id="inpSenderPhone" class="input" dir="ltr" required placeholder="01xxxxxxxxx" value="${escapeHtml(state.userData?.portfolio?.phone || state.userData?.phone || "")}" />
          </div>
          <div class="form-group">
            <label class="form-label">اسم صاحب المحفظة المحوِّلة (لازم يكون اسمك) *</label>
            <input type="text" id="inpSenderName" class="input" required value="${userName}" placeholder="الاسم الكامل" />
          </div>
        </div>
      `;
    } else if (method === "instapay") {
      dyn.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">رقمك أو عنوانك على إنستا باي *</label>
            <input type="text" id="inpSenderAccount" class="input" dir="ltr" required placeholder="01xxxxxxxxx أو name@instapay" />
          </div>
          <div class="form-group">
            <label class="form-label">اسم صاحب حساب إنستا باي المحوِّل (لازم يكون اسمك) *</label>
            <input type="text" id="inpSenderName" class="input" required value="${userName}" />
          </div>
        </div>
      `;
    } else {
      dyn.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">اسم صاحب الحساب البنكي المحوِّل (لازم يكون اسمك) *</label>
            <input type="text" id="inpSenderName" class="input" required value="${userName}" />
          </div>
          <div class="form-group">
            <label class="form-label">رقم المرجع البنكي للتحويل *</label>
            <input type="text" id="inpBankRef" class="input" dir="ltr" required placeholder="رقم العملية / المرجع" />
          </div>
        </div>
      `;
    }
  };

  const setMethod = (method) => {
    const hidden = document.getElementById("inpTopUpMethod");
    if (hidden) hidden.value = method;
    body.querySelectorAll(".md-method").forEach((b) => {
      const on = b.dataset.method === method;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderMethodInputs();
  };
  body.querySelectorAll(".md-method").forEach((b) => b.addEventListener("click", () => setMethod(b.dataset.method)));

  // النسخ بلمسة واحدة (مع بديل للمتصفحات اللي ما بتدعمش Clipboard API)
  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand("copy"); ta.remove(); return ok;
      } catch (__) { return false; }
    }
  };
  if (!body.__afaqCopyBound) body.__afaqCopyBound = true, body.addEventListener("click", async (e) => {
    const row = e.target.closest(".copy-row");
    if (!row || !body.contains(row)) return;
    const ok = await copyText(row.dataset.copy || "");
    if (!ok) return showToast("تعذّر النسخ — انسخ الرقم يدوياً.");
    const tag = row.querySelector(".md-copy");
    row.classList.add("copied");
    if (tag) tag.textContent = "✓ تم النسخ";
    setTimeout(() => { row.classList.remove("copied"); if (tag) tag.textContent = "📋 نسخ"; }, 1600);
    showToast(`تم نسخ ${row.dataset.label || ""} ✓`);
  });

  // العدّاد التنازلي 10 دقائق
  if (window.__afaqDepositTimer) clearInterval(window.__afaqDepositTimer);
  const tickDeposit = () => {
    const txt = document.getElementById("mdTimerText");
    if (!txt) { clearInterval(window.__afaqDepositTimer); window.__afaqDepositTimer = null; return; }
    const left = Math.max(0, depositDeadline - Date.now());
    const m = Math.floor(left / 60000);
    const sec = Math.floor((left % 60000) / 1000);
    txt.textContent = `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    const bar = document.getElementById("mdTimerBar");
    if (bar) bar.style.width = `${(left / DEPOSIT_WINDOW_MS) * 100}%`;
    document.getElementById("mdTimer")?.classList.toggle("warn", left > 0 && left < 2 * 60 * 1000);
    const expired = left <= 0;
    document.getElementById("manualDepositCard")?.classList.toggle("is-expired", expired);
    document.getElementById("mdExpired")?.classList.toggle("hidden", !expired);
    const sendBtn = document.getElementById("btnSendTopUp");
    if (sendBtn && expired) sendBtn.disabled = true;
    if (expired) { clearInterval(window.__afaqDepositTimer); window.__afaqDepositTimer = null; }
  };
  const startDepositTimer = () => {
    depositStartedAt = Date.now();
    depositDeadline = depositStartedAt + DEPOSIT_WINDOW_MS;
    const sendBtn = document.getElementById("btnSendTopUp");
    if (sendBtn) sendBtn.disabled = false;
    if (window.__afaqDepositTimer) clearInterval(window.__afaqDepositTimer);
    tickDeposit();
    window.__afaqDepositTimer = setInterval(tickDeposit, 1000);
  };
  document.getElementById("btnMdRestart")?.addEventListener("click", startDepositTimer);

  setMethod("ewallet");
  startDepositTimer();

  document.getElementById("inpWalletProof")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempWalletProofBase64 = await compressImageFile(file, 640, 640, 0.7);
    const prev = document.getElementById("walletProofPreview");
    prev.src = s.tempWalletProofBase64;
    prev.classList.remove("hidden");
  });

  document.getElementById("topUpForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!s.tempWalletProofBase64) return showToast(t("proofRequiredErr"));
    if (Date.now() > depositDeadline) return showToast("انتهت مهلة الـ 10 دقائق — اضغط «بدء مهلة جديدة» وحاول تاني.");
    const btn = document.getElementById("btnSendTopUp");
    btn.disabled = true;
    const amount = Number(document.getElementById("inpTopUpAmount").value || 0);
    const method = document.getElementById("inpTopUpMethod").value;
    const senderName = document.getElementById("inpSenderName")?.value.trim() || "";
    const senderInfo = document.getElementById("inpSenderAccount")?.value.trim() || document.getElementById("inpSenderPhone")?.value.trim() || "";
    const bankRef = document.getElementById("inpBankRef")?.value.trim() || "";
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "topup", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: amount, method, senderName, senderInfo, bankRef,
        reference: [senderName, senderInfo, bankRef].filter(Boolean).join(" • ") || "Screenshot",
        proofBase64: s.tempWalletProofBase64,
        receiverMethod: currentReceiver.method, receiverSummary: currentReceiver.summary,
        senderNameMatchesAccount: senderName.trim() === String(state.userData?.name || "").trim(),
        depositWindowStartedAtMs: depositStartedAt, depositWindowDeadlineMs: depositDeadline,
        status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "wallet_topup",
        titleAr: "⬆️ طلب إيداع محفظة جديد", titleEn: "New Deposit Request",
        bodyAr: `${state.userData?.name || state.user.email} طلب إيداع ${amount} ${cur} عبر (${method}).`,
        bodyEn: `Deposit ${amount} via ${method}`,
        route: { tab: "account", subTab: "admin", adminTab: "wallet" }
      });
      showToast(t("topUpSent"));
      const keepMethod = currentReceiver.method;
      document.getElementById("topUpForm").reset();
      s.tempWalletProofBase64 = "";
      document.getElementById("walletProofPreview").classList.add("hidden");
      setMethod(keepMethod);
      startDepositTimer();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = Date.now() > depositDeadline; }
  });

  // 3) حقول السحب الحصرية للمدربين والمراكز (حساب بنكي أو محفظة إلكترونية فقط)
  const renderWithdrawInputs = () => {
    const m = document.getElementById("inpWithdrawMethod")?.value || "bank";
    const box = document.getElementById("withdrawDynamicFields");
    if (!box) return;
    if (m === "bank") {
      box.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">اسم البنك *</label>
            <input type="text" id="inpWithdrawBankName" class="input" required placeholder="مثال: البنك الأهلي المصري / CIB" />
          </div>
          <div class="form-group">
            <label class="form-label">اسم صاحب الحساب البنكي *</label>
            <input type="text" id="inpWithdrawHolderName" class="input" required value="${escapeHtml(state.userData?.name || "")}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">رقم الحساب البنكي / IBAN *</label>
          <input type="text" id="inpWithdrawDest" class="input" dir="ltr" required placeholder="رقم الحساب أو الـ IBAN" />
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">رقم المحفظة الإلكترونية *</label>
            <input type="tel" id="inpWithdrawDest" class="input" required placeholder="01xxxxxxxxx" value="${escapeHtml(state.userData?.portfolio?.phone || state.userData?.phone || "")}" />
          </div>
          <div class="form-group">
            <label class="form-label">اسم صاحب المحفظة *</label>
            <input type="text" id="inpWithdrawHolderName" class="input" required value="${escapeHtml(state.userData?.name || "")}" />
          </div>
        </div>
      `;
    }
  };
  document.getElementById("inpWithdrawMethod")?.addEventListener("change", renderWithdrawInputs);
  renderWithdrawInputs();

  document.getElementById("withdrawForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isTrainingProvider) return showToast("السحب مخصص للمدربين ومراكز التدريب فقط.");
    const amount = Number(document.getElementById("inpWithdrawAmount").value || 0);
    if (amount < 10) return showToast(`الحد الأدنى للسحب 10 ${cur}.`);
    if (amount > Number(state.userData?.balanceEGP || 0)) return showToast(t("withdrawInsufficient"));
    const btn = document.getElementById("btnSendWithdraw");
    btn.disabled = true;
    const method = document.getElementById("inpWithdrawMethod").value;
    const bankName = (document.getElementById("inpWithdrawBankName")?.value || "").trim();
    const holderName = (document.getElementById("inpWithdrawHolderName")?.value || "").trim();
    const dest = (document.getElementById("inpWithdrawDest")?.value || "").trim();
    const fullRef = method === "bank"
      ? `بنك: ${bankName} • رقم: ${dest} • الاسم: ${holderName}`
      : `محفظة: ${dest} • الاسم: ${holderName}`;
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "withdrawal", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        bankName, accountHolderName: holderName, amountEGP: amount, method, destination: dest,
        reference: fullRef, status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "wallet_withdrawal",
        titleAr: "⬇️ طلب سحب مستحقات مدرب/مركز", titleEn: "New Trainer Withdrawal",
        bodyAr: `${state.userData?.name || state.user.email} طلب سحب ${amount} ${cur} (${fullRef}).`,
        bodyEn: `Requested ${amount}`,
        route: { tab: "account", subTab: "admin", adminTab: "wallet" }
      });
      showToast("تم إرسال طلب السحب بنجاح — يُنفذ خلال يوم عمل واحد ✓");
      document.getElementById("withdrawForm").reset();
      renderWithdrawInputs();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });
}

// ===== 3. التوثيق الديناميكي الإلزامي (مع ضغط ذكي يحمي من تجاوز حد 1 MB في Firestore) =====
function getRequiredDocsForRole(role, companyScope) {
  if (role === "company") {
    if (companyScope === "outside_egypt") return [{ key: "foreignProof", title: "📄 ما يثبت تسجيل/ملكية الشركة خارج مصر", fieldLabel: "رقم تسجيل الشركة بالخارج" }];
    return [{ key: "cr", title: "📑 السجل التجاري للشركة (داخل مصر)", fieldLabel: "رقم السجل التجاري" }, { key: "tax", title: "🧾 البطاقة الضريبية للشركة", fieldLabel: "رقم التسجيل الضريبي" }];
  }
  if (role === "tourism") return [{ key: "cr", title: "📑 السجل التجاري لشركة السياحة", fieldLabel: "رقم السجل التجاري" }, { key: "license", title: "🏝️ ترخيص وزارة السياحة", fieldLabel: "رقم ترخيص السياحة" }];
  if (role === "service") return [{ key: "cr", title: "📄 إثبات مكتب خدمات السفر والترجمة", fieldLabel: "رقم السجل أو الترخيص" }, { key: "tax", title: "🧾 البطاقة الضريبية أو إثبات المقر", fieldLabel: "رقم التسجيل" }];
  if (role === "center") return [{ key: "cr", title: "🏫 مستند تسجيل المركز / الأكاديمية", fieldLabel: "رقم تسجيل المركز" }, { key: "license", title: "📜 ترخيص مزاولة التدريب", fieldLabel: "رقم التصريح" }];
  if (role === "trainer") return [{ key: "idCard", title: "🪪 صورة البطاقة الشخصية للمدرب (إلزامي للاعتماد)", fieldLabel: "الرقم القومي" }];
  return [
    { key: "idCard", title: "🪪 البطاقة الشخصية لصاحب المكتب", fieldLabel: "الرقم القومي" },
    { key: "cr", title: "📑 السجل التجاري", fieldLabel: "رقم السجل التجاري" },
    { key: "tax", title: "🧾 البطاقة الضريبية", fieldLabel: "رقم التسجيل الضريبي" },
    { key: "license", title: "📜 ترخيص وزارة العمل لإلحاق العمالة", fieldLabel: "رقم ترخيص وزارة العمل" }
  ];
}

function renderDynamicVerifyAndSubSection(body, ctx) {
  const {
    core, s, compressImageFile, loadTesseract, extractMainNumber,
    openImageLightbox, formatDateShort, getSubscriptionPrice, getTrialDays,
    isPageOwnerAccount, isSubscriptionsFreeNow, loadAllData
  } = ctx;
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  const role = state.userData?.role || "seeker";
  const sub = core().getSubscriptionInfo(state.userData);
  const subPrice = getSubscriptionPrice(role);
  const freeNow = Boolean(isSubscriptionsFreeNow?.()) || subPrice <= 0;
  const trialDays = getTrialDays();
  const docsConfig = getRequiredDocsForRole(role, s.verifyCompanyScope || "inside_egypt");

  docsConfig.forEach((d) => {
    if (!s.verifyDocs[d.key]) s.verifyDocs[d.key] = { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false };
  });

  let subCardHtml = "";
  if (role === "company") {
    subCardHtml = `<div class="company-info-banner">🏬 <b>حساب الشركات مجاني بالكامل</b> — بعد التوثيق يظهر حساب شركتك لدينا وتطلب احتياجاتك من العمالة عبر منصة آفاق مجاناً.</div>`;
  } else if (sub.needed && freeNow) {
    subCardHtml = `
      <div class="sub-card active">
        <div class="sub-title">🎉 التسجيل والنشر مجاني حالياً (${ROLE_LABELS_AR[role] || role})</div>
        <div class="sub-meta">
          • بعد اعتماد أوراق التوثيق أدناه تفتح صفحتك وتنشر عروضك وإعلاناتك <b>مجاناً بالكامل</b>.<br/>
          • يمكنك في أي وقت استخدام ميزة <b>⭐ تمييز الإعلان</b> وقت النشر أو بعده لتصدّر الصفحة الرئيسية.
        </div>
      </div>
    `;
  } else if (sub.needed) {
    subCardHtml = `
      <div class="sub-card ${sub.status === "active" ? "active" : sub.status === "trial" ? "trial" : sub.status === "expired" ? "expired" : ""}">
        <div class="sub-title">⭐ اشتراك الحساب الشهري (${subPrice} ${cur} / شهر)</div>
        <div class="sub-meta">${trialDays > 0 ? `• يشمل <b>${trialDays} يوم مجاني</b> عند التوثيق الأول، وبعدها اشتراك شهري <b>${subPrice} ${cur}</b>.` : `• الاشتراك الشهري الحالي: <b>${subPrice} ${cur}</b>.`}</div>
        <div class="sub-meta" style="margin-top:6px;font-weight:800">
          ${sub.status === "trial" ? `${t("subStatusTrial")} — ${t("subEndsAt")} ${formatDateShort(sub.endsAtMs)}`
            : sub.status === "active" ? `${t("subStatusActive")} — ${t("subEndsAt")} ${formatDateShort(sub.endsAtMs)}`
            : sub.status === "expired" ? "⛔ الاشتراك منتهي — حالتك الآن «غير مسجل من آفاق»"
            : t("subStatusPending")}
        </div>
        ${state.userData?.verified ? `<button id="btnRenewOfficeSub" class="btn-primary btn-sm" style="margin-top:10px">تجديد الاشتراك 30 يوماً (${subPrice} ${cur})</button>` : ""}
      </div>
    `;
  }

  const isRenewal = Boolean(state.userData?.verified);

  body.innerHTML = `
    ${subCardHtml}
    <div class="section-card" style="margin-top:0">
      <div class="section-title">📷 ${isRenewal ? "تجديد / تحديث المستندات والاعتماد" : t("verifyTitle")}</div>
      <p class="muted-sm">🔒 المستندات تُرفع <b>بسرية تامة لإدارة آفاق فقط</b> ولا تظهر للجمهور.</p>

      ${role === "company" ? `
        <div class="form-group" style="margin-top:10px">
          <label class="form-label">نطاق الشركة</label>
          <select id="selVerifyCompanyScope" class="select-input">
            <option value="inside_egypt" ${s.verifyCompanyScope !== "outside_egypt" ? "selected" : ""}>شركة داخل مصر</option>
            <option value="outside_egypt" ${s.verifyCompanyScope === "outside_egypt" ? "selected" : ""}>شركة خارج مصر (لطلب عمالة من آفاق)</option>
          </select>
        </div>
      ` : ""}

      <div class="form-row" style="margin-top:8px">
        <div class="form-group"><label class="form-label">${role === "trainer" ? "اسم المدرب الكامل" : t("reqCompanyName")}</label><input type="text" id="inpVerifyOfficeName" class="input" value="${escapeHtml(state.userData?.name || "")}" /></div>
        <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="inpVerifyOfficeCity" class="input" placeholder="مثال: القاهرة / الرياض" value="${escapeHtml(core().getLocalizedText(state.userData?.officeCity) || "")}" /></div>
      </div>

      ${role !== "trainer" ? `
        <div class="form-group"><label class="form-label">📅 تاريخ انتهاء التصريح / السجل التجاري</label><input type="date" id="inpVerifyDocExpiry" class="input" value="${escapeHtml(s.verifyDocExpiry || state.userData?.docExpiryDate || state.userData?.commercialRegisterExpiry || "")}" /></div>
      ` : `
        <div class="form-group"><label class="form-label">اللقب</label><select id="inpVerifyTrainerTitle" class="select-input">${TRAINER_TITLE_OPTIONS.map((o) => `<option value="${o}" ${s.verifyTrainerTitle === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
        <div class="form-group"><label class="form-label">🏫 الأماكن التي درّبت فيها سابقاً</label><textarea id="inpVerifyPlacesTaught" class="textarea">${escapeHtml(s.verifyPlacesTaught || "")}</textarea></div>
        <div class="form-group"><label class="form-label">📚 أين تدرّبت وتأهّلت؟</label><textarea id="inpVerifyPlacesTrained" class="textarea">${escapeHtml(s.verifyPlacesTrained || "")}</textarea></div>
        <div class="form-group"><label class="form-label">✨ وصف خبراتك التدريبية</label><textarea id="inpVerifyTrainerBio" class="textarea">${escapeHtml(s.verifyTrainerBio || "")}</textarea></div>
      `}

      ${docsConfig.map((d) => {
        const curDoc = s.verifyDocs[d.key];
        return `
          <div class="doc-capture-box">
            <div class="doc-capture-head">
              <strong style="font-size:13px;color:var(--navy)">${d.title}</strong>
              <div class="doc-upload-actions">
                <label class="btn-camera">📷 كاميرا<input type="file" accept="image/*" capture="environment" class="hidden doc-file-input" data-dockey="${d.key}" /></label>
                <label class="btn-upload-file">📁 رفع ملف<input type="file" accept="image/*" class="hidden doc-file-input" data-dockey="${d.key}" /></label>
              </div>
            </div>
            <div id="ocrStatus-${d.key}" class="ocr-status">${curDoc.img ? t("ocrDone") : ""}</div>
            ${curDoc.img ? `<img src="${curDoc.img}" class="doc-preview-img btn-zoom-img" alt="${d.key}" />` : ""}
            <div class="form-group" style="margin-bottom:4px">
              <label class="form-label">${d.fieldLabel}</label>
              <input type="text" class="input ocr-val-input" style="margin-bottom:0" data-dockey="${d.key}" value="${escapeHtml(curDoc.val)}" />
            </div>
            ${curDoc.ocrNum ? `<div class="ocr-original-hint">${t("ocrOriginalLabel")} <b>${escapeHtml(curDoc.ocrNum)}</b></div>` : ""}
            <div id="ocrWarn-${d.key}" class="ocr-edit-alert ${curDoc.edited ? "" : "hidden"}">${t("ocrEditedWarn")}</div>
          </div>
        `;
      }).join("")}

      ${role === "trainer" ? `
        <div class="doc-capture-box">
          <div class="form-label">🏅 رفع شهادات المدرب المعتمدة (حد أقصى 5 صور)</div>
          <input type="text" id="inpVerTrCertName" class="input" style="margin-bottom:8px" placeholder="اسم الشهادة (مثال: TOT / PMP...)" />
          <div class="doc-upload-actions" style="margin-bottom:8px">
            <label class="btn-camera">📷 تصوير شهادة<input type="file" accept="image/*" capture="environment" class="hidden tr-cert-file-inp" /></label>
            <label class="btn-upload-file">📁 رفع شهادة<input type="file" accept="image/*" class="hidden tr-cert-file-inp" /></label>
          </div>
          <div id="verifyTrainerCertsBox" class="cert-thumbs-row">
            ${(s.verifyTrainerCerts || []).map((tc, idx) => `
              <div class="cert-thumb-item">
                <img src="${tc.img}" class="btn-zoom-img" alt="Cert" />
                <div class="cert-thumb-title">${escapeHtml(tc.title)}</div>
                <button type="button" class="btn-danger-outline btn-sm btn-rem-vtr-cert" style="margin-top:4px" data-i="${idx}">${t("deleteBtn")}</button>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <button id="btnSubmitVerifyDocs" class="btn-primary full-width">${isRenewal ? "إرسال الأوراق المجددة للاعتماد ✓" : t("submitVerifyBtn")}</button>
    </div>
  `;

  body.querySelectorAll(".btn-zoom-img").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));
  document.getElementById("selVerifyCompanyScope")?.addEventListener("change", (e) => { s.verifyCompanyScope = e.target.value; renderDynamicVerifyAndSubSection(body, ctx); });
  document.getElementById("inpVerifyDocExpiry")?.addEventListener("change", (e) => { s.verifyDocExpiry = e.target.value; });
  document.getElementById("inpVerifyTrainerTitle")?.addEventListener("change", (e) => { s.verifyTrainerTitle = e.target.value; });
  document.getElementById("inpVerifyPlacesTaught")?.addEventListener("input", (e) => { s.verifyPlacesTaught = e.target.value; });
  document.getElementById("inpVerifyPlacesTrained")?.addEventListener("input", (e) => { s.verifyPlacesTrained = e.target.value; });
  document.getElementById("inpVerifyTrainerBio")?.addEventListener("input", (e) => { s.verifyTrainerBio = e.target.value; });

  document.getElementById("btnRenewOfficeSub")?.addEventListener("click", async () => {
    const bal = Number(state.userData?.balanceEGP || 0);
    if (bal < subPrice) {
      if (window.AfaqStep3?.openWalletWithPrefill) window.AfaqStep3.openWalletWithPrefill(Math.max(1, subPrice - bal), "تجديد الاشتراك الشهري");
      else { showToast(t("withdrawInsufficient")); s.accountSubTab = "wallet"; renderAccountExtrasView(ctx); }
      return;
    }
    const ok = await core().showConfirm({ title: `تجديد الاشتراك (${subPrice} ${cur})`, bodyHtml: `سيتم خصم <b>${subPrice} ${cur}</b> من محفظتك وتفعيل اشتراكك لمدة 30 يوماً.` });
    if (!ok) return;
    try {
      const base = Math.max(Date.now(), Number(state.userData?.subPaidEndsAtMs || 0), Number(state.userData?.subTrialEndsAtMs || 0));
      const newEnd = base + 30 * 24 * 60 * 60 * 1000;
      const newBal = bal - subPrice;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal, subPaidEndsAtMs: newEnd });
      try { await setDoc(doc(db, "agency_pages", state.user.uid), { ownerId: state.user.uid, officeType: role, subPaidEndsAtMs: newEnd, updatedAtMs: Date.now() }, { merge: true }); } catch (_) {}
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "subscription_payment", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: subPrice, method: "wallet", reference: `SUB-30D (${role})`, status: "approved", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      state.userData.balanceEGP = newBal;
      state.userData.subPaidEndsAtMs = newEnd;
      showToast(t("renewSubSuccess"));
      core().refreshAccountUI();
      await loadAllData();
    } catch (err) { showToast(err.message); }
  });

  body.querySelectorAll(".doc-file-input").forEach((inp) => {
    inp.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const key = inp.dataset.dockey;
      const stEl = document.getElementById(`ocrStatus-${key}`);
      if (stEl) stEl.textContent = t("ocrScanning");
      try {
        // ضغط ذكي لمنع تجاوز حد 1MB في مستند Firestore
        const compressed = await compressImageFile(file, 640, 640, 0.62);
        s.verifyDocs[key].img = compressed;
        let detectedNum = "", rawText = "";
        try {
          const Tesseract = await loadTesseract();
          const res = await Tesseract.recognize(compressed, "ara+eng");
          rawText = (res?.data?.text || "").trim().slice(0, 220);
          detectedNum = extractMainNumber(rawText);
        } catch (_) {}
        s.verifyDocs[key].ocrRaw = rawText;
        s.verifyDocs[key].ocrNum = detectedNum;
        s.verifyDocs[key].val = detectedNum;
        s.verifyDocs[key].edited = false;
        renderDynamicVerifyAndSubSection(body, ctx);
      } catch (err) { showToast(err.message); }
    });
  });

  body.querySelectorAll(".ocr-val-input").forEach((inp) => {
    inp.addEventListener("input", () => {
      const key = inp.dataset.dockey;
      const val = inp.value.trim();
      s.verifyDocs[key].val = val;
      const isEdited = Boolean(s.verifyDocs[key].ocrNum) && val !== s.verifyDocs[key].ocrNum;
      s.verifyDocs[key].edited = isEdited;
      document.getElementById(`ocrWarn-${key}`)?.classList.toggle("hidden", !isEdited);
    });
  });

  body.querySelectorAll(".tr-cert-file-inp").forEach((inp) => {
    inp.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if ((s.verifyTrainerCerts || []).length >= 5) return showToast("الحد الأقصى 5 صور شهادات في الطلب الواحد.");
      const title = (document.getElementById("inpVerTrCertName")?.value || "").trim() || `شهادة ${(s.verifyTrainerCerts?.length || 0) + 1}`;
      try {
        const compressed = await compressImageFile(file, 600, 600, 0.62);
        if (!Array.isArray(s.verifyTrainerCerts)) s.verifyTrainerCerts = [];
        s.verifyTrainerCerts.push({ title, img: compressed });
        renderDynamicVerifyAndSubSection(body, ctx);
      } catch (err) { showToast(err.message); }
    });
  });

  body.querySelectorAll(".btn-rem-vtr-cert").forEach((b) =>
    b.addEventListener("click", () => { s.verifyTrainerCerts.splice(Number(b.dataset.i), 1); renderDynamicVerifyAndSubSection(body, ctx); })
  );

  document.getElementById("btnSubmitVerifyDocs").addEventListener("click", async () => {
    const activeKeys = docsConfig.map((d) => d.key);
    const submittedDocs = {};
    let hasAnyImage = false;
    activeKeys.forEach((k) => { submittedDocs[k] = s.verifyDocs[k]; if (s.verifyDocs[k]?.img) hasAnyImage = true; });
    if (!hasAnyImage) return showToast("يرجى تصوير أو رفع صورة المستند المطلوب أولاً.");
    const docExpiry = document.getElementById("inpVerifyDocExpiry")?.value || "";
    if (role !== "trainer" && !docExpiry) return showToast("يرجى إدخال تاريخ انتهاء التصريح أو السجل التجاري.");

    const btn = document.getElementById("btnSubmitVerifyDocs");
    btn.disabled = true;
    try {
      const hasManualEdits = Object.values(submittedDocs).some((d) => d?.edited);
      const officeName = document.getElementById("inpVerifyOfficeName").value.trim() || state.userData?.name || "";
      const officeCity = document.getElementById("inpVerifyOfficeCity").value.trim() || "";
      const reqRole = isPageOwnerAccount() ? role : "agency";

      const payload = {
        requestType: "office_verify", isRenewal,
        userId: state.user.uid, userEmail: state.user.email,
        officeName, officeCity, requestedRole: reqRole,
        companyScope: reqRole === "company" ? (s.verifyCompanyScope || "inside_egypt") : "",
        docs: submittedDocs, docExpiryDate: docExpiry, crExpiry: docExpiry,
        hasManualEdits, status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      };
      if (reqRole === "trainer") {
        payload.trainerTitle = document.getElementById("inpVerifyTrainerTitle")?.value || "المدرب";
        payload.placesTaught = (document.getElementById("inpVerifyPlacesTaught")?.value || "").trim();
        payload.placesTrained = (document.getElementById("inpVerifyPlacesTrained")?.value || "").trim();
        payload.trainerBio = (document.getElementById("inpVerifyTrainerBio")?.value || "").trim();
        payload.trainerCerts = s.verifyTrainerCerts || [];
      }

      // فحص أمان الحجم قبل الإرسال لـ Firestore (< 920KB)
      const approxBytes = JSON.stringify(payload).length;
      if (approxBytes > 920000) {
        showToast("⚠️ حجم الصور المرفقة كبير قليلاً — يرجى تقليل عدد الشهادات المرفقة أو إعادة رفعها.");
        btn.disabled = false;
        return;
      }

      await addDoc(collection(db, "agency_requests"), payload);
      sendNotification({
        userId: "ADMIN", type: "office_verify_request",
        titleAr: `طلب ${isRenewal ? "تجديد مستندات" : "توثيق حساب"} جديد (${ROLE_LABELS_AR[reqRole] || reqRole})`,
        titleEn: `New Verification Request (${reqRole})`,
        bodyAr: `${officeName} أرسل الأوراق المطلوبة للمراجعة والاعتماد.`,
        bodyEn: `${officeName} submitted documents.`,
        route: { tab: "account", subTab: "admin", adminTab: "verify" }
      });
      showToast(t("verifyReqSent"));
      await loadAllData();
      core().openTab("requests");
    } catch (err) { showToast(err.message); btn.disabled = false; }
  });
}

// ===== 4. الإعدادات وتغيير نوع الحساب =====
function renderAccountSettingsSection(body, ctx) {
  const { core, s, renderHomeTab, renderAgenciesTab, renderJobsTab } = ctx;
  const { state, t, showToast } = core();
  const curRole = state.userData?.role || "seeker";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">⚙️ ${t("changeRoleTitle")}</div>
      <p class="muted-sm">حساب «باحث عن عمل» لا يتطلب توثيق، أما باقي الحسابات فتُقفل تلقائياً لحين التوثيق من الإدارة.</p>
      <div class="form-group" style="margin-top:8px">
        <select id="selectNewRole" class="select-input">
          <option value="seeker" ${curRole === "seeker" ? "selected" : ""}>${t("roleSeeker")} (بدون توثيق)</option>
          <option value="company" ${curRole === "company" ? "selected" : ""}>شركة (داخل أو خارج مصر — طلب عمالة من آفاق فقط)</option>
          <option value="agency" ${curRole === "agency" ? "selected" : ""}>${t("roleAgency")} (مجاني حالياً)</option>
          <option value="tourism" ${curRole === "tourism" ? "selected" : ""}>${t("roleTourism")} (مجاني حالياً)</option>
          <option value="service" ${curRole === "service" ? "selected" : ""}>${t("roleService")} (مجاني حالياً)</option>
          <option value="trainer" ${curRole === "trainer" ? "selected" : ""}>مدرب معتمد (أونلاين فقط)</option>
          <option value="center" ${curRole === "center" ? "selected" : ""}>مركز تدريب وتأهيل / أكاديمية (أونلاين وأوفلاين)</option>
        </select>
      </div>
      <button id="btnUpdateRole" class="btn-primary full-width">${t("changeRoleBtn")}</button>
    </div>
  `;

  document.getElementById("btnUpdateRole").addEventListener("click", async () => {
    const newRole = document.getElementById("selectNewRole").value;
    try {
      const access = getAccessState(ctx);
      const resetVerify = newRole !== "seeker" && newRole !== curRole && !access.isSuper;
      const patch = resetVerify ? { role: newRole, verified: false, roleConfirmed: true } : { role: newRole, roleConfirmed: true };
      await updateDoc(doc(db, "users", state.user.uid), patch);
      Object.assign(state.userData, patch);
      showToast(t("roleUpdatedMsg"));
      if (newRole !== "seeker" && !state.userData.verified && !access.isStaff) s.accountSubTab = "verify";
      else s.accountSubTab = BUSINESS_ROLES.includes(newRole) ? "business_studio" : TRAINING_ROLES.includes(newRole) ? "training_studio" : "portfolio";
      core().refreshAccountUI();
      renderHomeTab();
      renderAgenciesTab();
      renderJobsTab();
      renderAccountExtrasView(ctx);
    } catch (err) { showToast(err.message); }
  });
}

// ===== 5. لوحة الإدارة الواحدة الموحّدة =====
async function ensureStaffCollectionsLoaded(s, isSuper) {
  if (isSuper || s.__staffHydrated) return;
  s.__staffHydrated = true;
  try {
    const [uSnap, reqSnap, walSnap, repSnap, hpSnap] = await Promise.all([
      getDocs(collection(db, "users")).catch(() => null),
      getDocs(collection(db, "agency_requests")).catch(() => null),
      getDocs(collection(db, "wallet_requests")).catch(() => null),
      getDocs(collection(db, "reports")).catch(() => null),
      getDocs(collection(db, "home_posts")).catch(() => null)
    ]);
    if (uSnap && !s.adminUsers?.length) s.adminUsers = uSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (reqSnap) {
      const allReqs = reqSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      if (!s.adminVerifyReqs?.length) s.adminVerifyReqs = allReqs.filter((r) => r.requestType === "office_verify");
      if (!s.adminManpowerReqs?.length) s.adminManpowerReqs = allReqs.filter((r) => r.requestType === "manpower" || r.requestType === "manpower_request" || r.neededSpec);
      if (!s.adminCourseChangeReqs?.length) s.adminCourseChangeReqs = allReqs.filter((r) => ["course_postpone_req", "course_cancel_req"].includes(r.requestType));
    }
    if (walSnap) {
      const allWal = walSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      if (!s.adminWalletReqs?.length) s.adminWalletReqs = allWal;
      if (!s.adminHardcopyReqs?.length) s.adminHardcopyReqs = allWal.filter((w) => w.requestType === "cert_hardcopy");
    }
    if (repSnap && !s.adminReports?.length) s.adminReports = repSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (hpSnap) {
      const posts = hpSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (!s.homePosts?.length) s.homePosts = posts;
      if (!s.adminPendingCourses?.length) s.adminPendingCourses = posts.filter((c) => (c.type === "course" || c.category === "courses") && c.approvalStatus === "pending");
    }
  } catch (_) {}
}

async function renderAdminPanelSection(body, ctx, access) {
  const {
    core, s, getReqStatusBadge, openImageLightbox, formatCourseProviderLine,
    formatCourseModeLine, openAdminEditCourseModal, formatWhatsAppUrl, startDirectChat,
    loadAllData, getTrialDays, getCourseCommissionPct,
    refundTrainerDepositIfPaid, getEffectiveCourses, getCoursesCtx,
    openTrainerAttendanceDashboard, handleAdminApproveCourseCancel, handleAdminApproveCoursePostpone
  } = ctx;
  const { t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const cur = getCur(ctx);

  await ensureStaffCollectionsLoaded(s, access.isSuper);

  const pendingReportsCount = (s.adminReports || []).filter((r) => r.status === "pending").length;
  const pendingCourseChanges = (s.adminCourseChangeReqs || []).filter((r) => r.status === "pending");
  const totalCoursesAlerts = (s.adminPendingCourses || []).length + pendingCourseChanges.length;
  const pendingWalletCount = (s.adminWalletReqs || []).filter(
    (x) => (x.status === "pending" && x.requestType !== "course_booking") || (x.requestType === "cert_hardcopy" && x.shippingStatus === "paid_preparing")
  ).length;
  const pendingCertApprovals = (s.adminWalletReqs || []).filter(
    (x) => x.requestType === "course_booking" && x.attendanceStatus === "attended" && !x.certificateCode
  );
  const allUsersCount = (s.adminUsers || []).length;

  const tabs = [
    { id: "live", label: "🔴 المحاضرات اللايف" },
    { id: "courses", label: `🎓 الكورسات (${totalCoursesAlerts})` },
    { id: "certs", label: `🏅 الشهادات (${pendingCertApprovals.length})` },
    { id: "banners", label: "🖼️ البنرات والصور" },
    { id: "support_chat", label: "🎧 الدعم والشات" },
    { id: "verify", label: `${t("adminTabVerify")} (${(s.adminVerifyReqs || []).filter((x) => x.status === "pending").length})` },
    { id: "users", label: `👥 الأعضاء (${allUsersCount})` },
    { id: "reports", label: `🚩 البلاغات (${pendingReportsCount})` },
    { id: "wallet", label: `${t("adminTabWallet")} (${pendingWalletCount})` },
    { id: "manpower", label: `${t("adminTabManpower")} (${(s.adminManpowerReqs || []).length})` },
    { id: "notifs", label: "💱 الرسوم والروابط والإشعارات" },
    { id: "staff", label: "👥 الموظفين والصلاحيات" },
    { id: "audit", label: "🕵️ سجل المراقبة" }
  ].filter((tb) => access.can(tb.id));

  if (!tabs.some((tb) => tb.id === s.adminSubTab)) s.adminSubTab = tabs[0]?.id || "live";

  body.innerHTML = `
    <div style="background:linear-gradient(135deg,#0B1F3A,#163A6B);color:#fff;border-radius:14px;padding:11px 13px;margin-bottom:10px;border:1px solid rgba(212,175,55,0.45)">
      <div style="font-weight:800;font-size:14.5px">🛡️ لوحة الإدارة الموحّدة — منصة آفاق (v29)</div>
      <div style="font-size:11.5px;color:#FDE68A;margin-top:2px">${escapeHtml(access.dept)} • العملة النشطة: <b>${escapeHtml(cur)}</b></div>
    </div>

    <div id="adminLateTrainerMount"></div>

    <div class="sub-tabs" style="margin-top:0">
      ${tabs.map((tb) => `<button class="sub-tab-btn ${s.adminSubTab === tb.id ? "active" : ""}" data-admtab="${tb.id}">${tb.label}</button>`).join("")}
    </div>
    <div id="adminSubContent"></div>
  `;

  // فحص فوري للمدربين المتأخرين عن محاضرات اليوم
  if (access.can("courses") && window.AfaqLiveRoom?.checkLateTrainersForAdmin) {
    window.AfaqLiveRoom.checkLateTrainersForAdmin(s.homePosts || []).then((lateList) => {
      const mount = document.getElementById("adminLateTrainerMount");
      if (!mount || !lateList.length) return;
      mount.innerHTML = lateList.map((a) => `
        <div class="admin-late-trainer-alert">
          <strong>🚨 تنبيه عاجل: المدرب لم يدخل القاعة بعد!</strong><br/>
          • الكورس: <b>${escapeHtml(a.courseTitle)}</b> (${escapeHtml(a.lectureTitle)}) — ميعاد <b>${escapeHtml(a.startTime)}</b><br/>
          • المدرب: <b>${escapeHtml(a.trainerName)}</b> ${a.trainerPhone ? `• 📞 ${escapeHtml(a.trainerPhone)}` : ""}
          <div class="actions-row" style="margin-top:6px;flex-wrap:wrap">
            ${a.trainerPhone ? `<a href="tel:${escapeHtml(a.trainerPhone)}" class="btn-danger btn-sm" style="text-decoration:none">📞 اتصال بالمدرب</a>` : ""}
            <button type="button" class="btn-primary btn-sm btn-adm-join-late-room" data-sid="${escapeHtml(a.sessionId)}">🛡️ دخول القاعة اللايف الآن</button>
          </div>
        </div>
      `).join("");
      mount.querySelectorAll(".btn-adm-join-late-room").forEach((b) =>
        b.addEventListener("click", () => window.AfaqLiveRoom?.openLiveClassroom(b.dataset.sid))
      );
    }).catch(() => {});
  }

  body.querySelectorAll("[data-admtab]").forEach((btn) =>
    btn.addEventListener("click", () => { s.adminSubTab = btn.dataset.admtab; renderAdminPanelSection(body, ctx, access); })
  );

  const sub = document.getElementById("adminSubContent");

  if (s.adminSubTab === "live") return window.AfaqAdminTabs?.renderLive(sub);
  if (s.adminSubTab === "banners") return window.AfaqAdminTabs?.renderBanners(sub);
  if (s.adminSubTab === "support_chat") return window.AfaqAdminTabs?.renderSupport(sub);
  if (s.adminSubTab === "staff") return window.AfaqAdminTabs?.renderStaff(sub);
  if (s.adminSubTab === "audit") return window.AfaqAdminTabs?.renderAudit(sub);

  // 1. الأعضاء
  if (s.adminSubTab === "users") {
    const users = s.adminUsers || [];
    sub.innerHTML = `
      <div class="section-card" style="margin-top:0">
        <div class="section-title">👥 إدارة الحسابات والأعضاء (${users.length})</div>
        <div class="form-row" style="margin-top:8px">
          <input type="text" id="admUsersSearch" class="input" style="margin-bottom:6px" placeholder="ابحث بالاسم أو الإيميل..." />
          <select id="admUsersFilter" class="select-input" style="margin-bottom:6px">
            <option value="all">كل الحسابات (${users.length})</option>
            <option value="unverified_biz">بانتظار التوثيق (مقفولين)</option>
            <option value="verified">الموثّقون ✓</option>
            <option value="suspended">المحظورون ⛔</option>
            <option value="seeker">الباحثون عن عمل</option>
            <option value="company">الشركات</option>
            <option value="agency">مكاتب إلحاق العمالة</option>
            <option value="tourism">شركات السياحة</option>
            <option value="service">خدمات السفر</option>
            <option value="trainer">المدربون</option>
            <option value="center">مراكز التدريب</option>
          </select>
        </div>
        <div id="admUsersListBox"></div>
      </div>
    `;

    const drawUsersList = () => {
      const box = document.getElementById("admUsersListBox");
      if (!box) return;
      const q = (document.getElementById("admUsersSearch")?.value || "").trim().toLowerCase();
      const flt = document.getElementById("admUsersFilter")?.value || "all";
      const filtered = users.filter((u) => {
        const matchQ = !q || [u.name, u.email, ROLE_LABELS_AR[u.role], u.role].filter(Boolean).join(" ").toLowerCase().includes(q);
        if (!matchQ) return false;
        if (flt === "unverified_biz") return u.role && u.role !== "seeker" && !u.verified;
        if (flt === "verified") return Boolean(u.verified);
        if (flt === "suspended") return u.status === "suspended";
        if (flt !== "all") return u.role === flt;
        return true;
      });
      if (!filtered.length) { box.innerHTML = `<p class="muted-sm" style="text-align:center;padding:12px 0">لا توجد حسابات مطابقة.</p>`; return; }

      box.innerHTML = filtered.map((u) => {
        const isSusp = u.status === "suspended";
        const isVer = Boolean(u.verified);
        const roleLabel = ROLE_LABELS_AR[u.role] || u.role || "باحث عن عمل";
        const warns = Number(u.warningsCount || 0);
        const cancels = Number(u.cancelledCoursesCount || 0);
        return `
          <div class="admin-audit-card" style="${isSusp ? "border-color:#dc2626;background:#fff8f8" : ""}">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${escapeHtml(u.name || u.email)} ${isVer ? `<span class="blue-check">✓</span>` : ""}</div>
                <div class="muted-xs">${escapeHtml(u.email || "")} • <b>${escapeHtml(roleLabel)}</b></div>
                <div class="muted-xs" style="margin-top:3px">💳 متاح: <b>${Number(u.balanceEGP || 0)} ${cur}</b>${Number(u.pendingBalanceEGP || 0) > 0 ? ` • ⏳ معلّق: <b style="color:#b45309">${Number(u.pendingBalanceEGP || 0)} ${cur}</b>` : ""}${warns > 0 ? ` • ⚠️ إنذارات: <b style="color:#dc2626">${warns}/3</b>` : ""}${cancels > 0 ? ` • ⛔ إلغاء كورسات: <b style="color:#dc2626">${cancels}</b>` : ""}</div>
              </div>
              ${isSusp ? `<span class="status-badge status-rejected">⛔ محظور</span>` : (isVer ? `<span class="status-badge status-approved">موثّق ✓</span>` : (u.role && u.role !== "seeker" ? `<span class="status-badge status-pending">🔒 غير موثّق</span>` : `<span class="status-badge status-new">فرد</span>`))}
            </div>
            <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
              ${u.role !== "seeker" ? `<button class="${isVer ? "btn-outline" : "btn-success"} btn-sm btn-adm-usr-ver" data-uid="${u.id}" data-ver="${isVer ? "1" : "0"}">${isVer ? "سحب التوثيق" : "✓ توثيق وتفعيل"}</button>` : ""}
              <button class="btn-gold btn-sm btn-adm-usr-bal" data-uid="${u.id}">💰 تعديل الرصيد</button>
              <button class="${isSusp ? "btn-success" : "btn-danger-outline"} btn-sm btn-adm-usr-susp" data-uid="${u.id}" data-susp="${isSusp ? "1" : "0"}">${isSusp ? "🔓 فك الحظر" : "⛔ حظر"}</button>
              <button class="btn-contact btn-chat btn-adm-usr-chat" data-uid="${u.id}" data-name="${escapeHtml(u.name || u.email)}">💬 شات</button>
            </div>
          </div>
        `;
      }).join("");

      box.querySelectorAll(".btn-adm-usr-ver").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const u = users.find((x) => x.id === btn.dataset.uid);
          if (!u) return;
          const nextVer = btn.dataset.ver !== "1";
          const ok = await core().showConfirm({ title: nextVer ? "توثيق وتفعيل الحساب" : "سحب التوثيق", bodyHtml: `${nextVer ? "تفعيل" : "إيقاف توثيق"} حساب (<b>${escapeHtml(u.name || u.email)}</b>)؟` });
          if (!ok) return;
          try {
            const tDays = getTrialDays();
            const trialEnd = nextVer && !u.subTrialEndsAtMs && tDays > 0 ? Date.now() + tDays * 24 * 60 * 60 * 1000 : Number(u.subTrialEndsAtMs || 0);
            await setDoc(doc(db, "users", u.id), { verified: nextVer, status: nextVer ? "active" : (u.status || "active"), subTrialEndsAtMs: trialEnd }, { merge: true });
            try {
              const nameBi = u.companyName || { ar: u.name || u.email, en: u.name || u.email };
              await setDoc(doc(db, "agency_pages", u.id), { ownerId: u.id, officeType: u.role || "agency", name: nameBi, verified: nextVer, activated: nextVer, subTrialEndsAtMs: trialEnd, updatedAtMs: Date.now() }, { merge: true });
            } catch (_) {}
            window.AfaqRBAC?.logAction(nextVer ? "توثيق حساب يدوياً" : "سحب توثيق حساب", u.email || u.id);
            sendNotification({
              userId: u.id, type: nextVer ? "office_verified" : "office_rejected",
              titleAr: nextVer ? "تم توثيق وتفعيل حسابك على آفاق ✓" : "تم سحب توثيق حسابك مؤقتاً",
              titleEn: nextVer ? "Account Verified ✓" : "Verification Removed",
              bodyAr: nextVer ? "تم اعتماد حسابك وفتح جميع صلاحيات حسابك." : "يرجى التواصل مع الإدارة.",
              route: { tab: "account", subTab: nextVer ? "settings" : "verify" }
            });
            showToast(nextVer ? "تم التوثيق بنجاح ✓" : "تم سحب التوثيق.");
            await loadAllData();
          } catch (err) { showToast(err.message); }
        })
      );

      box.querySelectorAll(".btn-adm-usr-susp").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const u = users.find((x) => x.id === btn.dataset.uid);
          if (!u) return;
          const nextSusp = btn.dataset.susp !== "1";
          const ok = await core().showConfirm({ title: nextSusp ? "⛔ حظر الحساب" : "🔓 فك حظر الحساب", bodyHtml: `تأكيد ${nextSusp ? "حظر" : "تفعيل"} حساب (<b>${escapeHtml(u.name || u.email)}</b>)؟` });
          if (!ok) return;
          try {
            await setDoc(doc(db, "users", u.id), { status: nextSusp ? "suspended" : "active", ...(nextSusp ? { verified: false } : {}) }, { merge: true });
            if (nextSusp) { try { await updateDoc(doc(db, "agency_pages", u.id), { verified: false, activated: false }); } catch (_) {} }
            window.AfaqRBAC?.logAction(nextSusp ? "حظر حساب" : "فك حظر حساب", u.email || u.id);
            showToast(nextSusp ? "تم حظر الحساب ⛔" : "تم فك الحظر ✓");
            await loadAllData();
          } catch (err) { showToast(err.message); }
        })
      );

      box.querySelectorAll(".btn-adm-usr-bal").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const u = users.find((x) => x.id === btn.dataset.uid);
          if (!u) return;
          const deltaRaw = prompt(`الرصيد الحالي لـ (${u.name || u.email}) هو ${Number(u.balanceEGP || 0)} ${cur}.\nأدخل المبلغ (+ للإضافة أو - للخصم):`);
          if (deltaRaw === null) return;
          const delta = Math.round(Number(deltaRaw));
          if (!delta || Number.isNaN(delta)) return showToast("أدخل رقماً صحيحاً.");
          const reason = (prompt("سبب تعديل الرصيد:", "تسوية إدارية") || "تسوية إدارية").trim();
          const newBal = Math.max(0, Number(u.balanceEGP || 0) + delta);
          try {
            await updateDoc(doc(db, "users", u.id), { balanceEGP: newBal });
            await addDoc(collection(db, "wallet_requests"), {
              requestType: delta > 0 ? "topup" : "withdrawal", userId: u.id, userEmail: u.email || "", userName: u.name || "",
              amountEGP: Math.abs(delta), method: "admin_manual", reference: `تعديل إداري: ${reason}`, status: "approved",
              createdAt: serverTimestamp(), createdAtMs: Date.now()
            });
            sendNotification({
              userId: u.id, type: "topup_approved",
              titleAr: `تحديث رصيد محفظتك (${delta > 0 ? `+${delta}` : delta} ${cur})`,
              titleEn: `Wallet Balance Updated`,
              bodyAr: `${reason} — رصيدك الحالي: ${newBal} ${cur}.`,
              bodyEn: reason,
              route: { tab: "account", subTab: "wallet" }
            });
            window.AfaqRBAC?.logAction("تعديل رصيد عضو", u.email || u.id, `${delta} ${cur} — ${reason}`);
            showToast(`تم تحديث الرصيد إلى ${newBal} ${cur} ✓`);
            await loadAllData();
          } catch (err) { showToast(err.message); }
        })
      );

      box.querySelectorAll(".btn-adm-usr-chat").forEach((btn) =>
        btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name))
      );
    };

    document.getElementById("admUsersSearch")?.addEventListener("input", drawUsersList);
    document.getElementById("admUsersFilter")?.addEventListener("change", drawUsersList);
    drawUsersList();
    return;
  }

  // 2. التوثيق
  if (s.adminSubTab === "verify") {
    if (!s.adminVerifyReqs?.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminVerifyReqs.map((r) => {
      const entries = Object.entries(r.docs || {}).filter(([, d]) => d?.img || d?.val);
      const tCerts = Array.isArray(r.trainerCerts) ? r.trainerCerts : [];
      return `
        <div class="admin-audit-card">
          <div class="applicant-head">
            <div>
              <div style="font-weight:800;color:var(--navy)">${r.isRenewal ? "🔄 تجديد: " : ""}${escapeHtml(r.officeName)} (${escapeHtml(ROLE_LABELS_AR[r.requestedRole] || r.requestedRole || "agency")})</div>
              <div class="muted-xs">${escapeHtml(r.userEmail)} ${(r.docExpiryDate || r.crExpiry) ? `• ينتهي: ${escapeHtml(r.docExpiryDate || r.crExpiry)}` : ""}</div>
            </div>
            ${getReqStatusBadge(r.status)}
          </div>
          <div class="${r.hasManualEdits ? "admin-audit-warn" : "admin-audit-ok"}">${r.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div>
          <div class="audit-thumbs-grid">
            ${entries.map(([k, d]) => `<div class="audit-thumb">${d.img ? `<img src="${d.img}" class="btn-zoom-audit" alt="${k}" />` : ""}<span>${k.toUpperCase()}: ${escapeHtml(d.val || "-")}</span></div>`).join("")}
            ${tCerts.map((tc) => `<div class="audit-thumb">${tc.img ? `<img src="${tc.img}" class="btn-zoom-audit" alt="Cert" />` : ""}<span>🏅 ${escapeHtml(tc.title)}</span></div>`).join("")}
          </div>
          ${r.status === "pending" ? `
            ${r.requestedRole !== "trainer" ? `<div class="form-group" style="margin-top:8px"><label class="form-label">تأكيد تاريخ انتهاء المستندات:</label><input type="date" class="input adm-exp-date-inp" style="margin-bottom:0" data-id="${r.id}" value="${escapeHtml(r.docExpiryDate || r.crExpiry || "")}" /></div>` : ""}
            <div class="actions-row">
              <button class="btn-success btn-adm-approve-ver" data-id="${r.id}">${r.isRenewal ? "اعتماد المدة الجديدة ✓" : t("adminApproveBtn")}</button>
              <button class="btn-danger-outline btn-adm-reject-ver" data-id="${r.id}">${t("adminRejectBtn")}</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    sub.querySelectorAll(".btn-zoom-audit").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));
    sub.querySelectorAll(".btn-adm-approve-ver").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const req = s.adminVerifyReqs.find((x) => x.id === btn.dataset.id);
        if (!req) return;
        btn.disabled = true;
        try {
          const finalExp = sub.querySelector(`.adm-exp-date-inp[data-id="${req.id}"]`)?.value || req.docExpiryDate || req.crExpiry || null;
          const nameBi = await core().createBilingualText(req.officeName);
          const cityBi = await core().createBilingualText(req.officeCity || "مصر");
          const officeRole = req.requestedRole || "agency";
          const tDays = getTrialDays();
          const uSnap = await getDoc(doc(db, "users", req.userId));
          const uOld = uSnap.exists() ? uSnap.data() : {};
          const existingTrial = Number(uOld.subTrialEndsAtMs || 0);
          const trialEnd = req.isRenewal ? existingTrial : (existingTrial > 0 ? existingTrial : (tDays > 0 ? Date.now() + tDays * 24 * 60 * 60 * 1000 : 0));

          await updateDoc(doc(db, "agency_requests", req.id), { status: "approved", approvedExpiryDate: finalExp });
          await setDoc(doc(db, "users", req.userId), {
            role: officeRole, verified: true, status: "active", companyName: nameBi, officeCity: cityBi,
            docExpiryDate: finalExp, commercialRegisterExpiry: finalExp, subTrialEndsAtMs: trialEnd
          }, { merge: true });
          await setDoc(doc(db, "agency_pages", req.userId), {
            ownerId: req.userId, officeType: officeRole, verified: true, activated: true,
            subTrialEndsAtMs: trialEnd, subPaidEndsAtMs: Number(uOld.subPaidEndsAtMs || 0),
            name: nameBi, city: cityBi, license: req.docs?.license?.val || req.docs?.cr?.val || "", updatedAtMs: Date.now()
          }, { merge: true });

          window.AfaqRBAC?.logAction("اعتماد طلب توثيق", req.officeName, req.userEmail);
          sendNotification({
            userId: req.userId, type: "office_verified",
            titleAr: "تم توثيق وتفعيل حسابك على آفاق ✓", titleEn: "Account Verified ✓",
            bodyAr: "مبروك! تفعّلت كل صلاحيات حسابك الآن.", bodyEn: "Your account is verified.",
            route: { tab: "account" }
          });
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );
    sub.querySelectorAll(".btn-adm-reject-ver").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const req = s.adminVerifyReqs.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "agency_requests", btn.dataset.id), { status: "rejected" });
        window.AfaqRBAC?.logAction("رفض طلب توثيق", req?.officeName || btn.dataset.id);
        if (req) sendNotification({
          userId: req.userId, type: "office_rejected",
          titleAr: "تحديث بخصوص طلب التوثيق", titleEn: "Verification Update",
          bodyAr: "لم يتم قبول الطلب؛ يرجى مراجعة وضوح الأوراق وإعادة الإرسال.", bodyEn: "Verification declined.",
          route: { tab: "account", subTab: "verify" }
        });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  // 3. البلاغات
  if (s.adminSubTab === "reports") {
    const reps = s.adminReports || [];
    if (!reps.length) { sub.innerHTML = `<div class="card empty-state"><p>لا توجد بلاغات واردة حالياً.</p></div>`; return; }
    sub.innerHTML = reps.map((r) => {
      const isCourseRep = Boolean(r.autoFreezePendingCourseFunds || r.targetCollection === "home_posts");
      const linkedCourse = isCourseRep ? (s.homePosts || []).find((c) => c.id === r.targetId) : null;
      const isFrozen = Boolean(linkedCourse?.fundsFrozen);
      return `
        <div class="admin-audit-card">
          <div class="applicant-head">
            <div>
              <span class="report-reason-badge">🚩 ${escapeHtml(r.reason || "بلاغ مخالفة")}</span>
              <div style="font-weight:800;color:var(--navy)">${escapeHtml(r.targetTitle || "-")}</div>
              <div class="muted-xs">المُبلّغ: ${escapeHtml(r.reporterName || r.reporterEmail || "")}</div>
            </div>
            ${getReqStatusBadge(r.status === "resolved" ? "approved" : "pending")}
          </div>
          <div class="note-box">${escapeHtml(r.details || "-")}</div>
          ${r.status === "pending" ? `
            <div class="actions-row" style="flex-wrap:wrap">
              ${isCourseRep && r.targetId ? `<button class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm btn-rep-toggle-freeze" data-cid="${r.targetId}" data-frozen="${isFrozen ? "1" : "0"}">${isFrozen ? "🔓 فك التجميد" : "🔒 تجميد الرصيد"}</button>` : ""}
              ${r.targetOwnerId && r.targetOwnerId !== "ADMIN" ? `<button class="btn-gold btn-sm btn-rep-strike" data-rid="${r.id}">⚠️ إنذار (1–2–3)</button>` : ""}
              ${["jobs", "agency_posts", "home_posts"].includes(r.targetCollection) ? `<button class="btn-danger-outline btn-sm btn-rep-del-post" data-rid="${r.id}">🗑️ حذف المخالف</button>` : ""}
              ${r.targetOwnerId && r.targetOwnerId !== "ADMIN" ? `<button class="btn-danger-outline btn-sm btn-rep-suspend" data-rid="${r.id}">⛔ حظر فوري</button>` : ""}
              <button class="btn-success btn-sm btn-rep-resolve" data-rid="${r.id}">✓ إغلاق</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    sub.querySelectorAll(".btn-rep-toggle-freeze").forEach((btn) =>
      btn.addEventListener("click", async () => { await toggleCourseFundsFreeze(btn.dataset.cid, btn.dataset.frozen !== "1", "تجميد بسبب بلاغ", getCoursesCtx()); await loadAllData(); })
    );
    sub.querySelectorAll(".btn-rep-strike").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        if (!r || !r.targetOwnerId) return;
        const uRef = doc(db, "users", r.targetOwnerId);
        const uSnap = await getDoc(uRef);
        const nextCount = Number(uSnap.data()?.warningsCount || 0) + 1;
        await setDoc(uRef, { warningsCount: nextCount, ...(nextCount >= 3 ? { status: "suspended", verified: false } : {}) }, { merge: true });
        await updateDoc(doc(db, "reports", r.id), { status: "resolved", actionTaken: `strike_${nextCount}` });
        sendNotification({
          userId: r.targetOwnerId, type: "report_resolved",
          titleAr: nextCount >= 3 ? "⛔ تم حظر حسابك بعد الإنذار الثالث" : `⚠️ إنذار رسمي رقم (${nextCount}/3) من إدارة آفاق`,
          titleEn: `Official Strike (${nextCount}/3)`,
          bodyAr: `بخصوص البلاغ: ${r.reason || r.targetTitle}.`, bodyEn: r.reason || "",
          route: { tab: "account" }
        });
        window.AfaqRBAC?.logAction("توجيه إنذار رسمي", r.targetTitle, `إنذار ${nextCount}/3`);
        showToast(nextCount >= 3 ? "تم الإنذار الثالث وحظر الحساب ⛔" : `تم تسجيل الإنذار (${nextCount}/3) ⚠️`);
        await loadAllData();
      })
    );
    sub.querySelectorAll(".btn-rep-del-post").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        if (!r || !confirm("حذف المحتوى المخالف نهائياً؟")) return;
        await deleteDoc(doc(db, r.targetCollection, r.targetId));
        await updateDoc(doc(db, "reports", r.id), { status: "resolved", actionTaken: "deleted_post" });
        window.AfaqRBAC?.logAction("حذف محتوى مخالف", r.targetTitle);
        showToast("تم الحذف ✓");
        await loadAllData();
      })
    );
    sub.querySelectorAll(".btn-rep-suspend").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        if (!r || !confirm("حظر الحساب فوراً؟")) return;
        await setDoc(doc(db, "users", r.targetOwnerId), { status: "suspended", verified: false }, { merge: true });
        await updateDoc(doc(db, "reports", r.id), { status: "resolved", actionTaken: "suspended_user" });
        window.AfaqRBAC?.logAction("حظر حساب من بلاغ", r.targetTitle);
        showToast("تم الحظر ✓");
        await loadAllData();
      })
    );
    sub.querySelectorAll(".btn-rep-resolve").forEach((btn) =>
      btn.addEventListener("click", async () => {
        await updateDoc(doc(db, "reports", btn.dataset.rid), { status: "resolved", actionTaken: "reviewed" });
        window.AfaqRBAC?.logAction("إغلاق بلاغ", btn.dataset.rid);
        showToast("تم إغلاق البلاغ ✓");
        await loadAllData();
      })
    );
    return;
  }

  // 4. المحفظة والشهادات الورقية (مع إشعارات جرس كاملة للمستخدم عند الموافقة/الرفض)
  if (s.adminSubTab === "wallet") {
    const hardcopies = s.adminHardcopyReqs || [];
    const ops = (s.adminWalletReqs || []).filter((w) => !["course_booking", "cert_hardcopy"].includes(w.requestType));
    if (!hardcopies.length && !ops.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }

    sub.innerHTML = `
      ${hardcopies.length ? `
        <div class="section-title" style="margin-bottom:8px">📦 طلبات الشهادات الورقية (${hardcopies.length})</div>
        ${hardcopies.map((h) => `
          <div class="admin-audit-card" style="border-color:#EAB308;background:#FFFDF7">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">🏅 ${escapeHtml(h.courseTitle)} (${escapeHtml(h.certCode)})</div>
                <div class="muted-xs">👤 ${escapeHtml(h.userName)} • 📍 ${escapeHtml(h.city)} — ${escapeHtml(h.address)} • 📞 ${escapeHtml(h.phone)} • 💰 ${h.amountEGP} ${cur}</div>
              </div>
              ${h.shippingStatus === "shipped" ? `<span class="status-badge status-approved">تم الشحن ✓</span>` : h.status === "approved" ? `<span class="status-badge status-interview">مدفوع — تجهيز</span>` : `<span class="status-badge status-pending">انتظار الدفع</span>`}
            </div>
            <div class="contact-actions-bar" style="flex-wrap:wrap">
              <button class="btn-gold btn-sm btn-print-hc-cert" data-code="${escapeHtml(h.certCode)}">🖨️ طباعة للختم</button>
              <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(h.phone, `مرحباً ${h.userName} — بخصوص الشهادة الورقية (${h.certCode})`)}">🟢 واتساب</a>
              ${h.status === "approved" && h.shippingStatus !== "shipped" ? `<button class="btn-success btn-sm btn-mark-hc-shipped" data-id="${h.id}">🚚 تم الشحن ✓</button>` : ""}
            </div>
          </div>
        `).join("")}
      ` : ""}

      ${ops.length ? `
        <div class="section-title" style="margin:10px 0 8px">💳 عمليات الإيداع والسحب (السحب للمدربين والمراكز فقط)</div>
        ${ops.map((w) => `
          <div class="admin-audit-card">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${w.requestType === "withdrawal" ? "⬇️ سحب مدرب/مركز" : w.requestType === "subscription_payment" ? "⭐ تمييز / اشتراك" : w.requestType === "course_deposit" ? "🛡️ جدية كورس" : "⬆️ إيداع"}: ${w.amountEGP} ${cur}</div>
                <div class="muted-xs">${escapeHtml(w.userName || w.userEmail)} • ${escapeHtml(w.method || "")} • ${escapeHtml(w.reference || w.destination || "")}</div>
                ${w.receiverSummary ? `<div class="muted-xs" style="margin-top:3px">🎯 حوّل على: <b>${escapeHtml(w.receiverSummary)}</b></div>` : ""}
                ${w.requestType === "topup" && w.senderName ? `<div class="muted-xs" style="margin-top:3px;font-weight:800;color:${w.senderNameMatchesAccount === false ? "#B91C1C" : "#15803D"}">${w.senderNameMatchesAccount === false ? `⚠️ اسم المحوِّل (${escapeHtml(w.senderName)}) مختلف عن اسم الحساب — راجع قبل الاعتماد` : "✓ اسم المحوِّل مطابق لاسم الحساب"}</div>` : ""}
              </div>
              ${getReqStatusBadge(w.status)}
            </div>
            ${w.proofBase64 ? `<img src="${escapeHtml(w.proofBase64)}" class="doc-preview-img btn-zoom-proof" alt="Proof" />` : ""}
            ${w.status === "pending" ? `<div class="actions-row"><button class="btn-success btn-adm-approve-wal" data-id="${w.id}">${t("adminApproveBtn")}</button><button class="btn-danger-outline btn-adm-reject-wal" data-id="${w.id}">${t("adminRejectBtn")}</button></div>` : ""}
          </div>
        `).join("")}
      ` : ""}
    `;

    sub.querySelectorAll(".btn-print-hc-cert").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const cSnap = await getDoc(doc(db, "certificates", btn.dataset.code));
        if (cSnap.exists()) openCertA4Direct(cSnap.data(), getCoursesCtx());
      })
    );
    sub.querySelectorAll(".btn-mark-hc-shipped").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const h = hardcopies.find((x) => x.id === btn.dataset.id);
        if (!h) return;
        await updateDoc(doc(db, "wallet_requests", h.id), { shippingStatus: "shipped", shippedAtMs: Date.now() });
        if (h.certCode) { try { await updateDoc(doc(db, "certificates", h.certCode), { isPrintedPaper: true }); } catch (_) {} }
        if (h.userId) {
          sendNotification({
            userId: h.userId, type: "cert_issued",
            titleAr: `🚚 تم شحن شهادتك الورقية المختومة (${h.certCode})`,
            titleEn: `Hardcopy Certificate Shipped (${h.certCode})`,
            bodyAr: `تم شحن الشهادة الورقية لعنوانك في ${h.city} وتحديث حالة الـ QR بنجاح.`,
            bodyEn: `Shipped to ${h.city}.`,
            route: { tab: "requests" }
          });
        }
        window.AfaqRBAC?.logAction("تأكيد شحن شهادة ورقية", h.certCode);
        showToast("تم تأكيد الشحن وإشعار المتدرب ✓");
        await loadAllData();
      })
    );
    sub.querySelectorAll(".btn-zoom-proof").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));
    sub.querySelectorAll(".btn-adm-approve-wal").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const w = ops.find((x) => x.id === btn.dataset.id);
        if (!w) return;
        btn.disabled = true;
        try {
          const uSnap = await getDoc(doc(db, "users", w.userId));
          const curBal = Number(uSnap.data()?.balanceEGP || 0);
          const amt = Number(w.amountEGP || 0);
          if (w.requestType === "withdrawal") {
            if (curBal < amt) { btn.disabled = false; return showToast("رصيد المستخدم غير كافٍ."); }
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: curBal - amt });
          } else if (w.requestType === "topup") {
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: curBal + amt });
          }
          await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved", approvedAtMs: Date.now() });
          sendNotification({
            userId: w.userId,
            type: w.requestType === "withdrawal" ? "withdrawal_approved" : "topup_approved",
            titleAr: w.requestType === "withdrawal" ? `✅ تم تحويل مبلغ السحب (${amt} ${cur}) بنجاح` : `✅ تم إضافة ${amt} ${cur} لمحفظتك بنجاح`,
            titleEn: w.requestType === "withdrawal" ? `Withdrawal Approved (${amt})` : `Wallet Topped Up (${amt})`,
            bodyAr: w.requestType === "withdrawal" ? `تم تنفيذ طلب السحب إلى (${w.reference || w.destination || ""}).` : `تم اعتماد الإيداع وإضافة الرصيد لمحفظتك الآن.`,
            bodyEn: w.reference || "",
            route: { tab: "account", subTab: "wallet" }
          });
          window.AfaqRBAC?.logAction("اعتماد معاملة محفظة", w.userName || w.userEmail, `${w.requestType} ${amt} ${cur}`);
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );
    sub.querySelectorAll(".btn-adm-reject-wal").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const w = ops.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "wallet_requests", btn.dataset.id), { status: "rejected" });
        if (w?.userId) {
          sendNotification({
            userId: w.userId, type: "wallet_rejected",
            titleAr: "تحديث بخصوص طلب المحفظة", titleEn: "Wallet Request Declined",
            bodyAr: `لم يتم اعتماد طلب (${w.amountEGP} ${cur}) — يرجى مراجعة الإيصال أو التواصل مع الدعم.`,
            bodyEn: "Request declined.",
            route: { tab: "account", subTab: "wallet" }
          });
        }
        window.AfaqRBAC?.logAction("رفض معاملة محفظة", btn.dataset.id);
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  // 5. الكورسات + اعتماد فوري + مصادرة الجدية وتقييم 1★ عند إلغاء المدرب
  if (s.adminSubTab === "courses") {
    const commPct = getCourseCommissionPct();
    const changeReqs = s.adminCourseChangeReqs || [];
    const activeCourses = getEffectiveCourses ? getEffectiveCourses().filter((c) => !c.isSeed) : [];

    sub.innerHTML = `
      <div class="section-card" style="margin-top:0;margin-bottom:12px;border-inline-start:4px solid #c89d3c">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <strong style="color:var(--navy)">🎨 لوجو الأونلاين وبنر قاعات الأوفلاين (للطباعة والتحميل)</strong>
            <div class="muted-xs">ارفع أو حمّل البنر الرسمي لقاعات الأوفلاين واللوجو الإجباري لشرائح الأونلاين.</div>
          </div>
          <button type="button" id="btnAdmBrandAssetsCourses" class="btn-gold btn-sm">📤 رفع / تحميل اللوجو والبنر</button>
        </div>
      </div>

      ${changeReqs.length ? `
        <div class="section-title" style="margin-bottom:8px">⚠️ طلبات تأجيل وإلغاء الكورسات (${pendingCourseChanges.length} قيد المراجعة)</div>
        ${changeReqs.map((r) => {
          const isPostpone = r.requestType === "course_postpone_req";
          return `
            <div class="admin-audit-card" style="border-color:${isPostpone ? "#F59E0B" : "#EF4444"}">
              <div class="applicant-head">
                <div>
                  <span class="report-reason-badge">${isPostpone ? "📅 تأجيل كورس" : "⛔ إلغاء كورس من المدرب/المركز"}</span>
                  <div style="font-weight:800;color:var(--navy)">${escapeHtml(r.courseTitle)}</div>
                  <div class="muted-xs">${escapeHtml(r.userName || r.userEmail)} • ${escapeHtml(r.oldStartDate || "-")} ${isPostpone ? `← ${escapeHtml(r.newStartDate || "")}` : ""}</div>
                </div>
                ${getReqStatusBadge(r.status)}
              </div>
              <div class="note-box">${escapeHtml(r.reason || "-")}</div>
              ${!isPostpone && r.status === "pending" ? `<div class="muted-xs" style="color:#B91C1C;font-weight:700;margin:4px 0">⚠️ اعتماد الإلغاء سيصادر 100% من مبلغ الجدية تلقائياً ويُنزل تقييم إداري (1★) على حساب المدرب/الأكاديمية ويرد 100% للمتدربين.</div>` : ""}
              ${r.status === "pending" ? `
                <div class="actions-row">
                  <button class="${isPostpone ? "btn-success" : "btn-danger"} btn-sm btn-adm-approve-crs-chg" data-id="${r.id}">${isPostpone ? "✓ اعتماد التأجيل" : "✓ اعتماد الإلغاء (خصم الجدية + 1★)"}</button>
                  <button class="btn-outline btn-sm btn-adm-reject-crs-chg" data-id="${r.id}">رفض</button>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      ` : ""}

      <div class="section-title" style="margin:10px 0 8px">🆕 كورسات جديدة بانتظار موافقتك (${(s.adminPendingCourses || []).length})</div>
      ${!(s.adminPendingCourses || []).length
        ? `<div class="card empty-state" style="padding:14px"><p>لا توجد كورسات جديدة قيد المراجعة حالياً.</p></div>`
        : s.adminPendingCourses.map((c) => {
            const price = Number(c.priceEGP || 0);
            const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
            return `
              <div class="admin-audit-card">
                <div class="applicant-head">
                  <div>
                    <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                    <div class="muted-xs">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))} • ${escapeHtml(formatCourseModeLine ? formatCourseModeLine(c) : "")}</div>
                    <div class="muted-xs">📅 ${escapeHtml(c.startDate || "")} ${c.endDate ? `← ${escapeHtml(c.endDate)}` : ""} ${c.days?.length ? `• 🗓️ ${escapeHtml(Array.isArray(c.days) ? c.days.join("، ") : c.days)}` : ""} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)} - ${escapeHtml(c.timeTo || "")}` : ""}</div>
                    <div class="muted-xs">💰 ${price} ${cur} (عمولة ${commPct}%)${Number(c.depositPaidEGP || 0) > 0 ? ` • 🛡️ جدية مدفوعة: <b>${c.depositPaidEGP} ${cur}</b>` : ""}${c.location ? ` • 📍 ${escapeHtml(c.location)}` : ""}</div>
                  </div>
                  ${getReqStatusBadge("pending")}
                </div>
                ${isOff && c.offlineObserverAgreed ? `<div class="admin-audit-ok" style="margin:6px 0">🛡️ موافق على حضور مراقب جودة من آفاق + تعليق البنر + رفع صور المحاضرة</div>` : ""}
                <div class="job-desc">${escapeHtml(getLocalizedText(c.body))}</div>
                <div class="actions-row" style="flex-wrap:wrap">
                  <button class="btn-success btn-sm btn-adm-fast-approve-crs" data-id="${c.id}">✅ اعتماد ونشر فوري بالجدول باسم آفاق</button>
                  <button class="btn-outline btn-sm btn-adm-edit-approve-crs" data-id="${c.id}">✏️ تعديل ثم اعتماد</button>
                  <button class="btn-danger-outline btn-sm btn-adm-reject-crs" data-id="${c.id}">رفض (رد الجدية 100%)</button>
                </div>
              </div>
            `;
          }).join("")}

      ${activeCourses.length ? `
        <div class="section-title" style="margin:14px 0 8px">📋 الكورسات المنشورة (الحضور + اللايف + صور الأوفلاين ومراقب الجودة + الرصيد)</div>
        ${activeCourses.map((c) => {
          const isFrozen = Boolean(c.fundsFrozen);
          const isPaidOut = Boolean(c.payoutCompleted);
          const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
          const obsSt = c.offlineObserverReport?.status;
          return `
            <div class="admin-audit-card" style="${isFrozen ? "border-color:#dc2626;background:#fff8f8" : ""}">
              <div class="applicant-head">
                <div>
                  <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                  <div class="muted-xs">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))} • 📅 ${escapeHtml(c.startDate || "-")} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)}` : ""} ${isOff ? `• 📸 صور أوفلاين: <b>${Number(c.offlineMediaCount || 0)}</b>` : ""}</div>
                  ${obsSt ? `<div class="muted-xs" style="color:${obsSt === "passed" ? "#15803D" : obsSt === "issues" ? "#DC2626" : "#B45309"};font-weight:700">🕵️ مراقب الجودة (${escapeHtml(c.offlineObserverReport.observerName || "مراقب")}): ${obsSt === "passed" ? "مطابق ✅" : obsSt === "issues" ? "توجد ملاحظات ⚠️" : "مجدولة 🕒"}</div>` : ""}
                </div>
              </div>
              <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
                <button class="btn-primary btn-sm btn-adm-open-crs-dash" data-cid="${c.id}">📋 الحضور والقاعة اللايف</button>
                ${isOff ? `<button class="btn-gold btn-sm btn-adm-off-media" data-cid="${c.id}" data-ctitle="${escapeHtml(getLocalizedText(c.title))}">📸 صور الأوفلاين ومراقب الجودة</button>` : ""}
                ${c.trainerId && !isFrozen && !isPaidOut ? `<button class="btn-success btn-sm btn-adm-release-crs" data-cid="${c.id}">💸 فك المعلّق</button>` : ""}
                ${c.trainerId && !isPaidOut ? `<button class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm btn-adm-freeze-crs" data-cid="${c.id}" data-frozen="${isFrozen ? "1" : "0"}">${isFrozen ? "🔓 فك التجميد" : "🔒 تجميد"}</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      ` : ""}
    `;

    document.getElementById("btnAdmBrandAssetsCourses")?.addEventListener("click", () => openAdminBrandAssetsUploadModal(getCoursesCtx ? getCoursesCtx() : ctx));
    sub.querySelectorAll(".btn-adm-off-media").forEach((btn) =>
      btn.addEventListener("click", () => window.AfaqOfflineMedia?.open(btn.dataset.cid, btn.dataset.ctitle, { isAdmin: true }))
    );

    sub.querySelectorAll(".btn-adm-fast-approve-crs").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id);
        if (!c) return;
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "home_posts", c.id), {
            type: "course", category: "courses", approvalStatus: "approved",
            cancelled: false, publishedBy: "آفاق للتدريب | Afaq", approvedAtMs: Date.now()
          });
          await ensureCourseGroupAndJoin(c, c.trainerId || core().state.user.uid, c.providerName || "مدرب آفاق", true);
          if (c.trainerId) {
            sendNotification({
              userId: c.trainerId, type: "trainer_course_approved",
              titleAr: "تمت الموافقة على نشر كورسك باسم آفاق للتدريب ✓", titleEn: "Your Course Was Approved ✓",
              bodyAr: `تم اعتماد ونشر كورس (${getLocalizedText(c.title)}) بكامل جدوله وتجهيز الشات الجماعي.`, bodyEn: `Course (${getLocalizedText(c.title)}) is now live.`,
              route: { tab: "account" }
            });
          }
          window.AfaqRBAC?.logAction("اعتماد ونشر كورس بالجدول", getLocalizedText(c.title));
          showToast("تم اعتماد الكورس ونشره رسمياً باسم آفاق ✓");
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );

    sub.querySelectorAll(".btn-adm-approve-crs-chg").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = changeReqs.find((x) => x.id === btn.dataset.id);
        if (!r) return;
        btn.disabled = true;
        if (r.requestType === "course_postpone_req") await handleAdminApproveCoursePostpone(r, getCoursesCtx());
        else await handleAdminApproveCourseCancel(r, getCoursesCtx());
      })
    );
    sub.querySelectorAll(".btn-adm-reject-crs-chg").forEach((btn) =>
      btn.addEventListener("click", async () => { await updateDoc(doc(db, "agency_requests", btn.dataset.id), { status: "rejected" }); showToast("تم رفض الطلب."); await loadAllData(); })
    );
    sub.querySelectorAll(".btn-adm-edit-approve-crs").forEach((btn) =>
      btn.addEventListener("click", () => { const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id); if (c) openAdminEditCourseModal(c, true); })
    );
    sub.querySelectorAll(".btn-adm-reject-crs").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "home_posts", btn.dataset.id), { approvalStatus: "rejected", cancelled: true });
        if (c) await refundTrainerDepositIfPaid(c, "رفض الكورس من الإدارة (رد 100% بدون تأثير على التقييم)");
        window.AfaqRBAC?.logAction("رفض كورس ورد الجدية", getLocalizedText(c?.title) || btn.dataset.id);
        showToast("تم رفض الكورس ورد مبلغ الجدية 100% للمدرب ✓");
        await loadAllData();
      })
    );
    sub.querySelectorAll(".btn-adm-open-crs-dash").forEach((btn) =>
      btn.addEventListener("click", () => { const c = activeCourses.find((x) => x.id === btn.dataset.cid); if (c && openTrainerAttendanceDashboard) openTrainerAttendanceDashboard(c, getCoursesCtx()); })
    );
    sub.querySelectorAll(".btn-adm-release-crs").forEach((btn) =>
      btn.addEventListener("click", async () => { const c = activeCourses.find((x) => x.id === btn.dataset.cid); if (c) await releaseCoursePendingFunds(c, getCoursesCtx()); })
    );
    sub.querySelectorAll(".btn-adm-freeze-crs").forEach((btn) =>
      btn.addEventListener("click", async () => { await toggleCourseFundsFreeze(btn.dataset.cid, btn.dataset.frozen !== "1", "تجميد إداري للمراجعة", getCoursesCtx()); await loadAllData(); })
    );
    return;
  }

  // 6. خلاصة طلبات العمالة + شات متابعة مربوط برقم الطلب (mp_<id>)
  if (s.adminSubTab === "manpower") {
    const allMp = s.adminManpowerReqs || [];
    if (!allMp.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }

    sub.innerHTML = `
      <div class="section-card" style="margin-top:0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          <div class="section-title" style="margin:0">📋 خلاصة طلبات آفاق والعمالة (${allMp.length})</div>
          <button type="button" id="btnExportMpCsv" class="btn-outline btn-sm">📥 تصدير المختارين CSV</button>
        </div>
        <div class="form-row">
          <input type="text" id="mpSearchInp" class="input" style="margin-bottom:6px" placeholder="فلتر بالمهنة أو الشركة..." />
          <select id="mpFilterSel" class="select-input" style="margin-bottom:6px">
            <option value="all">الكل (${allMp.length})</option>
            <option value="shortlisted">⭐ المختارين فقط</option>
            <option value="pending">⏳ قيد الانتظار</option>
            <option value="approved">✓ مكتمل</option>
          </select>
        </div>
        <div id="mpListBox"></div>
      </div>
    `;

    const drawMp = () => {
      const q = (document.getElementById("mpSearchInp")?.value || "").trim().toLowerCase();
      const flt = document.getElementById("mpFilterSel")?.value || "all";
      const list = allMp.filter((m) => {
        if (flt === "shortlisted" && !m.shortlisted) return false;
        if (flt !== "all" && flt !== "shortlisted" && m.status !== flt) return false;
        if (q && ![m.neededSpec, m.companyName, m.details, m.phone].filter(Boolean).join(" ").toLowerCase().includes(q)) return false;
        return true;
      });
      const box = document.getElementById("mpListBox");
      box.innerHTML = list.map((m) => `
        <div class="admin-audit-card" style="${m.shortlisted ? "border-color:#D4AF37;background:#FFFBEB" : ""}">
          <div class="applicant-head">
            <div>
              <div style="font-weight:800;color:var(--navy)">${m.shortlisted ? "⭐ " : ""}${escapeHtml(m.neededSpec)} (×${m.count || 1})</div>
              <div class="muted-xs">${escapeHtml(m.companyName)} • 📞 ${escapeHtml(m.phone)}</div>
            </div>
            ${getReqStatusBadge(m.status)}
          </div>
          <div class="job-desc">${escapeHtml(m.details)}</div>
          <div class="contact-actions-bar" style="flex-wrap:wrap">
            <button class="btn-outline btn-sm btn-mp-star" data-id="${m.id}">${m.shortlisted ? "إزالة من المختارين" : "⭐ ترشيح للمختارين"}</button>
            <button class="btn-contact btn-chat btn-chat-mp" data-id="${m.id}">💬 شات متابعة الطلب</button>
            <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(m.phone, `مرحباً ${m.companyName} — بخصوص طلب العمالة (${m.neededSpec})`)}">🟢 واتساب</a>
            <a class="btn-contact btn-call" href="tel:${escapeHtml(m.phone)}">📞 اتصال</a>
          </div>
          <div class="applicant-controls" style="margin-top:8px">
            <select class="select-input mp-status-sel" data-id="${m.id}">
              <option value="pending" ${m.status === "pending" ? "selected" : ""}>قيد الانتظار</option>
              <option value="interview" ${m.status === "interview" ? "selected" : ""}>جاري الترشيح</option>
              <option value="approved" ${m.status === "approved" ? "selected" : ""}>تم الترشيح ✓</option>
              <option value="rejected" ${m.status === "rejected" ? "selected" : ""}>مرفوض</option>
            </select>
            <input type="text" class="input mp-note-inp" style="margin-bottom:0" data-id="${m.id}" placeholder="ملاحظة..." value="${escapeHtml(m.adminNote || "")}" />
            <button class="btn-primary btn-sm btn-save-mp-status" data-id="${m.id}">حفظ ✓</button>
          </div>
        </div>
      `).join("") || `<p class="muted-sm">لا توجد طلبات مطابقة.</p>`;

      box.querySelectorAll(".btn-mp-star").forEach((b) =>
        b.addEventListener("click", async () => {
          const item = allMp.find((x) => x.id === b.dataset.id);
          item.shortlisted = !item.shortlisted;
          await updateDoc(doc(db, "agency_requests", item.id), { shortlisted: item.shortlisted });
          drawMp();
        })
      );
      box.querySelectorAll(".btn-chat-mp").forEach((btn) =>
        btn.addEventListener("click", () => {
          const item = allMp.find((x) => x.id === btn.dataset.id);
          if (!item) return;
          if (typeof ctx.openOrCreateManpowerChat === "function") ctx.openOrCreateManpowerChat(item, true);
          else if (window.AfaqStep3?.openOrCreateManpowerChat) window.AfaqStep3.openOrCreateManpowerChat(item, true);
          else startDirectChat(item.userId, item.companyName);
        })
      );
      box.querySelectorAll(".btn-save-mp-status").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const m = allMp.find((x) => x.id === btn.dataset.id);
          if (!m) return;
          const newStatus = box.querySelector(`.mp-status-sel[data-id="${m.id}"]`)?.value || "pending";
          const adminNote = (box.querySelector(`.mp-note-inp[data-id="${m.id}"]`)?.value || "").trim();
          await updateDoc(doc(db, "agency_requests", m.id), { status: newStatus, adminNote, updatedAtMs: Date.now() });
          window.AfaqRBAC?.logAction("تحديث طلب عمالة", m.neededSpec, newStatus);
          sendNotification({
            userId: m.userId, type: "manpower_request",
            titleAr: `تحديث على طلب العمالة (${m.neededSpec})`, titleEn: "Manpower Update",
            bodyAr: `الحالة: ${newStatus}${adminNote ? ` — ${adminNote}` : ""}`, bodyEn: newStatus,
            route: { tab: "requests" }
          });
          showToast("تم التحديث وإشعار الجهة ✓");
          await loadAllData();
        })
      );
    };

    document.getElementById("mpSearchInp")?.addEventListener("input", drawMp);
    document.getElementById("mpFilterSel")?.addEventListener("change", drawMp);
    document.getElementById("btnExportMpCsv")?.addEventListener("click", () => {
      const sel = allMp.filter((m) => m.shortlisted);
      const rows = sel.length ? sel : allMp;
      const csv = ["الجهة,التخصص,العدد,الهاتف,الحالة"].concat(rows.map((m) => `"${(m.companyName || "").replace(/"/g, '""')}","${(m.neededSpec || "").replace(/"/g, '""')}","${m.count || 1}","${m.phone || ""}","${m.status || ""}"`)).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
      a.download = `afaq-manpower-${Date.now()}.csv`;
      a.click();
    });
    drawMp();
    return;
  }

  // 7. اعتماد الشهادات بعد الحضور + إصدار يدوي
  if (s.adminSubTab === "certs") {
    sub.innerHTML = `
      <div class="section-card" style="margin-top:0;margin-bottom:12px;border:1.5px solid #16A34A;background:#F0FDF4">
        <div class="section-title" style="color:#166534">✅ طلبات اعتماد وإصدار الشهادات بعد تأكيد الحضور (${pendingCertApprovals.length})</div>
        <p class="muted-xs" style="margin-bottom:8px">المتدربون الذين أكّد المركز/المدرب حضورهم وبانتظار مراجعتك وموافقتك لإصدار الشهادة الرسمية بالـ QR:</p>
        ${pendingCertApprovals.length ? pendingCertApprovals.map((b) => `
          <div class="admin-audit-card" style="background:#fff">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">👤 ${escapeHtml(b.studentNameAr || b.userName)} (<span dir="ltr">${escapeHtml(b.studentNameEn || "-")}</span>)</div>
                <div class="muted-xs">🎓 الكورس: <b>${escapeHtml(b.courseTitle)}</b> • أكّد الحضور: <b>${escapeHtml(b.attendanceConfirmedByName || b.providerName || "المركز")}</b></div>
                <div class="muted-xs">${b.deliveryMode === "offline" ? "📍 أوفلاين" : `🎥 أونلاين (${Number(b.onlineAttendanceMins || 0)} دقيقة)`} • ${escapeHtml(b.userEmail || "")}</div>
              </div>
              <span class="status-badge status-interview">⏳ بانتظار موافقتك</span>
            </div>
            <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
              <button type="button" class="btn-success btn-sm btn-adm-approve-issue-cert" data-bid="${b.id}">🏅 موافقة وإصدار الشهادة (A4 + QR)</button>
              ${b.deliveryMode === "offline" || b.deliveryMode === "hybrid" ? `<button type="button" class="btn-outline btn-sm btn-adm-check-off-proof" data-cid="${escapeHtml(b.courseId)}" data-ctitle="${escapeHtml(b.courseTitle)}">📸 مراجعة صور القاعة والمراقب</button>` : ""}
            </div>
          </div>
        `).join("") : `<p class="muted-sm">لا توجد طلبات شهادات بانتظار الاعتماد حالياً.</p>`}
      </div>

      <div class="section-card" style="margin-top:0;margin-bottom:12px;border-inline-start:4px solid #c89d3c">
        <div class="section-title">🎨 لوجو الأونلاين وبنر القاعات الأوفلاين</div>
        <button type="button" id="btnAdmBrandAssetsCerts" class="btn-gold full-width">📤 رفع / تحميل اللوجو وبنر الأوفلاين للطباعة</button>
      </div>

      <div class="section-card" style="margin-top:0">
        <div class="section-title">🏅 ${t("issueCertTitle")} (إصدار يدوي)</div>
        <form id="issueCertForm" style="margin-top:10px">
          <div class="form-group"><label class="form-label">${t("issueCertEmail")}</label><input type="email" id="inpCertEmail" class="input" required placeholder="user@gmail.com" /></div>
          <div class="form-group"><label class="form-label">الاسم الرباعي بالإنجليزية *</label><input type="text" id="inpCertStudent" class="input" dir="ltr" required placeholder="Adel Nabil Abdalla Mohamed" /></div>
          <div class="form-group"><label class="form-label">اسم الكورس بالإنجليزية *</label><input type="text" id="inpCertCourse" class="input" dir="ltr" required placeholder="Construction Site Management" /></div>
          <div class="form-group"><label class="form-label">اسم الأكاديمية الشريكة (اختياري)</label><input type="text" id="inpCertPartner" class="input" dir="ltr" /></div>
          <label class="checkbox-row" style="margin-bottom:10px"><input type="checkbox" id="chkCertIsPaper" /><span>تسجيلها في QR كـ (رقمية + مطبوعة ورقياً)</span></label>
          <button type="submit" id="btnIssueCert" class="btn-primary full-width">${t("issueCertBtn")}</button>
        </form>
        <div id="lastIssuedCertPreviewBox" style="margin-top:12px"></div>
      </div>
    `;

    sub.querySelectorAll(".btn-adm-approve-issue-cert").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const b = pendingCertApprovals.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          await approveAndIssueCertificateFromBooking(b, null, getCoursesCtx());
          renderAdminPanelSection(body, ctx, access);
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );

    sub.querySelectorAll(".btn-adm-check-off-proof").forEach((btn) =>
      btn.addEventListener("click", () => window.AfaqOfflineMedia?.open(btn.dataset.cid, btn.dataset.ctitle, { isAdmin: true }))
    );

    document.getElementById("btnAdmBrandAssetsCerts")?.addEventListener("click", () => openAdminBrandAssetsUploadModal(getCoursesCtx ? getCoursesCtx() : ctx));

    document.getElementById("issueCertForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("btnIssueCert");
      btn.disabled = true;
      const email = document.getElementById("inpCertEmail").value.trim().toLowerCase();
      const studentName = document.getElementById("inpCertStudent").value.trim();
      const courseTitle = document.getElementById("inpCertCourse").value.trim();
      const partnerName = (document.getElementById("inpCertPartner")?.value || "").trim();
      const isPrintedPaper = Boolean(document.getElementById("chkCertIsPaper")?.checked);
      const code = `AFAQ-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const issueDate = new Date().toISOString().slice(0, 10);
      const certData = {
        code, studentEmail: email, studentNameEn: studentName, courseTitleEn: courseTitle,
        providerType: partnerName ? "academy" : "afaq", partnerName,
        providerLineEn: partnerName ? `In Partnership with ${partnerName}` : "",
        isPrintedPaper, issueDate, createdAt: serverTimestamp(), createdAtMs: Date.now()
      };
      try {
        await setDoc(doc(db, "certificates", code), certData);
        const uSnap = await getDocs(query(collection(db, "users"), where("email", "==", email)));
        if (!uSnap.empty) {
          const uDoc = uSnap.docs[0];
          const existingCerts = Array.isArray(uDoc.data().afaqCertificates) ? uDoc.data().afaqCertificates : [];
          existingCerts.unshift({ code, studentNameEn: studentName, courseTitleEn: courseTitle, courseTitle, partnerName, providerType: certData.providerType, isPrintedPaper, issueDate });
          await updateDoc(doc(db, "users", uDoc.id), { afaqCertificates: existingCerts });
          sendNotification({
            userId: uDoc.id, type: "cert_issued",
            titleAr: "مبروك! صدرت شهادتك على آفاق 🏅", titleEn: "Certificate Issued 🏅",
            bodyAr: `شهادة (${courseTitle}) بكود (${code}) جاهزة في بورتفوليوك.`, bodyEn: `Certificate (${code}) ready.`,
            route: { tab: "account", subTab: "portfolio" }
          });
        }
        window.AfaqRBAC?.logAction("إصدار شهادة يدوياً", code, `${studentName} — ${courseTitle}`);
        showToast(`${t("certIssuedSuccess")} (${code})`);
        document.getElementById("issueCertForm").reset();
        const box = document.getElementById("lastIssuedCertPreviewBox");
        if (box) {
          box.innerHTML = `<div class="note-box" style="margin:0">✅ صدرت الشهادة بكود <b>${escapeHtml(code)}</b> — <button type="button" id="btnOpenLastIssuedCert" class="btn-gold btn-sm">👁️ معاينة / طباعة A4</button></div>`;
          document.getElementById("btnOpenLastIssuedCert")?.addEventListener("click", () => openCertA4Direct(certData, getCoursesCtx()));
        }
      } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
    });
    return;
  }

  // 8. تبويب الرسوم والعملات + Paymob/Apple/Google Pay + البدائل الـ 3 بالتفصيل + روابط فيسبوك وجيميل خدمة العملاء + مفتاح العرض التجريبي + استيراد كشف المكاتب CSV
  const ts = s.transferSettings || {};
  const globalSnap = await getDoc(doc(db, "app_settings", "global")).catch(() => null);
  const gSet = globalSnap?.exists() ? globalSnap.data() : {};
  const currentCurrency = ts.currencySymbol || "ج.م";

  const meetDomain = String(gSet.meetingDomain || "");
  sub.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">🎥 قاعة المحاضرات المباشرة (محرك الاجتماعات)</div>
      <p class="muted-xs" style="line-height:1.7;margin:4px 0 10px">
        <b>القاعة المدمجة:</b> بث من المحاضر للطلاب + شات + رفع يد + عرض PDF — بتشتغل من غير أي إعداد، ومناسبة للمجموعات الصغيرة.<br/>
        <b>القاعة الاحترافية (Jitsi):</b> كل مميزات زووم — فيديو لكل المشاركين، مشاركة الشاشة والبرزنتيشن، سبورة، استطلاعات، غرف جانبية، خلفيات افتراضية، تسجيل، كتم الكل، غرفة انتظار — على الموبايل والكمبيوتر من المتصفح. محتاجة خادم Jitsi خاص بيكم (مثلاً <span dir="ltr">meet.afaqcareers.com</span>).
      </p>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">المحرك المستخدم</label>
          <select id="selMeetingEngine" class="input">
            <option value="builtin" ${gSet.meetingEngine !== "jitsi" ? "selected" : ""}>القاعة المدمجة</option>
            <option value="jitsi" ${gSet.meetingEngine === "jitsi" ? "selected" : ""}>القاعة الاحترافية (Jitsi)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">دومين خادم الاجتماعات</label>
          <input type="text" id="inpMeetingDomain" class="input" dir="ltr" placeholder="meet.afaqcareers.com" value="${escapeHtml(meetDomain)}" />
        </div>
      </div>
      <div id="meetDomainWarn" class="md-owner-warn ${/(^|\.)meet\.jit\.si$/i.test(meetDomain) ? "" : "hidden"}">⚠️ خادم meet.jit.si المجاني بيقفل الاجتماع المدمج في المواقع بعد 5 دقايق — مينفعش للمحاضرات. استخدم خادم خاص بيكم.</div>
      <div class="actions-row" style="gap:8px">
        <button type="button" id="btnSaveMeetingEngine" class="btn-primary btn-sm">حفظ إعداد القاعة ✓</button>
        <button type="button" id="btnTestMeetingDomain" class="btn-gold btn-sm">🔌 اختبار الخادم</button>
      </div>
    </div>

    <div class="section-card">
      <div class="section-title">🚨 الشريط العاجل أعلى التطبيق</div>
      <input type="text" id="inpUrgentBannerTxt" class="input" value="${escapeHtml(gSet.urgentBannerText || "")}" placeholder="نص إعلان عاجل يظهر في أعلى الشاشة الرئيسية..." />
      <label class="checkbox-row" style="margin-bottom:8px"><input type="checkbox" id="chkUrgentBannerOn" ${gSet.urgentBannerActive ? "checked" : ""} /><span>تفعيل الشريط العاجل الآن</span></label>
      <button type="button" id="btnSaveUrgentBanner" class="btn-primary btn-sm full-width">حفظ الشريط العاجل ✓</button>
    </div>

    <div class="section-card">
      <div class="section-title">💱 التحكم الكامل في المنصة (العملة + الروابط الرسمية + Paymob + البدائل + الرسوم)</div>
      <div style="margin:10px 0">
        <button type="button" id="btnAdmBrandAssetsSettings" class="btn-gold full-width">🎨 إدارة لوجو الأونلاين وبنر قاعات الأوفلاين</button>
      </div>
      <form id="transferSettingsForm" style="margin-top:10px">
        <!-- كارت الروابط الرسمية: فيسبوك + إيميل خدمة العملاء (الدومين الرسمي) -->
        <div class="doc-capture-box" style="background:#F8FAFC;border:1.5px solid #0B1F3A">
          <div class="form-label" style="color:#0B1F3A">🌐 روابط منصة آفاق الرسمية (تظهر فوراً في الرئيسية والفوتر وحسابي)</div>
          <div class="form-group">
            <label class="form-label">📘 رابط صفحة فيسبوك الرسمية لمنصة آفاق:</label>
            <input type="url" id="inpSetFb" class="input" dir="ltr" placeholder="https://www.facebook.com/..." value="${escapeHtml(ts.facebookUrl || "")}" />
          </div>
          <div class="form-group" style="margin-bottom:0">
            <label class="form-label">✉️ إيميل خدمة عملاء منصة آفاق (إيميل الدومين / Gmail):</label>
            <input type="email" id="inpSetSupportEmail" class="input" dir="ltr" style="margin-bottom:0" placeholder="support@afaqplatform.com" value="${escapeHtml(ts.supportEmail || "")}" />
          </div>
        </div>

        <div class="doc-capture-box" style="background:#EFF6FF;border-color:#2563EB">
          <div class="form-label" style="color:#1E3A8A">💱 العملة الرسمية + مفتاح بيانات العرض التجريبية</div>
          <div class="form-row">
            <select id="selCurrencyPreset" class="select-input">
              ${CURRENCY_PRESETS.map((c) => `<option value="${c.val}" ${currentCurrency === c.val ? "selected" : ""}>${c.label}</option>`).join("")}
              <option value="__custom__" ${!CURRENCY_PRESETS.some((c) => c.val === currentCurrency) ? "selected" : ""}>عملة أخرى (كتابة يدوية)</option>
            </select>
            <input type="text" id="inpCurrencySymbol" class="input" value="${escapeHtml(currentCurrency)}" placeholder="رمز العملة" required />
          </div>
          <label class="checkbox-row" style="font-weight:800;margin-top:4px">
            <input type="checkbox" id="chkSetShowDemo" ${ts.showDemoCatalog !== false ? "checked" : ""} />
            <span>إظهار بيانات العرض التجريبية (الباحثين الـ 840 + المدربين + الكورسات المنتهية) — أطفئه بضغطة وقت مراجعة Google Play</span>
          </label>
        </div>

        <div class="doc-capture-box" style="background:#F0FDF4;border-color:#16A34A">
          <div class="form-label" style="color:#15803D">💳 إعدادات الإيداع الفوري عبر Paymob + Apple Pay + Google Pay</div>
          <label class="checkbox-row"><input type="checkbox" id="chkSetPaymobOn" ${ts.paymobEnabled !== false ? "checked" : ""} /><span><b>إظهار بوابة Paymob للمستخدمين في المحفظة</b> — شيل العلامة واحفظ عشان تختفي، وحطها تاني عشان ترجع</span></label>
          <div class="form-row" style="margin-bottom:6px">
            <label class="checkbox-row"><input type="checkbox" id="chkSetApplePay" ${ts.paymobApplePayEnabled !== false ? "checked" : ""} /><span> تفعيل Apple Pay (عبر Paymob)</span></label>
            <label class="checkbox-row"><input type="checkbox" id="chkSetGooglePay" ${ts.paymobGooglePayEnabled !== false ? "checked" : ""} /><span>🟢 تفعيل Google Pay (عبر Paymob)</span></label>
          </div>
          <div class="form-group">
            <label class="form-label">رابط الدفع المباشر (Paymob Payment Link):</label>
            <input type="url" id="inpSetPaymobLink" class="input" dir="ltr" placeholder="https://accept.paymob.com/..." value="${escapeHtml(ts.paymobPaymentLink || "")}" />
          </div>
          <div class="form-group" style="margin-bottom:0">
            <label class="form-label">رابط الربط الأوتوماتيك (Paymob Worker URL — اختياري):</label>
            <input type="url" id="inpSetPaymobUrl" class="input" dir="ltr" style="margin-bottom:0" placeholder="https://afaq-paymob.yourname.workers.dev" value="${escapeHtml(ts.paymobWorkerUrl || "")}" />
          </div>
        </div>

        <div class="doc-capture-box" style="background:#FFFBEB;border-color:#F59E0B">
          <div class="form-label" style="color:#92400E">🏦 بيانات خيارات الإيداع البديلة الـ 3 (تظهر للمستخدم في المحفظة)</div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">1. رقم المحفظة الإلكترونية</label><input type="text" id="inpSetWallet" class="input" placeholder="010xxxxxxxx" value="${escapeHtml(ts.ewallet || "")}" required /></div>
            <div class="form-group"><label class="form-label">اسم صاحب المحفظة</label><input type="text" id="inpSetWalletName" class="input" placeholder="الاسم الكامل" value="${escapeHtml(ts.ewalletName || "")}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">2. رقم حساب إنستا باي (أو العنوان)</label><input type="text" id="inpSetInsta" class="input" placeholder="name@instapay" value="${escapeHtml(ts.instapay || "")}" required /></div>
            <div class="form-group"><label class="form-label">اسم صاحب حساب إنستا باي</label><input type="text" id="inpSetInstaName" class="input" placeholder="الاسم الكامل" value="${escapeHtml(ts.instapayName || "")}" /></div>
          </div>
          <div class="form-group"><label class="form-label">اسم البنك المربوط بإنستا باي</label><input type="text" id="inpSetInstaBank" class="input" placeholder="مثال: بنك مصر" value="${escapeHtml(ts.instapayBankName || "")}" /></div>
          <div class="form-group"><label class="form-label">لينك الدفع المباشر لـ إنستا باي (اختياري — يظهر كزر تحويل مباشر)</label><input type="url" id="inpSetInstaLink" class="input" dir="ltr" placeholder="https://ipn.eg/S/..." value="${escapeHtml(ts.instapayLink || "")}" /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">3. اسم البنك</label><input type="text" id="inpSetBankName" class="input" placeholder="البنك الأهلي المصري" value="${escapeHtml(ts.bankName || "")}" /></div>
            <div class="form-group"><label class="form-label">اسم صاحب الحساب البنكي</label><input type="text" id="inpSetBankHolder" class="input" placeholder="الاسم كما بالبنك" value="${escapeHtml(ts.bankAccountName || "")}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group" style="margin-bottom:0"><label class="form-label">رقم الحساب البنكي</label><input type="text" id="inpSetBank" class="input" dir="ltr" style="margin-bottom:0" placeholder="رقم الحساب" value="${escapeHtml(ts.bankAccountNo || ts.bank || "")}" /></div>
            <div class="form-group" style="margin-bottom:0"><label class="form-label">IBAN</label><input type="text" id="inpSetBankIban" class="input" dir="ltr" style="margin-bottom:0" placeholder="EG..." value="${escapeHtml(ts.bankIban || "")}" /></div>
          </div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">💰 مجانية المكاتب، أسعار التمييز، جدية الكورس، والعمولة (${escapeHtml(currentCurrency)})</div>
          <label class="checkbox-row" style="font-weight:800;margin-bottom:6px">
            <input type="checkbox" id="chkSetSubsFreeNow" ${ts.subscriptionsFreeNow !== false && ts.officesFreeMode !== false ? "checked" : ""} />
            <span>جعل التسجيل والنشر مجاني حالياً لجميع المكاتب والسياحة (مع بقاء تمييز الإعلانات مدفوعاً ⭐)</span>
          </label>
          <label class="checkbox-row"><input type="checkbox" id="chkSetTrialOn" ${ts.freeTrialEnabled !== false ? "checked" : ""} /><span>تفعيل الفترة المجانية عند التوثيق الأول</span></label>
          <div class="form-row">
            <div class="form-group"><label class="form-label">أيام المجاني</label><input type="number" id="inpSetTrialDays" class="input" min="0" value="${Number(ts.freeTrialDays ?? 15)}" /></div>
            <div class="form-group"><label class="form-label">عمولة الكورسات (%)</label><input type="number" id="inpSetCourseComm" class="input" min="0" max="90" value="${Number(ts.courseCommissionPct ?? 15)}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">⭐ تمييز إعلان 7 أيام (باحث/مكتب)</label><input type="number" id="inpSetFeat7" class="input" min="0" value="${Number(ts.featuredPrice7d ?? ts.featuredPrice7EGP ?? 100)}" /></div>
            <div class="form-group"><label class="form-label">👑 تمييز إعلان 30 يوم (باحث/مكتب)</label><input type="number" id="inpSetFeat30" class="input" min="0" value="${Number(ts.featuredPrice30d ?? ts.featuredPrice30EGP ?? 250)}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">الشهادة الورقية والشحن</label><input type="number" id="inpSetHardcopyPrice" class="input" min="0" value="${Number(ts.hardcopyCertPriceEGP ?? 300)}" /></div>
            <div class="form-group"><label class="form-label">جدية الكورس (مدرب/مركز)</label><input type="number" id="inpSetTrDeposit" class="input" min="0" value="${Number(ts.courseDepositEGP ?? ts.trainerDepositEGP ?? 100)}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">اشتراك إلحاق عمالة (عند التفعيل)</label><input type="number" id="inpSetSubAgency" class="input" min="0" value="${Number(ts.subPriceAgency ?? 0)}" /></div>
            <div class="form-group"><label class="form-label">اشتراك السياحة (عند التفعيل)</label><input type="number" id="inpSetSubTourism" class="input" min="0" value="${Number(ts.subPriceTourism ?? 0)}" /></div>
          </div>
          <div class="form-group" style="margin-bottom:0"><label class="form-label">اشتراك خدمات السفر (عند التفعيل)</label><input type="number" id="inpSetSubService" class="input" style="margin-bottom:0" min="0" value="${Number(ts.subPriceService ?? 0)}" /></div>
        </div>

        <button type="submit" id="btnSaveTransferSettings" class="btn-gold full-width">💾 حفظ العملة والروابط وPaymob والبدائل وكل الرسوم فوراً ✓</button>
      </form>
    </div>

    <!-- أداة استيراد كشف مكاتب إلحاق العمالة من ملف Excel/CSV بشارة "غير مسجلة بعد" -->
    <div class="section-card">
      <div class="section-title">📥 استيراد كشف وزارة العمل لمكاتب إلحاق العمالة (CSV)</div>
      <p class="muted-xs" style="margin-bottom:8px">
        ارفع ملف CSV (أعمدة: <b>الاسم بالعربي، الاسم بالإنجليزي، المدينة/العنوان، رقم الترخيص اختياري</b>) ليتم إدراج جميع المكاتب فوراً في دليل آفاق بشارة <b>«غير مسجلة على آفاق بعد»</b>.
      </p>
      <input type="file" id="inpCsvImportAgencies" accept=".csv,text/csv" class="input" />
      <div id="csvImportStatus" class="muted-xs"></div>
    </div>

    <div class="section-card">
      <div class="section-title">🔔 ${t("sendNotifTitle")}</div>
      <form id="adminSendNotifForm" style="margin-top:8px">
        <select id="inpNotifAudience" class="select-input">
          <option value="ALL">📢 جميع المستخدمين</option>
          <option value="ROLE:seeker">👷 الباحثين عن عمل</option>
          <option value="ROLE:company">🏬 الشركات</option>
          <option value="ROLE:agency">🏛️ مكاتب إلحاق العمالة</option>
          <option value="ROLE:tourism">🏝️ شركات السياحة</option>
          <option value="ROLE:service">📄 خدمات السفر</option>
          <option value="ROLE:trainer">👨‍🏫 المدربين</option>
          <option value="ROLE:center">🏫 مراكز التدريب</option>
          <option value="EMAIL">✉️ مستخدم محدد بالإيميل</option>
        </select>
        <div id="notifEmailWrap" class="form-group hidden"><input type="email" id="inpNotifEmail" class="input" placeholder="user@gmail.com" /></div>
        <input type="text" id="inpNotifTitle" class="input" required placeholder="عنوان الإشعار" />
        <textarea id="inpNotifBody" class="textarea" required placeholder="نص الإشعار..."></textarea>
        <button type="submit" id="btnAdminSendNotif" class="btn-primary full-width">${t("sendBtn")}</button>
      </form>
    </div>
  `;

  document.getElementById("selCurrencyPreset")?.addEventListener("change", (e) => {
    if (e.target.value !== "__custom__") document.getElementById("inpCurrencySymbol").value = e.target.value;
  });

  document.getElementById("inpMeetingDomain")?.addEventListener("input", (e) => {
    document.getElementById("meetDomainWarn")?.classList.toggle("hidden", !/(^|\.)meet\.jit\.si$/i.test(e.target.value.trim()));
  });
  const cleanMeetDomain = () => document.getElementById("inpMeetingDomain").value.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  document.getElementById("btnTestMeetingDomain")?.addEventListener("click", () => {
    const dm = cleanMeetDomain();
    if (!dm) return showToast("اكتب الدومين الأول.");
    const sc = document.createElement("script");
    sc.src = `https://${dm}/external_api.js?t=${Date.now()}`;
    sc.onload = () => { showToast("✅ الخادم شغال وجاهز للمحاضرات"); sc.remove(); };
    sc.onerror = () => { showToast("❌ الخادم مش بيرد — راجع الدومين"); sc.remove(); };
    document.head.appendChild(sc);
  });
  document.getElementById("btnSaveMeetingEngine")?.addEventListener("click", async () => {
    const engine = document.getElementById("selMeetingEngine").value;
    const dm = cleanMeetDomain();
    if (engine === "jitsi" && !dm) return showToast("لازم تكتب دومين الخادم لتشغيل القاعة الاحترافية.");
    await setDoc(doc(db, "app_settings", "global"), { meetingEngine: engine, meetingDomain: dm, updatedAt: serverTimestamp() }, { merge: true });
    window.AfaqRBAC?.logAction(`تغيير محرك المحاضرات إلى ${engine}`, "global");
    showToast("تم حفظ إعداد قاعة المحاضرات ✓");
  });

  document.getElementById("btnSaveUrgentBanner")?.addEventListener("click", async () => {
    await setDoc(doc(db, "app_settings", "global"), {
      urgentBannerText: document.getElementById("inpUrgentBannerTxt").value.trim(),
      urgentBannerActive: document.getElementById("chkUrgentBannerOn").checked,
      updatedAt: serverTimestamp()
    }, { merge: true });
    window.AfaqRBAC?.logAction("تحديث الشريط العاجل", "global");
    showToast("تم حفظ الشريط العاجل ✓");
    await loadAllData();
  });

  document.getElementById("btnAdmBrandAssetsSettings")?.addEventListener("click", () => openAdminBrandAssetsUploadModal(getCoursesCtx ? getCoursesCtx() : ctx));
  document.getElementById("inpNotifAudience")?.addEventListener("change", (e) => document.getElementById("notifEmailWrap")?.classList.toggle("hidden", e.target.value !== "EMAIL"));

  document.getElementById("transferSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const depositVal = Number(document.getElementById("inpSetTrDeposit").value || 0);
    const f7 = Number(document.getElementById("inpSetFeat7").value || 0);
    const f30 = Number(document.getElementById("inpSetFeat30").value || 0);
    const freeOff = document.getElementById("chkSetSubsFreeNow").checked;

    const updated = {
      currencySymbol: document.getElementById("inpCurrencySymbol").value.trim() || "ج.م",
      showDemoCatalog: document.getElementById("chkSetShowDemo").checked,
      facebookUrl: document.getElementById("inpSetFb").value.trim(),
      supportEmail: document.getElementById("inpSetSupportEmail").value.trim(),
      paymobEnabled: document.getElementById("chkSetPaymobOn").checked,
      paymobApplePayEnabled: document.getElementById("chkSetApplePay").checked,
      paymobGooglePayEnabled: document.getElementById("chkSetGooglePay").checked,
      paymobPaymentLink: document.getElementById("inpSetPaymobLink").value.trim(),
      paymobWorkerUrl: document.getElementById("inpSetPaymobUrl").value.trim(),
      subscriptionsFreeNow: freeOff,
      officesFreeMode: freeOff,
      ewallet: document.getElementById("inpSetWallet").value.trim(),
      ewalletName: document.getElementById("inpSetWalletName").value.trim(),
      instapay: document.getElementById("inpSetInsta").value.trim(),
      instapayName: document.getElementById("inpSetInstaName").value.trim(),
      instapayLink: document.getElementById("inpSetInstaLink").value.trim(),
      bankName: document.getElementById("inpSetBankName").value.trim(),
      bankAccountName: document.getElementById("inpSetBankHolder").value.trim(),
      instapayBankName: document.getElementById("inpSetInstaBank").value.trim(),
      bankAccountNo: document.getElementById("inpSetBank").value.trim(),
      bank: document.getElementById("inpSetBank").value.trim(),
      bankIban: document.getElementById("inpSetBankIban").value.trim().toUpperCase(),
      freeTrialEnabled: document.getElementById("chkSetTrialOn").checked,
      freeTrialDays: Number(document.getElementById("inpSetTrialDays").value || 0),
      subPriceAgency: Number(document.getElementById("inpSetSubAgency").value || 0),
      subPriceTourism: Number(document.getElementById("inpSetSubTourism").value || 0),
      subPriceService: Number(document.getElementById("inpSetSubService").value || 0),
      featuredPrice7d: f7,
      featuredPrice7EGP: f7,
      featuredPrice30d: f30,
      featuredPrice30EGP: f30,
      trainerDepositEGP: depositVal,
      courseDepositEGP: depositVal,
      courseCommissionPct: Number(document.getElementById("inpSetCourseComm").value || 0),
      hardcopyCertPriceEGP: Number(document.getElementById("inpSetHardcopyPrice").value || 300),
      updatedAtMs: Date.now()
    };
    await setDoc(doc(db, "settings", "transfer_accounts"), updated, { merge: true });
    s.transferSettings = { ...s.transferSettings, ...updated };
    window.AfaqRBAC?.logAction("تحديث إعدادات المنصة والروابط وPaymob", updated.currencySymbol);
    showToast(`تم حفظ العملة (${updated.currencySymbol}) والروابط وPaymob وكل الإعدادات بنجاح ✓`);
    await loadAllData();
  });

  // استيراد مكاتب إلحاق العمالة من CSV بشارة "غير مسجلة بعد"
  document.getElementById("inpCsvImportAgencies")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const statusEl = document.getElementById("csvImportStatus");
    if (statusEl) statusEl.textContent = "⏳ جاري قراءة واستيراد كشف المكاتب...";
    try {
      const txt = await file.text();
      const lines = txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      let imported = 0;
      for (let i = 0; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        const nameAr = cols[0] || "";
        if (!nameAr || /الاسم|name/i.test(nameAr)) continue;
        const nameEn = cols[1] || nameAr;
        const city = cols[2] || "مصر";
        const lic = cols[3] || "";
        const docId = `csv_ag_${Date.now()}_${i}`;
        await setDoc(doc(db, "agency_pages", docId), {
          officeType: "agency",
          unregisteredDirectory: true,
          verified: false,
          activated: false,
          name: { ar: nameAr, en: nameEn },
          city: { ar: city, en: city },
          license: lic,
          about: { ar: "مكتب إلحاق عمالة مصري مدرج في دليل آفاق (غير مسجل على آفاق بعد).", en: "Listed in Afaq directory (Not registered yet)." },
          createdAtMs: Date.now()
        });
        imported += 1;
      }
      if (statusEl) statusEl.innerHTML = `<b style="color:#15803D">✅ تم استيراد ${imported} مكتب إلحاق عمالة بنجاح بشارة «غير مسجلة بعد»!</b>`;
      window.AfaqRBAC?.logAction("استيراد كشف مكاتب CSV", `${imported} مكتب`);
      await loadAllData();
    } catch (err) {
      if (statusEl) statusEl.innerHTML = `<b style="color:#DC2626">خطأ في الاستيراد: ${escapeHtml(err.message)}</b>`;
    }
    e.target.value = "";
  });

  document.getElementById("adminSendNotifForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const audience = document.getElementById("inpNotifAudience").value;
    const title = document.getElementById("inpNotifTitle").value.trim();
    const msgBody = document.getElementById("inpNotifBody").value.trim();
    const btn = document.getElementById("btnAdminSendNotif");
    btn.disabled = true;
    try {
      if (audience === "ALL") {
        await sendNotification({ userId: "ALL", type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route: { tab: "home" } });
      } else if (audience === "EMAIL") {
        const targetEmail = (document.getElementById("inpNotifEmail")?.value || "").trim().toLowerCase();
        const uSnap = await getDocs(query(collection(db, "users"), where("email", "==", targetEmail)));
        if (uSnap.empty) { btn.disabled = false; return showToast("لم يتم العثور على المستخدم."); }
        await sendNotification({ userId: uSnap.docs[0].id, type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route: { tab: "home" } });
      } else if (audience.startsWith("ROLE:")) {
        const targetRole = audience.slice(5);
        for (const u of (s.adminUsers || []).filter((x) => (x.role || "seeker") === targetRole)) {
          await sendNotification({ userId: u.id, type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route: { tab: "home" } });
        }
      }
      window.AfaqRBAC?.logAction("إرسال إشعار جماعي", audience, title);
      showToast(t("notifSentSuccess"));
      document.getElementById("adminSendNotifForm").reset();
      document.getElementById("notifEmailWrap")?.classList.add("hidden");
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });
}
