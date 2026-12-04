// ===== وحدة حسابي، بوابة التوثيق، المحفظة + Paymob، الشهادات A4، ولوحة الإدارة الشاملة (v21) =====
import { db } from "../config/firebase.js?v=15";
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
import { SPECIALTY_KEYS } from "../data/catalog.js?v=15";
import {
  openAdminBrandAssetsUploadModal,
  openBrandAssetsDownloadModal,
  openCertificateA4Modal as openCertA4Direct,
  releaseCoursePendingFunds,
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

const ROLE_LABELS_AR = {
  seeker: "باحث عن عمل",
  company: "شركة",
  agency: "مكتب إلحاق عمالة",
  tourism: "شركة سياحة",
  service: "خدمات سفر وترجمة",
  trainer: "مدرب معتمد",
  center: "مركز تدريب / أكاديمية"
};

export function renderAccountExtrasView(ctx) {
  const container = document.getElementById("step3AccountExtra");
  if (!container) return;
  const { core, s, isSuperAdmin, isUnverifiedBusiness } = ctx;
  const { state, t } = core();
  if (!state.user || !state.userData) {
    container.innerHTML = "";
    return;
  }

  const showAdmin = isSuperAdmin();
  const role = state.userData?.role || "seeker";
  const isSeeker = role === "seeker" && !showAdmin;
  const showVerifyTab = !isSeeker; // الباحث عن عمل لا يحتاج توثيق نهائياً
  const needsVerifyLock = Boolean(isUnverifiedBusiness && isUnverifiedBusiness());

  if (s.accountSubTab === "admin" && !showAdmin) s.accountSubTab = "portfolio";
  if (s.accountSubTab === "verify" && !showVerifyTab) s.accountSubTab = "portfolio";

  container.innerHTML = `
    ${needsVerifyLock ? `
      <div class="expiry-banner danger" style="margin-top:10px;margin-bottom:6px">
        🔒 <b>التوثيق إلزامي لتفعيل حسابك (${ROLE_LABELS_AR[role] || role}):</b><br/>
        يرجى رفع الأوراق المطلوبة من تبويب <b>«التوثيق»</b> أدناه وانتظار موافقة إدارة آفاق لتتمكن من النشر، طلب العمالة، تقديم الكورسات، أو الدردشة. (أو غيّر نوع حسابك إلى «باحث عن عمل» من الإعدادات إذا كنت فرداً).
      </div>
    ` : ""}

    <div class="sub-tabs" style="margin-top:12px">
      <button class="sub-tab-btn ${s.accountSubTab === "portfolio" ? "active" : ""}" data-acctab="portfolio">${t("accTabPortfolio")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "wallet" ? "active" : ""}" data-acctab="wallet">${t("accTabWallet")}</button>
      ${showVerifyTab ? `<button class="sub-tab-btn ${s.accountSubTab === "verify" ? "active" : ""}" data-acctab="verify">${needsVerifyLock ? "🔒 " : ""}${t("accTabVerify")}</button>` : ""}
      <button class="sub-tab-btn ${s.accountSubTab === "settings" ? "active" : ""}" data-acctab="settings">${t("accTabSettings")}</button>
      ${showAdmin ? `<button class="sub-tab-btn ${s.accountSubTab === "admin" ? "active" : ""}" data-acctab="admin">${t("accTabAdmin")}</button>` : ""}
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
  else if (s.accountSubTab === "wallet") renderWalletSection(body, ctx);
  else if (s.accountSubTab === "verify" && showVerifyTab) renderDynamicVerifyAndSubSection(body, ctx);
  else if (s.accountSubTab === "settings") renderAccountSettingsSection(body, ctx);
  else if (s.accountSubTab === "admin") renderAdminPanelSection(body, ctx);
}

// ===== 1. السيرة الذاتية والبورتفوليو الفردي (CV A4) + شهادات آفاق الاحترافية =====
function renderPortfolioSection(body, ctx) {
  const {
    core, s, compressImageFile, openSingleCVPreview,
    mergeUserCertificates, getCoursesCtx, openCertificateA4Modal,
    openHardcopyCertModal, getHardcopyCertPrice
  } = ctx;
  const { state, t, escapeHtml, getLocalizedText } = core();
  const u = state.userData;
  const p = u.portfolio || {};
  const afaqCerts = mergeUserCertificates
    ? mergeUserCertificates(u.afaqCertificates || [])
    : (Array.isArray(u.afaqCertificates) ? u.afaqCertificates : []);
  const hcPrice = getHardcopyCertPrice ? getHardcopyCertPrice() : 300;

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
    box.querySelectorAll(".btn-rem-exp").forEach((b) =>
      b.addEventListener("click", () => {
        s.draftExperiences.splice(Number(b.dataset.i), 1);
        drawExps();
      })
    );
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
    box.querySelectorAll(".btn-rem-cert").forEach((b) =>
      b.addEventListener("click", () => {
        s.draftCertificates.splice(Number(b.dataset.i), 1);
        drawCerts();
      })
    );
  };

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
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
                <button type="button" class="btn-gold btn-sm btn-pf-hardcopy-cert" data-cidx="${idx}">📦 طلبها ورقياً (${hcPrice} ج.م)</button>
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

  body.querySelectorAll(".btn-pf-view-cert").forEach((b) =>
    b.addEventListener("click", () => {
      const cert = afaqCerts[Number(b.dataset.cidx)];
      if (cert) {
        const fn = openCertA4Direct || openCertificateA4Modal;
        if (fn) fn(cert, getCoursesCtx());
      }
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

// ===== 2. المحفظة (الرصيد القابل للسحب + المعلّق + Paymob الأوتوماتيك + الشحن اليدوي + السحب) =====
function renderWalletSection(body, ctx) {
  const { core, s, compressImageFile, loadAllData, getCourseCommissionPct } = ctx;
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  const isAr = state.lang === "ar";
  const role = state.userData?.role || "seeker";
  const isTrainingProvider = ["trainer", "center"].includes(role);
  const canWithdraw = isTrainingProvider || ctx.isSuperAdmin?.();
  const availableBal = Number(state.userData?.balanceEGP || 0);
  const pendingBal = Number(state.userData?.pendingBalanceEGP || 0);
  const commPct = getCourseCommissionPct ? getCourseCommissionPct() : 15;
  const paymobUrl = String(s.transferSettings?.paymobWorkerUrl || "").trim().replace(/\/+$/, "");
  const paymobReady = Boolean(s.transferSettings?.paymobEnabled && paymobUrl);
  s.tempWalletProofBase64 = "";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="wallet-box" style="margin-bottom:8px">
        <span>${isAr ? "💳 الرصيد المتاح / القابل للسحب" : "💳 Available / Withdrawable Balance"}</span>
        <span class="wallet-amount">${availableBal} ${t("egp")}</span>
      </div>

      ${(isTrainingProvider || pendingBal > 0 || ctx.isSuperAdmin?.()) ? `
        <div class="wallet-box" style="background:#FFFBEB;border:1px solid #F59E0B;margin-bottom:10px">
          <div>
            <div style="font-weight:800;color:#92400E">⏳ ${isAr ? "الرصيد المعلّق (مستحقات الكورسات الجارية)" : "Pending Balance (Active Courses)"}</div>
            <div class="muted-xs" style="color:#78350F">
              ${isAr
                ? `صافي مستحقاتك بعد عمولة آفاق (${commPct}%) — ينتقل للرصيد القابل للسحب بعد انتهاء الكورس بالكامل.`
                : `Net earnings after ${commPct}% Afaq fee — unlocks after course completion.`}
            </div>
          </div>
          <span class="wallet-amount" style="color:#B45309">${pendingBal} ${t("egp")}</span>
        </div>
      ` : ""}

      ${paymobReady ? `
        <div class="doc-capture-box" style="background:#F0FDF4;border-color:#22C55E;margin-bottom:14px">
          <div class="section-title" style="color:#15803D;margin-bottom:4px">⚡ ${isAr ? "شحن فوري أوتوماتيك (Paymob — فيزا / محفظة إلكترونية)" : "Instant Auto Top-Up (Paymob — Card / E-Wallet)"}</div>
          <p class="muted-xs" style="margin-bottom:8px;color:#166534">
            ${isAr ? "يُضاف الرصيد لمحفظتك لحظياً فور إتمام الدفع بدون انتظار مراجعة." : "Balance is credited automatically right after payment."}
          </p>
          <form id="paymobAutoForm">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">${t("topUpAmount")} (${t("egp")})</label>
                <input type="number" id="inpPaymobAmount" class="input" min="20" required placeholder="500" />
              </div>
              <div class="form-group">
                <label class="form-label">${isAr ? "وسيلة الدفع" : "Payment Method"}</label>
                <select id="inpPaymobMethod" class="select-input">
                  <option value="card">💳 Visa / Mastercard</option>
                  <option value="wallet">📱 ${isAr ? "محفظة إلكترونية (فودافون/اتصالات/أورنج)" : "Mobile E-Wallet"}</option>
                </select>
              </div>
            </div>
            <div id="paymobWalletPhoneWrap" class="form-group hidden">
              <label class="form-label">${isAr ? "رقم المحفظة الإلكترونية للدفع *" : "E-Wallet Phone Number *"}</label>
              <input type="tel" id="inpPaymobPhone" class="input" placeholder="01xxxxxxxxx" value="${escapeHtml(state.userData?.portfolio?.phone || "")}" />
            </div>
            <button type="submit" id="btnPaymobPayNow" class="btn-success full-width">⚡ ${isAr ? "ادفع واشحن رصيدك فوراً الآن" : "Pay & Credit Wallet Instantly"}</button>
          </form>
        </div>
      ` : `
        <div class="note-box" style="margin-top:0;margin-bottom:12px">
          ⚡ <b>${isAr ? "الشحن الفوري بالفيزا والمحافظ (Paymob):" : "Instant Card / E-Wallet (Paymob):"}</b>
          ${isAr ? "سيتم تفعيله قريباً — يمكنك حالياً الشحن بالتحويل المباشر أدناه وتتم المراجعة فوراً." : "Activating soon — use direct transfer below for now."}
        </div>
      `}

      <div class="section-title">${t("topUpTitle")}</div>
      <div class="note-box" style="margin-bottom:12px">
        <strong>${t("transferInfoHeading")}</strong><br/>
        • ${t("methodInstaPay")}: <b>${escapeHtml(s.transferSettings.instapay)}</b><br/>
        • ${t("methodEWallet")}: <b>${escapeHtml(s.transferSettings.ewallet)}</b><br/>
        • ${t("methodBank")}: <b>${escapeHtml(s.transferSettings.bank)}</b>
      </div>

      <form id="topUpForm">
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("topUpAmount")}</label><input type="number" id="inpTopUpAmount" class="input" min="50" required placeholder="500" /></div>
          <div class="form-group"><label class="form-label">${t("topUpMethod")}</label><select id="inpTopUpMethod" class="select-input"><option value="instapay">${t("methodInstaPay")}</option><option value="ewallet">${t("methodEWallet")}</option><option value="bank">${t("methodBank")}</option></select></div>
        </div>
        <div id="walletDynamicFields"></div>
        <div class="form-group">
          <label class="form-label">${t("proofScreenshotLabel")}</label>
          <input type="file" id="inpWalletProof" accept="image/*" required style="font-size:12px;max-width:100%" />
          <img id="walletProofPreview" class="doc-preview-img hidden" alt="Proof" />
        </div>
        <button type="submit" id="btnSendTopUp" class="btn-primary full-width">${t("sendTopUpBtn")}</button>
      </form>
    </div>

    <div class="section-card">
      <div class="section-title">⬇️ ${t("withdrawTitle")}</div>
      <div class="note-box" style="margin-top:8px;margin-bottom:10px">
        • السحب متاح <b>للمدربين والأكاديميات ومراكز التدريب</b> من الرصيد القابل للسحب (أو استرداد الرصيد في حالة إلغاء كورس).<br/>
        • يُشترط <b>تطابق اسم صاحب الحساب البنكي أو المحفظة</b> مع الاسم المسجّل على آفاق (<b>${escapeHtml(state.userData?.name || "")}</b>)، ويتم التحويل خلال <b>يوم عمل واحد</b>.
      </div>
      ${canWithdraw || availableBal > 0 ? `
        <form id="withdrawForm" style="margin-top:8px">
          <div class="form-row">
            <div class="form-group"><label class="form-label">${t("withdrawAmountLabel")}</label><input type="number" id="inpWithdrawAmount" class="input" min="50" required placeholder="200" /></div>
            <div class="form-group"><label class="form-label">${t("withdrawMethodLabel")}</label><select id="inpWithdrawMethod" class="select-input"><option value="bank">${t("methodBank")}</option><option value="ewallet">${t("methodEWallet")}</option><option value="instapay">${t("methodInstaPay")}</option></select></div>
          </div>
          <div class="form-group">
            <label class="form-label">اسم صاحب الحساب البنكي / المحفظة (مطابق للاسم المسجّل) *</label>
            <input type="text" id="inpWithdrawHolderName" class="input" required value="${escapeHtml(state.userData?.name || "")}" />
          </div>
          <div class="form-group"><label class="form-label">${t("withdrawDestLabel")} (اسم البنك + رقم الحساب / رقم المحفظة)</label><input type="text" id="inpWithdrawDest" class="input" required placeholder="مثال: البنك الأهلي - 123456789 / 01xxxxxxxxx" /></div>
          <button type="submit" id="btnSendWithdraw" class="btn-outline full-width">${t("sendWithdrawBtn")}</button>
        </form>
      ` : `<p class="muted-sm">لا يوجد رصيد قابل للسحب حالياً.</p>`}
    </div>
  `;

  // ربط Paymob الأوتوماتيك عند التفعيل من لوحة الإدارة
  if (paymobReady) {
    const methodSel = document.getElementById("inpPaymobMethod");
    const phoneWrap = document.getElementById("paymobWalletPhoneWrap");
    methodSel?.addEventListener("change", () => {
      phoneWrap?.classList.toggle("hidden", methodSel.value !== "wallet");
    });

    document.getElementById("paymobAutoForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const amountEGP = Number(document.getElementById("inpPaymobAmount")?.value || 0);
      const method = methodSel?.value || "card";
      const phone = (document.getElementById("inpPaymobPhone")?.value || state.userData?.portfolio?.phone || "01000000000").trim();
      if (amountEGP < 20) return showToast(isAr ? "الحد الأدنى للشحن 20 ج.م." : "Minimum top-up is 20 EGP.");
      if (method === "wallet" && phone.length < 10) return showToast(isAr ? "أدخل رقم المحفظة الإلكترونية بشكل صحيح." : "Enter a valid wallet phone.");

      const btn = document.getElementById("btnPaymobPayNow");
      btn.disabled = true;
      btn.textContent = isAr ? "جاري التحويل لبوابة الدفع الآمنة..." : "Connecting to Paymob...";
      try {
        const res = await fetch(`${paymobUrl}/create-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountEGP,
            method,
            phone,
            userId: state.user.uid,
            userEmail: state.user.email,
            userName: state.userData?.name || "Afaq User"
          })
        });
        const data = await res.json();
        if (!res.ok || !data?.paymentUrl) throw new Error(data?.error || "تعذّر إنشاء رابط الدفع");
        window.open(data.paymentUrl, "_blank", "noopener");
        showToast(isAr ? "تم فتح صفحة الدفع الآمنة — سينزل الرصيد تلقائياً فور الدفع ✓" : "Payment page opened — balance updates automatically ✓");
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = isAr ? "⚡ ادفع واشحن رصيدك فوراً الآن" : "⚡ Pay & Credit Wallet Instantly";
      }
    });
  }

  const renderMethodInputs = () => {
    const method = document.getElementById("inpTopUpMethod").value;
    const dyn = document.getElementById("walletDynamicFields");
    if (method === "instapay") {
      dyn.innerHTML = `<div class="form-group"><label class="form-label">${t("senderInstaLabel")}</label><input type="text" id="inpSenderAccount" class="input" required placeholder="name@instapay" /></div>`;
    } else if (method === "ewallet") {
      dyn.innerHTML = `<div class="form-group"><label class="form-label">${t("senderWalletLabel")}</label><input type="tel" id="inpSenderPhone" class="input" required placeholder="01xxxxxxxxx" /></div>`;
    } else {
      dyn.innerHTML = `<div class="form-row"><div class="form-group"><label class="form-label">${t("senderBankAccountLabel")}</label><input type="text" id="inpSenderAccount" class="input" /></div><div class="form-group"><label class="form-label">${t("bankRefLabel")}</label><input type="text" id="inpBankRef" class="input" /></div></div>`;
    }
  };
  document.getElementById("inpTopUpMethod").addEventListener("change", renderMethodInputs);
  renderMethodInputs();

  document.getElementById("inpWalletProof").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempWalletProofBase64 = await compressImageFile(file, 640, 640, 0.7);
    const prev = document.getElementById("walletProofPreview");
    prev.src = s.tempWalletProofBase64;
    prev.classList.remove("hidden");
  });

  document.getElementById("topUpForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!s.tempWalletProofBase64) return showToast(t("proofRequiredErr"));
    const btn = document.getElementById("btnSendTopUp");
    btn.disabled = true;
    const amount = Number(document.getElementById("inpTopUpAmount").value || 0);
    const method = document.getElementById("inpTopUpMethod").value;
    const senderInfo = document.getElementById("inpSenderAccount")?.value.trim() || document.getElementById("inpSenderPhone")?.value.trim() || "";
    const bankRef = document.getElementById("inpBankRef")?.value.trim() || "";
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "topup", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: amount, method, senderInfo, bankRef,
        reference: [senderInfo, bankRef].filter(Boolean).join(" • ") || "Screenshot",
        proofBase64: s.tempWalletProofBase64, status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "wallet_topup",
        titleAr: "طلب شحن محفظة جديد", titleEn: "New Wallet Top-Up Request",
        bodyAr: `${state.userData?.name || state.user.email} طلب شحن ${amount} ج.م عبر ${method}`,
        bodyEn: `${state.userData?.name || state.user.email} requested ${amount} EGP top-up via ${method}`
      });
      showToast(t("topUpSent"));
      document.getElementById("topUpForm").reset();
      s.tempWalletProofBase64 = "";
      document.getElementById("walletProofPreview").classList.add("hidden");
      renderMethodInputs();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });

  document.getElementById("withdrawForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById("inpWithdrawAmount").value || 0);
    if (amount > Number(state.userData?.balanceEGP || 0)) return showToast(t("withdrawInsufficient"));
    const btn = document.getElementById("btnSendWithdraw");
    btn.disabled = true;
    const method = document.getElementById("inpWithdrawMethod").value;
    const holderName = document.getElementById("inpWithdrawHolderName").value.trim();
    const dest = document.getElementById("inpWithdrawDest").value.trim();
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "withdrawal", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        accountHolderName: holderName,
        amountEGP: amount, method, destination: dest, reference: `${holderName} — ${dest}`,
        status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "wallet_withdrawal",
        titleAr: "طلب سحب رصيد جديد (خلال يوم عمل)", titleEn: "New Withdrawal Request",
        bodyAr: `${state.userData?.name || state.user.email} طلب سحب ${amount} ج.م — صاحب الحساب: (${holderName}) إلى (${dest})`,
        bodyEn: `${state.userData?.name || state.user.email} requested ${amount} EGP payout to (${dest})`
      });
      showToast(t("withdrawSent"));
      document.getElementById("withdrawForm").reset();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });
}

// ===== 3. التوثيق الديناميكي حسب نوع الحساب (للشركات والمكاتب والمدربين والمراكز فقط) =====
function getRequiredDocsForRole(role, companyScope) {
  if (role === "company") {
    if (companyScope === "outside_egypt") {
      return [
        { key: "foreignProof", title: "📄 ما يثبت تسجيل/ملكية الشركة خارج مصر (سجل تجاري أجنبي / تفويض)", fieldLabel: "رقم تسجيل الشركة بالخارج" }
      ];
    }
    return [
      { key: "cr", title: "📑 السجل التجاري للشركة (داخل مصر)", fieldLabel: "رقم السجل التجاري" },
      { key: "tax", title: "🧾 البطاقة الضريبية للشركة", fieldLabel: "رقم التسجيل الضريبي" }
    ];
  }
  if (role === "tourism") {
    return [
      { key: "cr", title: "📑 السجل التجاري لشركة السياحة", fieldLabel: "رقم السجل التجاري" },
      { key: "license", title: "🏝️ ترخيص وزارة السياحة أو ما يثبت النشاط", fieldLabel: "رقم ترخيص السياحة" }
    ];
  }
  if (role === "service") {
    return [
      { key: "cr", title: "📄 إثبات مكتب خدمات السفر والترجمة (سجل/ترخيص)", fieldLabel: "رقم السجل أو الترخيص" },
      { key: "tax", title: "🧾 البطاقة الضريبية أو إثبات المقر", fieldLabel: "رقم التسجيل" }
    ];
  }
  if (role === "center") {
    return [
      { key: "cr", title: "🏫 مستند تسجيل المركز / الأكاديمية", fieldLabel: "رقم تسجيل المركز" },
      { key: "license", title: "📜 ترخيص مزاولة التدريب / إثبات النشاط", fieldLabel: "رقم التصريح" }
    ];
  }
  if (role === "trainer") {
    return [
      { key: "idCard", title: "🪪 صورة البطاقة الشخصية للمدرب (إلزامي للاعتماد)", fieldLabel: "الرقم القومي" }
    ];
  }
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
    isPageOwnerAccount, loadAllData
  } = ctx;
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  const role = state.userData?.role || "seeker";
  const sub = core().getSubscriptionInfo(state.userData);
  const subPrice = getSubscriptionPrice(role);
  const trialDays = getTrialDays();
  const docsConfig = getRequiredDocsForRole(role, s.verifyCompanyScope || "inside_egypt");

  docsConfig.forEach((d) => {
    if (!s.verifyDocs[d.key]) {
      s.verifyDocs[d.key] = { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false };
    }
  });

  const subCardHtml = sub.needed ? `
    <div class="sub-card ${sub.status === "active" ? "active" : sub.status === "trial" ? "trial" : sub.status === "expired" ? "expired" : ""}">
      <div class="sub-title">⭐ اشتراك الحساب الشهري (${subPrice} ${t("egp")} / شهر)</div>
      <div class="sub-meta">
        ${trialDays > 0 ? `• يشمل <b>${trialDays} يوم مجاني</b> عند التوثيق الأول، وبعدها اشتراك شهري <b>${subPrice} ${t("egp")}</b>.<br/>` : `• الاشتراك الشهري الحالي: <b>${subPrice} ${t("egp")}</b>.<br/>`}
        • إذا لم يتم التجديد عند الانتهاء ينتقل المكتب لآخر الصفحة بوسم <b>«غير مسجل من آفاق»</b> حتى التجديد.
      </div>
      <div class="sub-meta" style="margin-top:6px;font-weight:800">
        ${sub.status === "trial" ? `${t("subStatusTrial")} — ${t("subEndsAt")} ${formatDateShort(sub.endsAtMs)}`
          : sub.status === "active" ? `${t("subStatusActive")} — ${t("subEndsAt")} ${formatDateShort(sub.endsAtMs)}`
          : sub.status === "expired" ? "⛔ الاشتراك منتهي — حالتك الآن «غير مسجل من آفاق»"
          : t("subStatusPending")}
      </div>
      ${state.userData?.verified ? `<button id="btnRenewOfficeSub" class="btn-primary btn-sm" style="margin-top:10px">تجديد الاشتراك لمدة 30 يوماً (${subPrice} ${t("egp")})</button>` : ""}
    </div>
  ` : (role === "company"
    ? `<div class="company-info-banner">🏬 <b>حساب الشركات مجاني بالكامل</b> — بعد التوثيق يظهر اسم وبورتفوليو شركتك في الدليل وتطلب احتياجاتك من العمالة من آفاق مجاناً.</div>`
    : "");

  const isRenewal = Boolean(state.userData?.verified);

  body.innerHTML = `
    ${subCardHtml}
    <div class="section-card" style="margin-top:0">
      <div class="section-title">📷 ${isRenewal ? "تجديد / تحديث المستندات والاعتماد" : t("verifyTitle")}</div>
      <p class="muted-sm">🔒 المستندات تُرفع <b>بسرية تامة لإدارة آفاق فقط</b> ولا تظهر للجمهور. سيقوم النظام بمسح الأرقام تلقائياً ويمكنك تعديلها يدوياً.</p>

      ${role === "company" ? `
        <div class="form-group" style="margin-top:10px">
          <label class="form-label">نطاق الشركة / Location</label>
          <select id="selVerifyCompanyScope" class="select-input">
            <option value="inside_egypt" ${s.verifyCompanyScope !== "outside_egypt" ? "selected" : ""}>شركة داخل مصر (السجل التجاري + البطاقة الضريبية فقط)</option>
            <option value="outside_egypt" ${s.verifyCompanyScope === "outside_egypt" ? "selected" : ""}>شركة خارج مصر (ما يثبت تسجيل/ملكية الشركة بالخارج)</option>
          </select>
        </div>
      ` : ""}

      <div class="form-row" style="margin-top:8px">
        <div class="form-group"><label class="form-label">${role === "trainer" ? "اسم المدرب الكامل" : t("reqCompanyName")}</label><input type="text" id="inpVerifyOfficeName" class="input" value="${escapeHtml(state.userData?.name || "")}" /></div>
        <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="inpVerifyOfficeCity" class="input" placeholder="مثال: القاهرة / الرياض" value="${escapeHtml(core().getLocalizedText(state.userData?.officeCity) || "")}" /></div>
      </div>

      ${role !== "trainer" ? `
        <div class="form-group">
          <label class="form-label">📅 تاريخ انتهاء التصريح / السجل التجاري (للتذكير التلقائي قبل التجديد)</label>
          <input type="date" id="inpVerifyDocExpiry" class="input" value="${escapeHtml(s.verifyDocExpiry || state.userData?.docExpiryDate || state.userData?.commercialRegisterExpiry || "")}" />
        </div>
      ` : `
        <div class="form-group">
          <label class="form-label">اللقب المفضّل للمدرب</label>
          <select id="inpVerifyTrainerTitle" class="select-input">
            ${TRAINER_TITLE_OPTIONS.map((o) => `<option value="${o}" ${s.verifyTrainerTitle === o ? "selected" : ""}>${o}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">🏫 الأماكن التي درّبت فيها سابقاً</label>
          <textarea id="inpVerifyPlacesTaught" class="textarea" placeholder="اذكر الأكاديميات، الشركات، أو المراكز التي قدّمت بها كورسات سابقاً...">${escapeHtml(s.verifyPlacesTaught || "")}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">📚 أين تدرّبت وتأهّلت؟ (الجهات التي حصلت منها على خبراتك)</label>
          <textarea id="inpVerifyPlacesTrained" class="textarea" placeholder="الجامعات، المعاهد، أو الجهات التدريبية التي تدرّبت بها...">${escapeHtml(s.verifyPlacesTrained || "")}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">✨ وصف مجالات عملك وخبراتك التدريبية</label>
          <textarea id="inpVerifyTrainerBio" class="textarea" placeholder="اوصف مجالات التدريب التي تتقنها وعدد سنوات خبرتك...">${escapeHtml(s.verifyTrainerBio || "")}</textarea>
        </div>
      `}

      ${docsConfig.map((d) => {
        const cur = s.verifyDocs[d.key];
        return `
          <div class="doc-capture-box">
            <div class="doc-capture-head">
              <strong style="font-size:13px;color:var(--navy)">${d.title}</strong>
              <div class="doc-upload-actions">
                <label class="btn-camera">📷 كاميرا<input type="file" accept="image/*" capture="environment" class="hidden doc-file-input" data-dockey="${d.key}" /></label>
                <label class="btn-upload-file">📁 رفع ملف<input type="file" accept="image/*" class="hidden doc-file-input" data-dockey="${d.key}" /></label>
              </div>
            </div>
            <div id="ocrStatus-${d.key}" class="ocr-status">${cur.img ? t("ocrDone") : ""}</div>
            ${cur.img ? `<img src="${cur.img}" class="doc-preview-img btn-zoom-img" alt="${d.key}" />` : ""}
            <div class="form-group" style="margin-bottom:4px">
              <label class="form-label">${d.fieldLabel}</label>
              <input type="text" class="input ocr-val-input" style="margin-bottom:0" data-dockey="${d.key}" placeholder="يُكتب تلقائياً بعد المسح ويمكنك تعديله يدوياً" value="${escapeHtml(cur.val)}" />
            </div>
            ${cur.ocrNum ? `<div class="ocr-original-hint">${t("ocrOriginalLabel")} <b>${escapeHtml(cur.ocrNum)}</b></div>` : ""}
            <div id="ocrWarn-${d.key}" class="ocr-edit-alert ${cur.edited ? "" : "hidden"}">${t("ocrEditedWarn")}</div>
          </div>
        `;
      }).join("")}

      ${role === "trainer" ? `
        <div class="doc-capture-box">
          <div class="form-label">🏅 رفع شهادات المدرب المعتمدة (للمراجعة والاعتماد من الإدارة)</div>
          <input type="text" id="inpVerTrCertName" class="input" style="margin-bottom:8px" placeholder="اسم الشهادة (مثال: TOT / PMP / شهادة خبرة...)" />
          <div class="doc-upload-actions" style="margin-bottom:8px">
            <label class="btn-camera">📷 تصوير شهادة<input type="file" accept="image/*" capture="environment" class="hidden tr-cert-file-inp" /></label>
            <label class="btn-upload-file">📁 رفع شهادة من الجهاز<input type="file" accept="image/*" class="hidden tr-cert-file-inp" /></label>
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

      <button id="btnSubmitVerifyDocs" class="btn-primary full-width">
        ${isRenewal ? "إرسال الأوراق المجددة للاعتماد ✓" : t("submitVerifyBtn")}
      </button>
    </div>
  `;

  body.querySelectorAll(".btn-zoom-img").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));

  document.getElementById("selVerifyCompanyScope")?.addEventListener("change", (e) => {
    s.verifyCompanyScope = e.target.value;
    renderDynamicVerifyAndSubSection(body, ctx);
  });

  document.getElementById("inpVerifyDocExpiry")?.addEventListener("change", (e) => { s.verifyDocExpiry = e.target.value; });
  document.getElementById("inpVerifyTrainerTitle")?.addEventListener("change", (e) => { s.verifyTrainerTitle = e.target.value; });
  document.getElementById("inpVerifyPlacesTaught")?.addEventListener("input", (e) => { s.verifyPlacesTaught = e.target.value; });
  document.getElementById("inpVerifyPlacesTrained")?.addEventListener("input", (e) => { s.verifyPlacesTrained = e.target.value; });
  document.getElementById("inpVerifyTrainerBio")?.addEventListener("input", (e) => { s.verifyTrainerBio = e.target.value; });

  document.getElementById("btnRenewOfficeSub")?.addEventListener("click", async () => {
    const bal = Number(state.userData?.balanceEGP || 0);
    if (bal < subPrice) {
      showToast(t("withdrawInsufficient"));
      s.accountSubTab = "wallet";
      renderAccountExtrasView(ctx);
      return;
    }
    const ok = await core().showConfirm({
      title: `تجديد الاشتراك (${subPrice} ${t("egp")})`,
      bodyHtml: `سيتم خصم <b>${subPrice} ${t("egp")}</b> من محفظتك وتفعيل اشتراكك لمدة <b>30 يوماً</b> وإعادة ظهورك بعلامة التوثيق في أعلى الدليل.`
    });
    if (!ok) return;
    try {
      const base = Math.max(Date.now(), Number(state.userData?.subPaidEndsAtMs || 0), Number(state.userData?.subTrialEndsAtMs || 0));
      const newEnd = base + 30 * 24 * 60 * 60 * 1000;
      const newBal = bal - subPrice;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal, subPaidEndsAtMs: newEnd });
      try {
        await setDoc(doc(db, "agency_pages", state.user.uid), {
          ownerId: state.user.uid, officeType: role, subPaidEndsAtMs: newEnd, updatedAtMs: Date.now()
        }, { merge: true });
      } catch (_) {}
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "subscription_payment", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: subPrice, method: "wallet", reference: `SUB-30D (${role})`, status: "approved", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      state.userData.balanceEGP = newBal;
      state.userData.subPaidEndsAtMs = newEnd;
      sendNotification({
        userId: "ADMIN", type: "subscription_renewed",
        titleAr: `تجديد اشتراك (${subPrice} ج.م)`, titleEn: `Subscription Renewed (${subPrice} EGP)`,
        bodyAr: `${state.userData?.name || state.user.email} (${role}) جدّد اشتراكه الشهري لمدة 30 يوماً.`,
        bodyEn: `${state.userData?.name || state.user.email} renewed subscription.`
      });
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
        const compressed = await compressImageFile(file, 720, 720, 0.7);
        s.verifyDocs[key].img = compressed;
        let detectedNum = "", rawText = "";
        try {
          const Tesseract = await loadTesseract();
          const res = await Tesseract.recognize(compressed, "ara+eng");
          rawText = (res?.data?.text || "").trim().slice(0, 250);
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
      const title = (document.getElementById("inpVerTrCertName")?.value || "").trim() || `شهادة ${(s.verifyTrainerCerts?.length || 0) + 1}`;
      try {
        const compressed = await compressImageFile(file, 680, 680, 0.72);
        if (!Array.isArray(s.verifyTrainerCerts)) s.verifyTrainerCerts = [];
        s.verifyTrainerCerts.push({ title, img: compressed });
        renderDynamicVerifyAndSubSection(body, ctx);
      } catch (err) { showToast(err.message); }
    });
  });

  body.querySelectorAll(".btn-rem-vtr-cert").forEach((b) =>
    b.addEventListener("click", () => {
      s.verifyTrainerCerts.splice(Number(b.dataset.i), 1);
      renderDynamicVerifyAndSubSection(body, ctx);
    })
  );

  document.getElementById("btnSubmitVerifyDocs").addEventListener("click", async () => {
    const activeKeys = docsConfig.map((d) => d.key);
    const submittedDocs = {};
    let hasAnyImage = false;
    activeKeys.forEach((k) => {
      submittedDocs[k] = s.verifyDocs[k];
      if (s.verifyDocs[k]?.img) hasAnyImage = true;
    });

    if (!hasAnyImage) return showToast("يرجى تصوير أو رفع صورة المستند المطلوب أولاً.");
    const docExpiry = document.getElementById("inpVerifyDocExpiry")?.value || "";
    if (role !== "trainer" && !docExpiry) {
      return showToast("يرجى إدخال تاريخ انتهاء التصريح أو السجل التجاري.");
    }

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

      await addDoc(collection(db, "agency_requests"), payload);

      sendNotification({
        userId: "ADMIN", type: "office_verify_request",
        titleAr: hasManualEdits
          ? `⚠️ طلب ${isRenewal ? "تجديد" : "توثيق"} (تم تعديل أرقام OCR يدوياً)`
          : `طلب ${isRenewal ? "تجديد مستندات" : "توثيق حساب"} جديد (${reqRole})`,
        titleEn: `New ${isRenewal ? "Renewal" : "Verification"} Request (${reqRole})`,
        bodyAr: `${officeName} أرسل الأوراق المطلوبة للمراجعة والاعتماد.`,
        bodyEn: `${officeName} submitted documents for verification.`
      });
      showToast(t("verifyReqSent"));
      await loadAllData();
      core().openTab("requests");
    } catch (err) { showToast(err.message); btn.disabled = false; }
  });
}

// ===== 4. الإعدادات وبورتفوليو الجهة أو المدرب =====
function renderAccountSettingsSection(body, ctx) {
  const {
    core, s, compressImageFile, isPageOwnerAccount, getCoursesCtx,
    loadAllData, renderHomeTab, renderAgenciesTab, renderJobsTab
  } = ctx;
  const { state, t, escapeHtml, getLocalizedText, showToast } = core();
  const u = state.userData;
  const curRole = u.role || "seeker";
  const isAr = state.lang === "ar";
  const myPage = s.agencyPages.find((p) => p.id === state.user.uid) || {};
  const isTrainer = curRole === "trainer";
  const isTrainingProvider = curRole === "trainer" || curRole === "center";

  s.tempEntityLogoBase64 = myPage.logoBase64 || "";
  s.draftEntityServices = Array.isArray(myPage.services)
    ? myPage.services.map((sv) => ({
        title: typeof sv.title === "string" ? sv.title : getLocalizedText(sv.title),
        price: typeof sv.price === "string" ? sv.price : getLocalizedText(sv.price),
        desc: typeof sv.desc === "string" ? sv.desc : getLocalizedText(sv.desc)
      }))
    : [];
  s.draftTrainerPageCerts = Array.isArray(myPage.trainerCerts) ? [...myPage.trainerCerts] : [];

  const serviceHints = {
    tourism: {
      secTitle: "✈️ خدمات التأشيرات والرحلات (بورتفوليو الشركة)",
      namePh: "مثال: تأشيرة سياحة الإمارات / حجز طيران وفنادق / عمرة",
      pricePh: "السعر أو المدة (اختياري) — مثال: 5 أيام عمل",
      descPh: "تفاصيل الأوراق المطلوبة وما تشمله الخدمة..."
    },
    service: {
      secTitle: "📄 خدمات السفر والترجمة (بورتفوليو المكتب)",
      namePh: "مثال: ترجمة معتمدة / تصديق خارجية / تجهيز ملف سفارة",
      pricePh: "السعر الاسترشادي (اختياري) — مثال: 250 ج.م",
      descPh: "تفاصيل الخدمة ومدة التسليم..."
    },
    center: {
      secTitle: "🎓 مجالات التدريب وبرامج التأهيل (بورتفوليو المركز)",
      namePh: "مثال: دبلومة اللغة الإنجليزية / تأهيل مهني وفني / برمجة",
      pricePh: "المدة أو المستوى (اختياري) — مثال: 6 أسابيع",
      descPh: "نبذة عما يتعلمه المتدرب في هذا المجال..."
    },
    trainer: {
      secTitle: "🎯 تخصصات التدريب التي يقدمها المدرب",
      namePh: "مثال: إعداد مهندسي الموقع / المحاسبة / التسويق الرقمي",
      pricePh: "سنوات الخبرة أو المستوى (اختياري)",
      descPh: "وصف موجز للبرنامج التدريبي..."
    },
    default: {
      secTitle: "💼 الخدمات ومجالات العمل (بورتفوليو الجهة)",
      namePh: "اسم الخدمة أو مجال التخصص",
      pricePh: "السعر أو المدة (اختياري)",
      descPh: "تفاصيل مختصرة عن الخدمة..."
    }
  };
  const svHint = serviceHints[curRole] || serviceHints.default;

  const drawEntityServices = () => {
    const box = document.getElementById("entityServicesDraftBox");
    if (!box) return;
    if (!s.draftEntityServices.length) {
      box.innerHTML = `<p class="muted-xs">${isAr ? "لم تتم إضافة خدمات أو تخصصات بعد." : "No services added yet."}</p>`;
      return;
    }
    box.innerHTML = s.draftEntityServices.map((sv, i) => `
      <div class="repeater-item">
        <div>
          <div style="font-size:13px;font-weight:800;color:var(--navy)">${escapeHtml(sv.title)}${sv.price ? ` <span class="entity-service-price">${escapeHtml(sv.price)}</span>` : ""}</div>
          ${sv.desc ? `<div class="muted-xs" style="margin-top:2px">${escapeHtml(sv.desc)}</div>` : ""}
        </div>
        <button type="button" class="btn-danger-outline btn-rem-esv" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-esv").forEach((b) =>
      b.addEventListener("click", () => {
        s.draftEntityServices.splice(Number(b.dataset.i), 1);
        drawEntityServices();
      })
    );
  };

  const drawTrainerCertsDraft = () => {
    const box = document.getElementById("trainerPageCertsDraftBox");
    if (!box) return;
    box.innerHTML = s.draftTrainerPageCerts.map((tc, i) => `
      <div class="cert-thumb-item">
        ${tc.img ? `<img src="${tc.img}" alt="Cert" />` : ""}
        <div class="cert-thumb-title">${escapeHtml(tc.title)}</div>
        <button type="button" class="btn-danger-outline btn-sm btn-rem-tpc" style="margin-top:4px" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-tpc").forEach((b) =>
      b.addEventListener("click", () => {
        s.draftTrainerPageCerts.splice(Number(b.dataset.i), 1);
        drawTrainerCertsDraft();
      })
    );
  };

  body.innerHTML = `
    ${isTrainingProvider ? `
      <div class="section-card" style="margin-top:0;border-inline-start:4px solid #c89d3c">
        <div class="section-title">🎨 ملفات الهوية البصرية للمدربين والمراكز</div>
        <p class="muted-sm" style="margin-bottom:10px">
          التزام إجباري: رفع البريزنتيشن قبل المحاضرة بـ <b>3–7 أيام (وبحد أقصى 48 ساعة)</b> مع وضع <b>لوجو آفاق</b> في الأونلاين و<b>بنر آفاق</b> في قاعة الأوفلاين.
        </p>
        <button type="button" id="btnTrainerDownloadKitSettings" class="btn-gold full-width">📥 تحميل لوجو آفاق الرسمي وبنر القاعات</button>
      </div>
    ` : ""}

    <div class="section-card" style="${isTrainingProvider ? "" : "margin-top:0"}">
      <div class="section-title">⚙️ ${t("changeRoleTitle")}</div>
      <p class="muted-sm">حساب «باحث عن عمل» لا يتطلب توثيق أوراق، أما باقي الحسابات فتتطلب التوثيق لتفعيلها.</p>
      <div class="form-group" style="margin-top:8px">
        <select id="selectNewRole" class="select-input">
          <option value="seeker" ${curRole === "seeker" ? "selected" : ""}>${t("roleSeeker")} (بدون توثيق)</option>
          <option value="company" ${curRole === "company" ? "selected" : ""}>شركة (داخل أو خارج مصر — مجاني)</option>
          <option value="agency" ${curRole === "agency" ? "selected" : ""}>${t("roleAgency")}</option>
          <option value="tourism" ${curRole === "tourism" ? "selected" : ""}>${t("roleTourism")}</option>
          <option value="service" ${curRole === "service" ? "selected" : ""}>${t("roleService")}</option>
          <option value="trainer" ${curRole === "trainer" ? "selected" : ""}>مدرب معتمد</option>
          <option value="center" ${curRole === "center" ? "selected" : ""}>مركز تدريب وتأهيل / أكاديمية</option>
        </select>
      </div>
      <button id="btnUpdateRole" class="btn-primary full-width">${t("changeRoleBtn")}</button>
    </div>

    ${isPageOwnerAccount() ? `
      <div class="section-card">
        <div class="section-title">${isTrainer ? "👨‍🏫 ملف وبورتفوليو المدرب" : "🏢 بورتفوليو وصفحة الجهة الاحترافية"}</div>
        <form id="officePageForm" style="margin-top:10px">
          <div class="form-group">
            <label class="form-label">${isTrainer ? "الصورة الشخصية للمدرب" : "شعار الجهة / اللوجو (Logo)"}</label>
            <div class="photo-upload-row">
              <img id="entityLogoPreview" class="avatar-preview" src="${s.tempEntityLogoBase64 || "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"}" alt="Logo" />
              <input type="file" id="inpEntityLogo" accept="image/*" style="font-size:12px;max-width:100%" />
            </div>
          </div>

          ${isTrainer ? `
            <div class="form-group">
              <label class="form-label">اللقب</label>
              <select id="inpOfTrainerTitle" class="select-input">
                ${TRAINER_TITLE_OPTIONS.map((o) => `<option value="${o}" ${(myPage.trainerTitle || "المدرب") === o ? "selected" : ""}>${o}</option>`).join("")}
              </select>
            </div>
          ` : ""}

          <div class="form-group"><label class="form-label">${isTrainer ? "اسم المدرب" : t("reqCompanyName")}</label><input type="text" id="inpOfName" class="input" required value="${escapeHtml(getLocalizedText(myPage.name) || getLocalizedText(u.companyName) || u.name || "")}" /></div>

          <div class="form-row">
            <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="inpOfCity" class="input" required placeholder="مثال: القاهرة / الرياض" value="${escapeHtml(getLocalizedText(myPage.city) || "")}" /></div>
            <div class="form-group"><label class="form-label">${t("phoneLabel")}</label><input type="tel" id="inpOfPhone" class="input" placeholder="01xxxxxxxxx" value="${escapeHtml(myPage.phone || u.portfolio?.phone || "")}" /></div>
          </div>

          ${!isTrainer ? `
            <div class="form-group"><label class="form-label">العنوان التفصيلي</label><input type="text" id="inpOfAddress" class="input" placeholder="الشارع، رقم العمارة، الدور..." value="${escapeHtml(getLocalizedText(myPage.address) || "")}" /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">مواعيد العمل</label><input type="text" id="inpOfHours" class="input" placeholder="السبت - الخميس: 9 ص - 6 م" value="${escapeHtml(getLocalizedText(myPage.workingHours) || "")}" /></div>
              <div class="form-group"><label class="form-label">${t("licenseNo")}</label><input type="text" id="inpOfLicense" class="input" value="${escapeHtml(myPage.license || "")}" /></div>
            </div>
          ` : `
            <div class="form-group"><label class="form-label">🏫 الأماكن التي درّبت فيها سابقاً</label><textarea id="inpOfPlacesTaught" class="textarea">${escapeHtml(getLocalizedText(myPage.placesTaught) || "")}</textarea></div>
            <div class="form-group"><label class="form-label">📚 أين تدرّبت وتأهّلت؟</label><textarea id="inpOfPlacesTrained" class="textarea">${escapeHtml(getLocalizedText(myPage.placesTrained) || "")}</textarea></div>
          `}

          <div class="form-group"><label class="form-label">رابط صفحة فيسبوك أو الموقع الإلكتروني (اختياري)</label><input type="url" id="inpOfWebsite" class="input" placeholder="https://facebook.com/..." value="${escapeHtml(myPage.website || "")}" /></div>

          <div class="form-group"><label class="form-label">${isTrainer ? "نبذة وخبرات المدرب" : "نبذة التعريف (شغالين في إيه وبتقدموا إيه؟)"}</label><textarea id="inpOfAbout" class="textarea">${escapeHtml(getLocalizedText(myPage.about) || "")}</textarea></div>

          <div class="doc-capture-box">
            <div class="form-label">${svHint.secTitle}</div>
            <input type="text" id="inpEsvTitle" class="input" style="margin-bottom:6px" placeholder="${svHint.namePh}" />
            <input type="text" id="inpEsvPrice" class="input" style="margin-bottom:6px" placeholder="${svHint.pricePh}" />
            <textarea id="inpEsvDesc" class="textarea" style="min-height:60px;margin-bottom:6px" placeholder="${svHint.descPh}"></textarea>
            <button type="button" id="btnAddEntityService" class="btn-outline btn-sm">+ إضافة للقائمة</button>
            <div id="entityServicesDraftBox" style="margin-top:8px"></div>
          </div>

          ${isTrainer ? `
            <div class="doc-capture-box">
              <div class="form-label">🏅 شهادات واعتمادات المدرب الظاهرة في البورتفوليو</div>
              <input type="text" id="inpTrPageCertName" class="input" style="margin-bottom:6px" placeholder="اسم الشهادة..." />
              <input type="file" id="inpTrPageCertFile" accept="image/*" style="font-size:12px;max-width:100%" />
              <div id="trainerPageCertsDraftBox" class="cert-thumbs-row"></div>
            </div>
          ` : ""}

          <div class="actions-row">
            <button type="submit" id="btnSaveOfficePage" class="btn-primary full-width">${t("saveBtn")}</button>
            ${myPage.id ? `<button type="button" id="btnPreviewMyEntityPage" class="btn-gold full-width">👁️ معاينة البورتفوليو الآن</button>` : ""}
          </div>
        </form>
      </div>
    ` : ""}
  `;

  document.getElementById("btnTrainerDownloadKitSettings")?.addEventListener("click", () => {
    openBrandAssetsDownloadModal(getCoursesCtx ? getCoursesCtx() : ctx);
  });

  if (isPageOwnerAccount()) {
    drawEntityServices();
    if (isTrainer) drawTrainerCertsDraft();
  }

  document.getElementById("inpEntityLogo")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempEntityLogoBase64 = await compressImageFile(file, 240, 240, 0.78);
    document.getElementById("entityLogoPreview").src = s.tempEntityLogoBase64;
  });

  document.getElementById("inpTrPageCertFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const title = (document.getElementById("inpTrPageCertName")?.value || "").trim() || `شهادة ${s.draftTrainerPageCerts.length + 1}`;
    const img = await compressImageFile(file, 640, 640, 0.72);
    s.draftTrainerPageCerts.push({ title, img });
    document.getElementById("inpTrPageCertName").value = "";
    drawTrainerCertsDraft();
  });

  document.getElementById("btnAddEntityService")?.addEventListener("click", () => {
    const title = document.getElementById("inpEsvTitle").value.trim();
    if (!title) return;
    s.draftEntityServices.push({
      title,
      price: document.getElementById("inpEsvPrice").value.trim(),
      desc: document.getElementById("inpEsvDesc").value.trim()
    });
    document.getElementById("inpEsvTitle").value = "";
    document.getElementById("inpEsvPrice").value = "";
    document.getElementById("inpEsvDesc").value = "";
    drawEntityServices();
  });

  document.getElementById("btnPreviewMyEntityPage")?.addEventListener("click", () => {
    s.activeDirectoryType = curRole === "center" ? "centers" : curRole === "trainer" ? "trainers" : curRole;
    s.selectedOfficeId = state.user.uid;
    core().openTab("agencies");
    renderAgenciesTab();
  });

  document.getElementById("btnUpdateRole").addEventListener("click", async () => {
    const newRole = document.getElementById("selectNewRole").value;
    try {
      await updateDoc(doc(db, "users", state.user.uid), { role: newRole });
      state.userData.role = newRole;
      showToast(t("roleUpdatedMsg"));
      if (newRole !== "seeker" && !state.userData.verified && !ctx.isSuperAdmin()) {
        s.accountSubTab = "verify";
      } else if (newRole === "seeker" && s.accountSubTab === "verify") {
        s.accountSubTab = "portfolio";
      }
      core().refreshAccountUI();
      renderHomeTab();
      renderAgenciesTab();
      renderJobsTab();
      renderAccountExtrasView(ctx);
    } catch (err) { showToast(err.message); }
  });

  document.getElementById("officePageForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSaveOfficePage");
    btn.disabled = true;
    btn.textContent = t("translatingSaving");
    try {
      const [nameBi, cityBi, addressBi, hoursBi, aboutBi, taughtBi, trainedBi] = await Promise.all([
        core().createBilingualText(document.getElementById("inpOfName").value),
        core().createBilingualText(document.getElementById("inpOfCity").value),
        core().createBilingualText(document.getElementById("inpOfAddress")?.value || ""),
        core().createBilingualText(document.getElementById("inpOfHours")?.value || ""),
        core().createBilingualText(document.getElementById("inpOfAbout").value),
        core().createBilingualText(document.getElementById("inpOfPlacesTaught")?.value || ""),
        core().createBilingualText(document.getElementById("inpOfPlacesTrained")?.value || "")
      ]);
      const keepVerified = Boolean(myPage.verified ?? state.userData.verified);
      const pageData = {
        ownerId: state.user.uid, officeType: state.userData.role,
        verified: keepVerified, activated: keepVerified,
        subTrialEndsAtMs: Number(state.userData?.subTrialEndsAtMs || myPage.subTrialEndsAtMs || 0),
        subPaidEndsAtMs: Number(state.userData?.subPaidEndsAtMs || myPage.subPaidEndsAtMs || 0),
        logoBase64: s.tempEntityLogoBase64 || "",
        name: nameBi, city: cityBi, address: addressBi, workingHours: hoursBi,
        phone: document.getElementById("inpOfPhone").value.trim(),
        website: document.getElementById("inpOfWebsite").value.trim(),
        license: document.getElementById("inpOfLicense")?.value.trim() || "",
        about: aboutBi, services: s.draftEntityServices, updatedAtMs: Date.now()
      };
      if (isTrainer) {
        pageData.trainerTitle = document.getElementById("inpOfTrainerTitle")?.value || "المدرب";
        pageData.placesTaught = taughtBi;
        pageData.placesTrained = trainedBi;
        pageData.trainerCerts = s.draftTrainerPageCerts;
      }
      await setDoc(doc(db, "agency_pages", state.user.uid), pageData, { merge: true });
      await updateDoc(doc(db, "users", state.user.uid), { companyName: nameBi });
      state.userData.companyName = nameBi;
      showToast(t("savedSuccess"));
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; btn.textContent = t("saveBtn"); }
  });
}

// ===== 5. لوحة الإدارة الشاملة =====
function renderAdminPanelSection(body, ctx) {
  const {
    core, s, getReqStatusBadge, openImageLightbox, formatCourseProviderLine,
    formatCourseModeLine, openAdminEditCourseModal, formatWhatsAppUrl, startDirectChat,
    loadAllData, renderHomeTab, getTrialDays, getCourseCommissionPct,
    refundTrainerDepositIfPaid, getEffectiveCourses, getCoursesCtx,
    openTrainerAttendanceDashboard, handleAdminApproveCourseCancel, handleAdminApproveCoursePostpone
  } = ctx;
  const { t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const pendingReportsCount = (s.adminReports || []).filter((r) => r.status === "pending").length;
  const pendingCourseChanges = (s.adminCourseChangeReqs || []).filter((r) => r.status === "pending");
  const totalCoursesAlerts = s.adminPendingCourses.length + pendingCourseChanges.length;
  const pendingWalletCount = s.adminWalletReqs.filter(
    (x) => (x.status === "pending" && x.requestType !== "course_booking") || (x.requestType === "cert_hardcopy" && x.shippingStatus === "paid_preparing")
  ).length;
  const allUsersCount = (s.adminUsers || []).length;

  body.innerHTML = `
    <div class="sub-tabs" style="margin-top:0">
      <button class="sub-tab-btn ${s.adminSubTab === "verify" ? "active" : ""}" data-admtab="verify">${t("adminTabVerify")} (${s.adminVerifyReqs.filter((x) => x.status === "pending").length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "users" ? "active" : ""}" data-admtab="users">👥 الأعضاء (${allUsersCount})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "reports" ? "active" : ""}" data-admtab="reports">🚩 البلاغات (${pendingReportsCount})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "wallet" ? "active" : ""}" data-admtab="wallet">${t("adminTabWallet")} (${pendingWalletCount})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "courses" ? "active" : ""}" data-admtab="courses">🎓 الكورسات (${totalCoursesAlerts})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "manpower" ? "active" : ""}" data-admtab="manpower">${t("adminTabManpower")} (${s.adminManpowerReqs.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "certs" ? "active" : ""}" data-admtab="certs">${t("adminTabCerts")}</button>
      <button class="sub-tab-btn ${s.adminSubTab === "notifs" ? "active" : ""}" data-admtab="notifs">⚙️ الإعدادات والأسعار</button>
    </div>
    <div id="adminSubContent"></div>
  `;

  body.querySelectorAll("[data-admtab]").forEach((btn) =>
    btn.addEventListener("click", () => {
      s.adminSubTab = btn.dataset.admtab;
      renderAdminPanelSection(body, ctx);
    })
  );

  const sub = document.getElementById("adminSubContent");

  // 0. تبويب إدارة الحسابات والأعضاء (توثيق يدوي / حظر / تعديل رصيد / بحث)
  if (s.adminSubTab === "users") {
    const users = s.adminUsers || [];
    sub.innerHTML = `
      <div class="section-card" style="margin-top:0">
        <div class="section-title">👥 إدارة الحسابات والأعضاء (${users.length})</div>
        <div class="form-row" style="margin-top:8px">
          <input type="text" id="admUsersSearch" class="input" style="margin-bottom:6px" placeholder="ابحث بالاسم أو الإيميل..." />
          <select id="admUsersFilter" class="select-input" style="margin-bottom:6px">
            <option value="all">كل الحسابات (${users.length})</option>
            <option value="unverified_biz">بانتظار التوثيق (شركات/مكاتب/مدربين)</option>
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

      if (!filtered.length) {
        box.innerHTML = `<p class="muted-sm" style="text-align:center;padding:12px 0">لا توجد حسابات مطابقة للبحث.</p>`;
        return;
      }

      box.innerHTML = filtered.map((u) => {
        const isSusp = u.status === "suspended";
        const isVer = Boolean(u.verified);
        const roleLabel = ROLE_LABELS_AR[u.role] || u.role || "باحث عن عمل";
        const warns = Number(u.warningsCount || 0);
        return `
          <div class="admin-audit-card" style="${isSusp ? "border-color:#dc2626;background:#fff8f8" : ""}">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">
                  ${escapeHtml(u.name || u.email)} ${isVer ? `<span class="blue-check">✓</span>` : ""}
                </div>
                <div class="muted-xs">${escapeHtml(u.email || "")} • <b>${escapeHtml(roleLabel)}</b></div>
                <div class="muted-xs" style="margin-top:3px">
                  💳 متاح: <b>${Number(u.balanceEGP || 0)} ج.م</b>
                  ${Number(u.pendingBalanceEGP || 0) > 0 ? ` • ⏳ معلّق: <b style="color:#b45309">${Number(u.pendingBalanceEGP || 0)} ج.م</b>` : ""}
                  ${warns > 0 ? ` • ⚠️ إنذارات: <b style="color:#dc2626">${warns}/3</b>` : ""}
                </div>
              </div>
              <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
                ${isSusp ? `<span class="status-badge status-rejected">⛔ محظور</span>` : (isVer ? `<span class="status-badge status-approved">موثّق ✓</span>` : (u.role && u.role !== "seeker" ? `<span class="status-badge status-pending">غير موثّق</span>` : `<span class="status-badge status-new">فرد</span>`))}
              </div>
            </div>
            <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
              ${u.role !== "seeker" ? `
                <button class="${isVer ? "btn-outline" : "btn-success"} btn-sm btn-adm-usr-ver" data-uid="${u.id}" data-ver="${isVer ? "1" : "0"}">
                  ${isVer ? "سحب التوثيق" : "✓ توثيق الحساب يدوياً"}
                </button>
              ` : ""}
              <button class="btn-gold btn-sm btn-adm-usr-bal" data-uid="${u.id}">💰 تعديل الرصيد</button>
              <button class="${isSusp ? "btn-success" : "btn-danger-outline"} btn-sm btn-adm-usr-susp" data-uid="${u.id}" data-susp="${isSusp ? "1" : "0"}">
                ${isSusp ? "🔓 فك الحظر" : "⛔ حظر الحساب"}
              </button>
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
          const ok = await core().showConfirm({
            title: nextVer ? "توثيق الحساب يدوياً" : "سحب التوثيق",
            bodyHtml: `${nextVer ? "تفعيل علامة التوثيق وصلاحيات" : "إزالة توثيق"} حساب (<b>${escapeHtml(u.name || u.email)}</b>)؟`
          });
          if (!ok) return;
          try {
            const tDays = getTrialDays();
            const trialEnd = nextVer && !u.subTrialEndsAtMs && tDays > 0 ? Date.now() + tDays * 24 * 60 * 60 * 1000 : Number(u.subTrialEndsAtMs || 0);
            await setDoc(doc(db, "users", u.id), { verified: nextVer, status: nextVer ? "active" : (u.status || "active"), subTrialEndsAtMs: trialEnd }, { merge: true });
            try {
              const nameBi = u.companyName || { ar: u.name || u.email, en: u.name || u.email };
              await setDoc(doc(db, "agency_pages", u.id), {
                ownerId: u.id, officeType: u.role || "agency", name: nameBi,
                verified: nextVer, activated: nextVer, subTrialEndsAtMs: trialEnd, updatedAtMs: Date.now()
              }, { merge: true });
            } catch (_) {}
            sendNotification({
              userId: u.id, type: nextVer ? "office_verified" : "office_rejected",
              titleAr: nextVer ? "تم توثيق وتفعيل حسابك على آفاق ✓" : "تم سحب توثيق حسابك مؤقتاً",
              titleEn: nextVer ? "Your Account is Verified ✓" : "Verification Removed",
              bodyAr: nextVer ? "تم اعتماد حسابك ويمكنك الآن استخدام جميع مميزات منصة آفاق." : "يرجى التواصل مع إدارة آفاق لإعادة التوثيق."
            });
            showToast(nextVer ? "تم توثيق الحساب بنجاح ✓" : "تم سحب التوثيق.");
            await loadAllData();
          } catch (err) { showToast(err.message); }
        })
      );

      box.querySelectorAll(".btn-adm-usr-susp").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const u = users.find((x) => x.id === btn.dataset.uid);
          if (!u) return;
          const nextSusp = btn.dataset.susp !== "1";
          const ok = await core().showConfirm({
            title: nextSusp ? "⛔ حظر الحساب" : "🔓 فك حظر الحساب",
            bodyHtml: `هل تريد ${nextSusp ? "حظر وتجميد" : "إعادة تفعيل"} حساب (<b>${escapeHtml(u.name || u.email)}</b>)؟`
          });
          if (!ok) return;
          try {
            await setDoc(doc(db, "users", u.id), { status: nextSusp ? "suspended" : "active", ...(nextSusp ? { verified: false } : {}) }, { merge: true });
            if (nextSusp) {
              try { await updateDoc(doc(db, "agency_pages", u.id), { verified: false, activated: false }); } catch (_) {}
            }
            sendNotification({
              userId: u.id, type: nextSusp ? "office_rejected" : "office_verified",
              titleAr: nextSusp ? "⛔ تم تجميد/حظر حسابك من الإدارة" : "🔓 تم فك الحظر وإعادة تفعيل حسابك",
              titleEn: nextSusp ? "Account Suspended" : "Account Reactivated",
              bodyAr: nextSusp ? "تم إيقاف الحساب لمخالفة معايير آفاق؛ يمكنك مراسلة الإدارة." : "تمت إعادة تفعيل حسابك بنجاح."
            });
            showToast(nextSusp ? "تم حظر الحساب ⛔" : "تم فك الحظر بنجاح ✓");
            await loadAllData();
          } catch (err) { showToast(err.message); }
        })
      );

      box.querySelectorAll(".btn-adm-usr-bal").forEach((btn) =>
        btn.addEventListener("click", async () => {
          const u = users.find((x) => x.id === btn.dataset.uid);
          if (!u) return;
          const deltaRaw = prompt(`الرصيد الحالي لـ (${u.name || u.email}) هو ${Number(u.balanceEGP || 0)} ج.م.\nأدخل المبلغ للإضافة (مثال: 200) أو للخصم بالسالب (مثال: -100):`);
          if (deltaRaw === null) return;
          const delta = Math.round(Number(deltaRaw));
          if (!delta || Number.isNaN(delta)) return showToast("أدخل رقماً صحيحاً.");
          const reason = (prompt("سبب تعديل الرصيد (يظهر في السجل والإشعار):", "تسوية إدارية") || "تسوية إدارية").trim();
          const newBal = Math.max(0, Number(u.balanceEGP || 0) + delta);
          try {
            await updateDoc(doc(db, "users", u.id), { balanceEGP: newBal });
            await addDoc(collection(db, "wallet_requests"), {
              requestType: delta > 0 ? "topup" : "withdrawal",
              userId: u.id, userEmail: u.email || "", userName: u.name || "",
              amountEGP: Math.abs(delta), method: "admin_manual",
              reference: `تعديل إداري: ${reason}`, status: "approved",
              createdAt: serverTimestamp(), createdAtMs: Date.now()
            });
            sendNotification({
              userId: u.id, type: "topup_approved",
              titleAr: delta > 0 ? `✅ تمت إضافة ${delta} ج.م لمحفظتك` : `تحديث على رصيد محفظتك (${delta} ج.م)`,
              titleEn: `Wallet Balance Updated (${delta} EGP)`,
              bodyAr: `${reason} — رصيدك الحالي الآن: ${newBal} ج.م.`,
              bodyEn: `${reason} — New balance: ${newBal} EGP.`,
              route: { tab: "account", subTab: "wallet" }
            });
            showToast(`تم تحديث الرصيد إلى ${newBal} ج.م بنجاح ✓`);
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

  // 1. طلبات التوثيق وتجديد الأوراق
  if (s.adminSubTab === "verify") {
    if (!s.adminVerifyReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminVerifyReqs.map((r) => {
      const entries = Object.entries(r.docs || {}).filter(([, d]) => d?.img || d?.val);
      const tCerts = Array.isArray(r.trainerCerts) ? r.trainerCerts : [];
      return `
        <div class="admin-audit-card">
          <div class="applicant-head">
            <div>
              <div style="font-weight:800;color:var(--navy)">
                ${r.isRenewal ? "🔄 تجديد: " : ""}${escapeHtml(r.officeName)} (${escapeHtml(r.requestedRole || "agency")}${r.companyScope ? ` - ${r.companyScope === "outside_egypt" ? "خارج مصر" : "داخل مصر"}` : ""})
              </div>
              <div class="muted-xs">${escapeHtml(r.userEmail)} ${(r.docExpiryDate || r.crExpiry) ? `• ينتهي: ${escapeHtml(r.docExpiryDate || r.crExpiry)}` : ""}</div>
            </div>
            ${getReqStatusBadge(r.status)}
          </div>
          <div class="${r.hasManualEdits ? "admin-audit-warn" : "admin-audit-ok"}">${r.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div>
          ${r.requestedRole === "trainer" ? `
            <div class="note-box" style="margin-bottom:8px">
              <strong>اللقب:</strong> ${escapeHtml(r.trainerTitle || "المدرب")}<br/>
              <strong>درّب سابقاً في:</strong> ${escapeHtml(r.placesTaught || "-")}<br/>
              <strong>تدرّب وتأهّل في:</strong> ${escapeHtml(r.placesTrained || "-")}<br/>
              <strong>الوصف:</strong> ${escapeHtml(r.trainerBio || "-")}
            </div>
          ` : ""}
          <div class="audit-thumbs-grid">
            ${entries.map(([k, d]) => `<div class="audit-thumb">${d.img ? `<img src="${d.img}" class="btn-zoom-audit" alt="${k}" />` : ""}<span>${k.toUpperCase()}: ${escapeHtml(d.val || "-")}</span>${d.edited ? `<span style="color:#DC2626">OCR: ${escapeHtml(d.ocrNum)} ⚠️</span>` : ""}</div>`).join("")}
            ${tCerts.map((tc) => `<div class="audit-thumb">${tc.img ? `<img src="${tc.img}" class="btn-zoom-audit" alt="Cert" />` : ""}<span>🏅 ${escapeHtml(tc.title)}</span></div>`).join("")}
          </div>
          ${r.status === "pending" ? `
            ${r.requestedRole !== "trainer" ? `
              <div class="form-group" style="margin-top:8px">
                <label class="form-label">تأكيد/تعديل تاريخ انتهاء المستندات عند الاعتماد:</label>
                <input type="date" class="input adm-exp-date-inp" style="margin-bottom:0" data-id="${r.id}" value="${escapeHtml(r.docExpiryDate || r.crExpiry || "")}" />
              </div>
            ` : ""}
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
          const trialEnd = req.isRenewal
            ? existingTrial
            : (existingTrial > 0 ? existingTrial : (tDays > 0 ? Date.now() + tDays * 24 * 60 * 60 * 1000 : 0));

          await updateDoc(doc(db, "agency_requests", req.id), { status: "approved", approvedExpiryDate: finalExp });
          await setDoc(doc(db, "users", req.userId), {
            role: officeRole, verified: true, status: "active", companyName: nameBi, officeCity: cityBi,
            docExpiryDate: finalExp, commercialRegisterExpiry: finalExp, subTrialEndsAtMs: trialEnd
          }, { merge: true });

          const pagePayload = {
            ownerId: req.userId, officeType: officeRole, verified: true, activated: true,
            subTrialEndsAtMs: trialEnd, subPaidEndsAtMs: Number(uOld.subPaidEndsAtMs || 0),
            name: nameBi, city: cityBi, license: req.docs?.license?.val || req.docs?.cr?.val || "", updatedAtMs: Date.now()
          };
          if (officeRole === "trainer") {
            const [bioBi, taughtBi, trainedBi] = await Promise.all([
              core().createBilingualText(req.trainerBio || "مدرب معتمد على منصة آفاق."),
              core().createBilingualText(req.placesTaught || ""),
              core().createBilingualText(req.placesTrained || "")
            ]);
            pagePayload.trainerTitle = req.trainerTitle || "المدرب";
            pagePayload.about = bioBi;
            pagePayload.placesTaught = taughtBi;
            pagePayload.placesTrained = trainedBi;
            pagePayload.trainerCerts = req.trainerCerts || [];
          } else if (!req.isRenewal) {
            pagePayload.about = { ar: "جهة معتمدة وموثّقة على منصة آفاق.", en: "Verified and approved entity on Afaq platform." };
          }
          await setDoc(doc(db, "agency_pages", req.userId), pagePayload, { merge: true });

          sendNotification({
            userId: req.userId, type: "office_verified",
            titleAr: req.isRenewal ? "تم اعتماد تجديد مستنداتك بنجاح ✓" : "تم توثيق واعتماد حسابك على آفاق ✓",
            titleEn: req.isRenewal ? "Document Renewal Approved ✓" : "Your Account is Verified ✓",
            bodyAr: req.isRenewal
              ? `تم اعتماد المدة الجديدة لمستنداتك حتى ${finalExp || "-"} واستمرار تفعيل حسابك.`
              : "مبروك! حصلت على علامة التوثيق الزرقاء (✓) وتفعّلت كل صلاحيات حسابك الآن.",
            bodyEn: "Your verification/renewal has been approved.",
            route: { tab: "account", subTab: "settings" }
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
        if (req) sendNotification({ userId: req.userId, type: "office_rejected", titleAr: "تحديث بخصوص طلب التوثيق", titleEn: "Verification Update", bodyAr: "لم يتم قبول الطلب الحالي؛ يرجى مراجعة وضوح الصور والأوراق المطلوبة وإعادة الإرسال.", bodyEn: "Verification request declined." });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  // 2. تبويب البلاغات (🚩 Reports + تجميد رصيد الكورس + نظام الإنذارات 1 - 2 - 3)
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
              <div class="muted-xs">
                الفئة: <b>${escapeHtml(r.targetType || "")}</b> • المُبلّغ: ${escapeHtml(r.reporterName || r.reporterEmail || "")}
              </div>
              ${isCourseRep ? `
                <div class="deck-status-pill ${isFrozen ? "danger" : "warn"}" style="margin-top:5px">
                  ${isFrozen ? "🔒 الرصيد المعلّق للكورس مجمّد حالياً لحين الفصل" : "⏳ بلاغ كورس — يمكنك تجميد الرصيد المعلّق للكورس لحين المراجعة"}
                </div>
              ` : ""}
            </div>
            ${getReqStatusBadge(r.status === "resolved" ? "approved" : "pending")}
          </div>
          <div class="note-box">${escapeHtml(r.details || "-")}</div>
          ${r.status === "pending" ? `
            <div class="actions-row" style="flex-wrap:wrap">
              ${isCourseRep && r.targetId
                ? `<button class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm btn-rep-toggle-freeze" data-cid="${r.targetId}" data-frozen="${isFrozen ? "1" : "0"}">${isFrozen ? "🔓 فك تجميد الرصيد" : "🔒 تجميد رصيد الكورس"}</button>` : ""}
              ${r.targetOwnerId && r.targetOwnerId !== "ADMIN"
                ? `<button class="btn-gold btn-sm btn-rep-strike" data-rid="${r.id}">⚠️ توجيه إنذار رسمي (1–2–3)</button>` : ""}
              ${["jobs", "agency_posts", "home_posts"].includes(r.targetCollection)
                ? `<button class="btn-danger-outline btn-sm btn-rep-del-post" data-rid="${r.id}">🗑️ حذف المنشور المخالف</button>` : ""}
              ${r.targetOwnerId && r.targetOwnerId !== "ADMIN"
                ? `<button class="btn-danger-outline btn-sm btn-rep-suspend" data-rid="${r.id}">⛔ حظر/تجميد فوري</button>` : ""}
              <button class="btn-success btn-sm btn-rep-resolve" data-rid="${r.id}">✓ تمت المراجعة</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    sub.querySelectorAll(".btn-rep-toggle-freeze").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const nextFreeze = btn.dataset.frozen !== "1";
        await toggleCourseFundsFreeze(btn.dataset.cid, nextFreeze, "تجميد بسبب بلاغ مفتوح", getCoursesCtx());
        await loadAllData();
      })
    );

    sub.querySelectorAll(".btn-rep-strike").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        if (!r || !r.targetOwnerId) return;
        const ok = await core().showConfirm({
          title: "⚠️ توجيه إنذار رسمي (نظام 1 – 2 – 3)",
          bodyHtml: `سيتم تسجيل إنذار رسمي في ملف صاحب (<b>${escapeHtml(r.targetTitle)}</b>) بسبب: <b>${escapeHtml(r.reason)}</b>.<br/>• عند الوصول للإنذار <b>رقم 3</b> يتم حظر الحساب تلقائياً.`
        });
        if (!ok) return;
        btn.disabled = true;
        try {
          const uRef = doc(db, "users", r.targetOwnerId);
          const uSnap = await getDoc(uRef);
          const curCount = Number(uSnap.data()?.warningsCount || 0);
          const nextCount = curCount + 1;
          const prevLog = Array.isArray(uSnap.data()?.warningsLog) ? uSnap.data().warningsLog : [];
          prevLog.unshift({
            strike: nextCount,
            reason: r.reason || "مخالفة معايير آفاق",
            reportId: r.id,
            atMs: Date.now()
          });

          const updates = { warningsCount: nextCount, warningsLog: prevLog };
          if (nextCount >= 3) {
            updates.status = "suspended";
            updates.verified = false;
            try { await updateDoc(doc(db, "agency_pages", r.targetOwnerId), { verified: false, activated: false }); } catch (_) {}
          }
          await setDoc(uRef, updates, { merge: true });
          await updateDoc(doc(db, "reports", r.id), { status: "resolved", actionTaken: `strike_${nextCount}` });

          sendNotification({
            userId: r.targetOwnerId,
            type: "office_rejected",
            titleAr: nextCount >= 3 ? "⛔ تم حظر حسابك بعد الإنذار الثالث (3/3)" : `⚠️ إنذار رسمي من إدارة آفاق (${nextCount}/3)`,
            titleEn: nextCount >= 3 ? "Account Blocked (Strike 3/3)" : `Official Warning (${nextCount}/3)`,
            bodyAr: nextCount >= 3
              ? `تم حظر حسابك تلقائياً بعد تسجيل الإنذار الثالث بسبب: (${r.reason}).`
              : `تم تسجيل الإنذار رقم (${nextCount} من 3) على حسابك بسبب: (${r.reason}). يرجى الالتزام بمعايير آفاق لتجنب الحظر.`,
            bodyEn: `Warning ${nextCount}/3 logged for: ${r.reason}.`
          });

          sendNotification({
            userId: r.reporterId,
            type: "report_resolved",
            titleAr: "تمت مراجعة بلاغك واتخاذ إجراء رسمي ✓",
            titleEn: "Report Reviewed ✓",
            bodyAr: `شكراً لتعاونك؛ تم تسجيل إجراء إداري (إنذار ${nextCount}/3) بخصوص بلاغك على (${r.targetTitle}).`,
            bodyEn: "Action has been taken on your report."
          });

          showToast(nextCount >= 3 ? "تم تسجيل الإنذار الثالث وحظر الحساب تلقائياً ⛔" : `تم تسجيل الإنذار رقم (${nextCount}/3) وإشعار الحساب ⚠️`);
          await loadAllData();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      })
    );

    sub.querySelectorAll(".btn-rep-del-post").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        if (!r) return;
        const ok = await core().showConfirm({ title: "حذف المنشور المخالف", bodyHtml: `هل تريد حذف (<b>${escapeHtml(r.targetTitle)}</b>) نهائياً وإغلاق البلاغ؟` });
        if (!ok) return;
        try {
          await deleteDoc(doc(db, r.targetCollection, r.targetId));
          await updateDoc(doc(db, "reports", r.id), { status: "resolved", actionTaken: "deleted_post" });
          sendNotification({ userId: r.reporterId, type: "report_resolved", titleAr: "تمت مراجعة بلاغك وحذف المحتوى المخالف ✓", titleEn: "Report Reviewed ✓", bodyAr: `شكراً لتعاونك؛ تمت مراجعة بلاغك بخصوص (${r.targetTitle}) واتخاذ الإجراء اللازم.`, bodyEn: "Your report was reviewed and action taken." });
          showToast("تم حذف المنشور وإغلاق البلاغ ✓");
          await loadAllData();
        } catch (err) { showToast(err.message); }
      })
    );

    sub.querySelectorAll(".btn-rep-suspend").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        if (!r || !r.targetOwnerId) return;
        const ok = await core().showConfirm({ title: "تجميد/حظر فوري للحساب المخالف", bodyHtml: `هل تريد حظر حساب صاحب (<b>${escapeHtml(r.targetTitle)}</b>) فوراً وإزالة توثيقه؟` });
        if (!ok) return;
        try {
          await setDoc(doc(db, "users", r.targetOwnerId), { status: "suspended", verified: false }, { merge: true });
          try { await updateDoc(doc(db, "agency_pages", r.targetOwnerId), { verified: false, activated: false }); } catch (_) {}
          await updateDoc(doc(db, "reports", r.id), { status: "resolved", actionTaken: "suspended_user" });
          sendNotification({ userId: r.reporterId, type: "report_resolved", titleAr: "تمت مراجعة بلاغك وتجميد الحساب المخالف ✓", titleEn: "Report Action Taken ✓", bodyAr: `شكراً لك؛ تم اتخاذ الإجراء القانوني وتجميد الحساب المُبلّغ عنه.`, bodyEn: "Action taken on your report." });
          showToast("تم حظر الحساب وإغلاق البلاغ ✓");
          await loadAllData();
        } catch (err) { showToast(err.message); }
      })
    );

    sub.querySelectorAll(".btn-rep-resolve").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = reps.find((x) => x.id === btn.dataset.rid);
        await updateDoc(doc(db, "reports", btn.dataset.rid), { status: "resolved", actionTaken: "reviewed" });
        if (r) sendNotification({ userId: r.reporterId, type: "report_resolved", titleAr: "تمت مراجعة بلاغك ✓", titleEn: "Report Reviewed ✓", bodyAr: `تمت مراجعة بلاغك بخصوص (${r.targetTitle}) من إدارة آفاق.`, bodyEn: "Your report was reviewed." });
        showToast("تم إغلاق البلاغ ✓");
        await loadAllData();
      })
    );
    return;
  }

  // 3. المحفظة + طلبات الشهادات الورقية
  if (s.adminSubTab === "wallet") {
    const hardcopies = s.adminHardcopyReqs || [];
    const ops = s.adminWalletReqs.filter((w) => !["course_booking", "cert_hardcopy"].includes(w.requestType));

    if (!hardcopies.length && !ops.length) {
      sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`;
      return;
    }

    sub.innerHTML = `
      ${hardcopies.length ? `
        <div class="section-title" style="margin-bottom:8px">📦 طلبات الشهادات الورقية (${hardcopies.length})</div>
        ${hardcopies.map((h) => `
          <div class="admin-audit-card" style="border-color:#EAB308;background:#FFFDF7">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">🏅 ${escapeHtml(h.courseTitle)} (${escapeHtml(h.certCode)})</div>
                <div class="muted-xs">👤 ${escapeHtml(h.userName)} • <b dir="ltr">${escapeHtml(h.studentNameEn || "")}</b></div>
                <div class="muted-xs">📍 ${escapeHtml(h.city)} — ${escapeHtml(h.address)}</div>
                <div class="muted-xs">📞 ${escapeHtml(h.phone)} • 💰 ${h.amountEGP} ${t("egp")} ${h.notes ? `• ملاحظة: ${escapeHtml(h.notes)}` : ""}</div>
              </div>
              ${h.shippingStatus === "shipped"
                ? `<span class="status-badge status-approved">تم الشحن ✓</span>`
                : h.status === "approved"
                  ? `<span class="status-badge status-interview">مدفوع — جاري التجهيز</span>`
                  : `<span class="status-badge status-pending">انتظار الدفع</span>`}
            </div>
            <div class="contact-actions-bar" style="flex-wrap:wrap">
              <button class="btn-gold btn-sm btn-print-hc-cert" data-code="${escapeHtml(h.certCode)}">🖨️ معاينة وطباعة للختم اليدوي</button>
              <button class="btn-contact btn-chat btn-chat-hc" data-uid="${h.userId}" data-name="${escapeHtml(h.userName)}">💬 شات</button>
              <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(h.phone, `مرحباً ${h.userName} — بخصوص طلب الشهادة الورقية (${h.certCode}) من منصة آفاق`)}">🟢 واتساب</a>
              <a class="btn-contact btn-call" href="tel:${escapeHtml(h.phone)}">📞 اتصال</a>
              ${h.status === "approved" && h.shippingStatus !== "shipped" ? `<button class="btn-success btn-sm btn-mark-hc-shipped" data-id="${h.id}">🚚 تم الشحن والتسليم ✓</button>` : ""}
            </div>
          </div>
        `).join("")}
      ` : ""}

      ${ops.length ? `
        <div class="section-title" style="margin:10px 0 8px">💳 عمليات الشحن والسحب والاشتراكات</div>
        ${ops.map((w) => `
          <div class="admin-audit-card">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">
                  ${w.requestType === "withdrawal" ? "⬇️ طلب سحب" : w.requestType === "trainer_course_deposit" ? "🎓 جدية كورس (مدرب / مركز)" : w.requestType === "subscription_payment" ? "⭐ اشتراك / تمييز" : "⬆️ طلب شحن"}: ${w.amountEGP} ${t("egp")}
                </div>
                <div class="muted-xs">${escapeHtml(w.userName || w.userEmail)} • ${escapeHtml(w.method || "")} • ${escapeHtml(w.reference || w.destination || "")}</div>
                ${w.accountHolderName ? `<div class="muted-xs" style="color:#0B1F3A;font-weight:700">🪪 اسم صاحب الحساب البنكي/المحفظة: ${escapeHtml(w.accountHolderName)}</div>` : ""}
              </div>
              ${getReqStatusBadge(w.status)}
            </div>
            ${w.proofBase64 ? `<img src="${w.proofBase64}" class="doc-preview-img btn-zoom-proof" alt="Proof" />` : ""}
            ${w.status === "pending" ? `<div class="actions-row"><button class="btn-success btn-adm-approve-wal" data-id="${w.id}">${t("adminApproveBtn")}</button><button class="btn-danger-outline btn-adm-reject-wal" data-id="${w.id}">${t("adminRejectBtn")}</button></div>` : ""}
          </div>
        `).join("")}
      ` : ""}
    `;

    sub.querySelectorAll(".btn-print-hc-cert").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const code = btn.dataset.code;
        if (!code) return;
        const cSnap = await getDoc(doc(db, "certificates", code));
        if (cSnap.exists()) {
          openCertA4Direct(cSnap.data(), getCoursesCtx());
        } else {
          showToast("تعذّر العثور على الشهادة في قاعدة البيانات.");
        }
      })
    );

    sub.querySelectorAll(".btn-chat-hc").forEach((b) =>
      b.addEventListener("click", () => startDirectChat(b.dataset.uid, b.dataset.name))
    );
    sub.querySelectorAll(".btn-mark-hc-shipped").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const h = hardcopies.find((x) => x.id === btn.dataset.id);
        if (!h) return;
        btn.disabled = true;
        await updateDoc(doc(db, "wallet_requests", h.id), { shippingStatus: "shipped", shippedAtMs: Date.now() });
        if (h.certCode) {
          try { await updateDoc(doc(db, "certificates", h.certCode), { isPrintedPaper: true }); } catch (_) {}
        }
        sendNotification({
          userId: h.userId,
          type: "cert_issued",
          titleAr: "🚚 تم شحن شهادتك الورقية المعتمدة من آفاق ✓",
          titleEn: "Your Hardcopy Certificate Has Been Shipped ✓",
          bodyAr: `تم تجهيز وشحن شهادتك الورقية (${h.certCode}) إلى عنوانك (${h.city} — ${h.address}) وتحديث حالتها في التحقق QR.`,
          bodyEn: `Your hardcopy certificate (${h.certCode}) has been shipped.`,
          route: { tab: "requests" }
        });
        showToast("تم تأكيد الشحن وتحديث حالة الـ QR وإرسال إشعار للمتدرب ✓");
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
            if (curBal < amt) { showToast("رصيد المستخدم الحالي غير كافٍ."); btn.disabled = false; return; }
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: curBal - amt });
            await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved" });
            sendNotification({ userId: w.userId, type: "withdrawal_approved", titleAr: "تم تنفيذ طلب السحب ✓", titleEn: "Withdrawal Approved ✓", bodyAr: `تم تحويل ${amt} ج.م إلى (${w.destination || w.reference}).`, bodyEn: `${amt} EGP transferred.` });
          } else if (w.requestType === "topup") {
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: curBal + amt });
            await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved" });
            sendNotification({ userId: w.userId, type: "topup_approved", titleAr: "تم إضافة رصيد لمحفظتك ✓", titleEn: "Wallet Credited ✓", bodyAr: `تمت إضافة ${amt} ج.م لمحفظتك على آفاق.`, bodyEn: `${amt} EGP added to your wallet.` });
          }
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );
    sub.querySelectorAll(".btn-adm-reject-wal").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const w = ops.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "wallet_requests", btn.dataset.id), { status: "rejected" });
        if (w) sendNotification({ userId: w.userId, type: "wallet_rejected", titleAr: "تحديث على طلب المحفظة", titleEn: "Wallet Update", bodyAr: `تم رفض الطلب بقيمة ${w.amountEGP} ج.م.`, bodyEn: `Request of ${w.amountEGP} EGP declined.` });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  // 4. مراجعة الكورسات + تسوية الرصيد المعلّق + تجميده + زر رفع اللوجو والبنر
  if (s.adminSubTab === "courses") {
    const commPct = getCourseCommissionPct();
    const changeReqs = s.adminCourseChangeReqs || [];
    const activeCourses = getEffectiveCourses ? getEffectiveCourses().filter((c) => !c.isSeed) : [];

    sub.innerHTML = `
      <div class="section-card" style="margin-top:0;margin-bottom:12px;border-inline-start:4px solid #c89d3c">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <strong style="color:var(--navy)">🎨 لوجو الأونلاين وبنر قاعات الأوفلاين للمدربين والمراكز</strong>
            <div class="muted-xs">ارفع اللوجو أو البنر (بالـ QR ولينك Google Play) ليظهر فوراً للتحميل عند جميع المدربين والمراكز.</div>
          </div>
          <button type="button" id="btnAdmBrandAssetsCourses" class="btn-gold btn-sm">⚙️ رفع / تحديث اللوجو والبنر</button>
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
                  <span class="report-reason-badge" style="${isPostpone ? "background:#FEF3C7;color:#92400E;border-color:#FCD34D" : ""}">
                    ${isPostpone ? "📅 طلب تأجيل كورس" : "⛔ طلب إلغاء كورس"}
                  </span>
                  <div style="font-weight:800;color:var(--navy)">${escapeHtml(r.courseTitle)}</div>
                  <div class="muted-xs">المُقدّم: ${escapeHtml(r.userName || r.userEmail)} • الموعد الحالي: ${escapeHtml(r.oldStartDate || "-")}</div>
                  ${isPostpone ? `<div class="muted-xs" style="color:#1D4ED8;font-weight:800">الموعد الجديد المقترح: ${escapeHtml(r.newStartDate || "-")}</div>` : ""}
                </div>
                ${getReqStatusBadge(r.status)}
              </div>
              <div class="note-box"><strong>السبب:</strong> ${escapeHtml(r.reason || "-")}</div>
              ${r.status === "pending" ? `
                <div class="actions-row">
                  <button class="${isPostpone ? "btn-success" : "btn-danger"} btn-sm btn-adm-approve-crs-chg" data-id="${r.id}">
                    ${isPostpone ? "✓ اعتماد التأجيل وإشعار المتدربين" : "✓ اعتماد الإلغاء (رد للمحافظ بدون رد الجدية)"}
                  </button>
                  <button class="btn-outline btn-sm btn-adm-reject-crs-chg" data-id="${r.id}">رفض الطلب</button>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      ` : ""}

      <div class="section-title" style="margin:10px 0 8px">🆕 كورسات جديدة للمراجعة (${s.adminPendingCourses.length})</div>
      ${!s.adminPendingCourses.length
        ? `<div class="card empty-state" style="padding:14px"><p>لا توجد كورسات جديدة قيد المراجعة حالياً.</p></div>`
        : s.adminPendingCourses.map((c) => {
            const price = Number(c.priceEGP || 0);
            const afaqShare = Math.round((price * commPct) / 100);
            const trainerNet = Math.max(0, price - afaqShare);
            const modeText = formatCourseModeLine ? formatCourseModeLine(c) : "";
            return `
              <div class="admin-audit-card">
                <div class="applicant-head">
                  <div>
                    <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                    <div class="muted-xs" style="font-weight:700;color:var(--navy)">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))}</div>
                    <div class="muted-xs" style="color:#1D4ED8;font-weight:700;margin-top:2px">${escapeHtml(modeText)}${c.duration ? ` • ⏱ ${escapeHtml(getLocalizedText(c.duration))}` : ""}</div>
                    <div class="muted-xs">${escapeHtml(c.trainerEmail || "")} • 📅 ${escapeHtml(c.startDate || "")} • 💰 ${price} ${t("egp")}</div>
                    <div class="muted-xs" style="margin-top:3px;color:#15803D;font-weight:700">
                      عمولة آفاق (${commPct}%): ${afaqShare} ج.م • صافي المدرب/المركز لكل متدرب: ${trainerNet} ج.م
                      ${c.depositPaidEGP ? ` • جدية مدفوعة: ${c.depositPaidEGP} ج.م` : ""}
                    </div>
                  </div>
                  ${getReqStatusBadge("pending")}
                </div>
                ${c.brandingTermText ? `<div class="admin-audit-ok" style="margin:6px 0">✓ ${escapeHtml(c.brandingTermText)}</div>` : ""}
                <div class="job-desc">${escapeHtml(getLocalizedText(c.body))}</div>
                <div class="actions-row">
                  <button class="btn-success btn-adm-edit-approve-crs" data-id="${c.id}">تعديل وموافقة ونشر باسم آفاق للتدريب ✓</button>
                  <button class="btn-danger-outline btn-adm-reject-crs" data-id="${c.id}">رفض الكورس (مع رد الجدية)</button>
                </div>
              </div>
            `;
          }).join("")}

      ${activeCourses.length ? `
        <div class="section-title" style="margin:14px 0 8px">📋 الكورسات المنشورة (البريزنتيشن 48 ساعة + الحضور + فك الرصيد المعلّق)</div>
        ${activeCourses.map((c) => {
          const isFrozen = Boolean(c.fundsFrozen);
          const isPaidOut = Boolean(c.payoutCompleted);
          return `
            <div class="admin-audit-card" style="${isFrozen ? "border-color:#dc2626;background:#fff8f8" : ""}">
              <div class="applicant-head">
                <div>
                  <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                  <div class="muted-xs">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))} • 📅 ${escapeHtml(c.startDate || "-")}</div>
                  <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap">
                    ${isFrozen ? `<span class="status-badge status-rejected">🔒 الرصيد مجمّد لبلاغ</span>` : ""}
                    ${isPaidOut ? `<span class="status-badge status-approved">✓ تم تحويل المعلّق (${c.payoutReleasedTotalEGP || 0} ج.م)</span>` : ""}
                  </div>
                </div>
              </div>
              <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
                <button class="btn-primary btn-sm btn-adm-open-crs-dash" data-cid="${c.id}">📋 البريزنتيشن والحضور</button>
                ${c.trainerId && !isFrozen && !isPaidOut ? `<button class="btn-success btn-sm btn-adm-release-crs" data-cid="${c.id}">💸 فك وتحويل المعلّق</button>` : ""}
                ${c.trainerId && !isPaidOut ? `<button class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm btn-adm-freeze-crs" data-cid="${c.id}" data-frozen="${isFrozen ? "1" : "0"}">${isFrozen ? "🔓 فك التجميد" : "🔒 تجميد الرصيد"}</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      ` : ""}
    `;

    document.getElementById("btnAdmBrandAssetsCourses")?.addEventListener("click", () => {
      openAdminBrandAssetsUploadModal(getCoursesCtx ? getCoursesCtx() : ctx);
    });

    sub.querySelectorAll(".btn-adm-approve-crs-chg").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = changeReqs.find((x) => x.id === btn.dataset.id);
        if (!r) return;
        btn.disabled = true;
        if (r.requestType === "course_postpone_req") {
          await handleAdminApproveCoursePostpone(r, getCoursesCtx());
        } else {
          await handleAdminApproveCourseCancel(r, getCoursesCtx());
        }
      })
    );

    sub.querySelectorAll(".btn-adm-reject-crs-chg").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const r = changeReqs.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "agency_requests", btn.dataset.id), { status: "rejected" });
        if (r) {
          sendNotification({
            userId: r.userId,
            type: "trainer_course_rejected",
            titleAr: "رفض طلب تعديل/إلغاء الكورس",
            titleEn: "Course Change Request Declined",
            bodyAr: `لم توافق إدارة آفاق على طلب ${r.requestType === "course_postpone_req" ? "تأجيل" : "إلغاء"} كورس (${r.courseTitle}) — يرجى التواصل مع الإدارة.`,
            bodyEn: `Your change request for (${r.courseTitle}) was declined.`
          });
        }
        showToast("تم رفض الطلب وإخطار صاحب الكورس.");
        await loadAllData();
      })
    );

    sub.querySelectorAll(".btn-adm-edit-approve-crs").forEach((btn) =>
      btn.addEventListener("click", () => {
        const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id);
        if (c) openAdminEditCourseModal(c, true);
      })
    );
    sub.querySelectorAll(".btn-adm-reject-crs").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "home_posts", btn.dataset.id), { approvalStatus: "rejected", cancelled: true });
        if (c) await refundTrainerDepositIfPaid(c, "رفض الكورس من الإدارة");
        if (c?.trainerId) {
          sendNotification({
            userId: c.trainerId, type: "trainer_course_rejected",
            titleAr: "تحديث بخصوص الكورس المرسل", titleEn: "Submitted Course Update",
            bodyAr: `لم تتم الموافقة على نشر كورس (${c.title?.ar || ""})${c.depositPaidEGP ? ` وتم رد مبلغ الجدية (${c.depositPaidEGP} ج.م) لمحفظتك.` : "."}`,
            bodyEn: `Course (${c.title?.en || ""}) was not approved.`
          });
        }
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    sub.querySelectorAll(".btn-adm-open-crs-dash").forEach((btn) =>
      btn.addEventListener("click", () => {
        const c = activeCourses.find((x) => x.id === btn.dataset.cid);
        if (c && openTrainerAttendanceDashboard) openTrainerAttendanceDashboard(c, getCoursesCtx());
      })
    );
    sub.querySelectorAll(".btn-adm-release-crs").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const c = activeCourses.find((x) => x.id === btn.dataset.cid);
        if (c) await releaseCoursePendingFunds(c, getCoursesCtx());
      })
    );
    sub.querySelectorAll(".btn-adm-freeze-crs").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const nextFreeze = btn.dataset.frozen !== "1";
        await toggleCourseFundsFreeze(btn.dataset.cid, nextFreeze, "تجميد إداري للمراجعة", getCoursesCtx());
        await loadAllData();
      })
    );
    return;
  }

  // 5. طلبات العمالة من الشركات والمكاتب (مع تحديث الحالة وإشعار تلقائي)
  if (s.adminSubTab === "manpower") {
    if (!s.adminManpowerReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminManpowerReqs.map((m) => `
      <div class="admin-audit-card">
        <div class="applicant-head">
          <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div><div class="muted-xs">${escapeHtml(m.companyName)} • 📞 ${escapeHtml(m.phone)}</div></div>
          ${getReqStatusBadge(m.status)}
        </div>
        <div class="job-desc">${escapeHtml(m.details)}</div>
        ${m.adminNote ? `<div class="note-box" style="margin-bottom:8px"><strong>ملاحظة الإدارة:</strong> ${escapeHtml(m.adminNote)}</div>` : ""}
        <div class="contact-actions-bar">
          <button class="btn-contact btn-chat btn-chat-mp" data-uid="${m.userId}" data-name="${escapeHtml(m.companyName)}">💬 ${t("contactChat")}</button>
          <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(m.phone, `مرحباً ${m.companyName} — بخصوص طلب العمالة (${m.neededSpec}) عبر منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>
          <a class="btn-contact btn-call" href="tel:${escapeHtml(m.phone)}">📞 ${escapeHtml(m.phone)}</a>
        </div>
        <div class="applicant-controls" style="margin-top:8px">
          <select class="select-input mp-status-sel" data-id="${m.id}">
            <option value="pending" ${m.status === "pending" ? "selected" : ""}>قيد الانتظار</option>
            <option value="interview" ${m.status === "interview" ? "selected" : ""}>جاري الترشيح والتجهيز</option>
            <option value="approved" ${m.status === "approved" ? "selected" : ""}>تم الترشيح ومكتمل ✓</option>
            <option value="rejected" ${m.status === "rejected" ? "selected" : ""}>مرفوض / ملغي</option>
          </select>
          <input type="text" class="input mp-note-inp" style="margin-bottom:0" data-id="${m.id}" placeholder="ملاحظة للشركة/المكتب (اختياري)..." value="${escapeHtml(m.adminNote || "")}" />
          <button class="btn-primary btn-sm btn-save-mp-status" data-id="${m.id}">حفظ وإشعار ✓</button>
        </div>
      </div>
    `).join("");
    sub.querySelectorAll(".btn-chat-mp").forEach((btn) => btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name)));
    sub.querySelectorAll(".btn-save-mp-status").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const m = s.adminManpowerReqs.find((x) => x.id === btn.dataset.id);
        if (!m) return;
        const newStatus = sub.querySelector(`.mp-status-sel[data-id="${m.id}"]`)?.value || "pending";
        const adminNote = (sub.querySelector(`.mp-note-inp[data-id="${m.id}"]`)?.value || "").trim();
        const statusAr = {
          pending: "قيد الانتظار",
          interview: "جاري ترشيح العمالة وتجهيز الملفات",
          approved: "تم تجهيز الترشيحات واكتمال الطلب ✓",
          rejected: "تم اعتذار/إغلاق الطلب"
        }[newStatus] || newStatus;

        btn.disabled = true;
        try {
          await updateDoc(doc(db, "agency_requests", m.id), { status: newStatus, adminNote, updatedAtMs: Date.now() });
          sendNotification({
            userId: m.userId, type: "application_status",
            titleAr: `تحديث على طلب العمالة (${m.neededSpec})`,
            titleEn: `Manpower Request Update (${m.neededSpec})`,
            bodyAr: `الحالة: ${statusAr}${adminNote ? ` — ${adminNote}` : ""}`,
            bodyEn: `Status: ${newStatus}${adminNote ? ` — ${adminNote}` : ""}`,
            route: { tab: "requests" }
          });
          showToast("تم تحديث حالة طلب العمالة وإشعار الجهة ✓");
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );
    return;
  }

  // 6. إصدار شهادة QR يدوياً + زر رفع لوجو وبنر الأوفلاين
  if (s.adminSubTab === "certs") {
    sub.innerHTML = `
      <div class="section-card" style="margin-top:0;margin-bottom:12px;border-inline-start:4px solid #c89d3c">
        <div class="section-title">🎨 إضافة لوجو الأونلاين وبنر القاعات الأوفلاين (للمدربين والمراكز)</div>
        <p class="muted-sm" style="margin-bottom:10px">ارفع هنا بنر القاعات الأوفلاين (بعد إضافة كود QR ولينك Google Play) أو حدّث اللوجو، وسيظهر فوراً للمدربين والأكاديميات للتحميل.</p>
        <button type="button" id="btnAdmBrandAssetsCerts" class="btn-gold full-width">📤 إضافة / تحديث اللوجو وبنر الأوفلاين</button>
      </div>

      <div class="section-card" style="margin-top:0">
        <div class="section-title">🏅 ${t("issueCertTitle")}</div>
        <form id="issueCertForm" style="margin-top:10px">
          <div class="form-group"><label class="form-label">${t("issueCertEmail")}</label><input type="email" id="inpCertEmail" class="input" required placeholder="user@gmail.com" /></div>
          <div class="form-group"><label class="form-label">الاسم الرباعي بالإنجليزية (للشهادة) *</label><input type="text" id="inpCertStudent" class="input" dir="ltr" required placeholder="Adel Nabil Abdalla Mohamed" /></div>
          <div class="form-group"><label class="form-label">اسم الكورس بالإنجليزية (للشهادة) *</label><input type="text" id="inpCertCourse" class="input" dir="ltr" required placeholder="Construction Site Management" /></div>
          <div class="form-group">
            <label class="form-label">اسم الأكاديمية / مركز التدريب الشريك (اختياري — اتركه فارغاً للمدرب الفردي)</label>
            <input type="text" id="inpCertPartner" class="input" dir="ltr" placeholder="e.g., Nile Engineering Academy" />
          </div>
          <label class="checkbox-row" style="margin-bottom:10px">
            <input type="checkbox" id="chkCertIsPaper" />
            <span>تسجيلها في QR كـ (نسخة رقمية + مطبوعة ورقياً ومختومة)</span>
          </label>
          <button type="submit" id="btnIssueCert" class="btn-primary full-width">${t("issueCertBtn")}</button>
        </form>
        <div id="lastIssuedCertPreviewBox" style="margin-top:12px"></div>
      </div>
    `;

    document.getElementById("btnAdmBrandAssetsCerts")?.addEventListener("click", () => {
      openAdminBrandAssetsUploadModal(getCoursesCtx ? getCoursesCtx() : ctx);
    });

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
        code,
        studentEmail: email,
        studentNameEn: studentName,
        courseTitleEn: courseTitle,
        providerType: partnerName ? "academy" : "afaq",
        partnerName,
        providerLineEn: partnerName ? `In Partnership with ${partnerName}` : "",
        isPrintedPaper,
        issueDate,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      };

      try {
        await setDoc(doc(db, "certificates", code), certData);
        const uSnap = await getDocs(query(collection(db, "users"), where("email", "==", email)));
        if (!uSnap.empty) {
          const uDoc = uSnap.docs[0];
          const existingCerts = Array.isArray(uDoc.data().afaqCertificates) ? uDoc.data().afaqCertificates : [];
          existingCerts.unshift({
            code,
            studentNameEn: studentName,
            courseTitleEn: courseTitle,
            courseTitle,
            partnerName,
            providerType: certData.providerType,
            isPrintedPaper,
            issueDate
          });
          await updateDoc(doc(db, "users", uDoc.id), { afaqCertificates: existingCerts });
          sendNotification({
            userId: uDoc.id, type: "cert_issued",
            titleAr: "مبروك! صدرت شهادتك على آفاق 🏅", titleEn: "Verified Certificate Issued 🏅",
            bodyAr: `تمت إضافة شهادة (${courseTitle}) بكود (${code}) في بورتفوليوك للطباعة A4 أو طلبها ورقياً.`,
            bodyEn: `Certificate (${courseTitle}) added to your portfolio.`
          });
        }
        showToast(`${t("certIssuedSuccess")} (${code})`);
        document.getElementById("issueCertForm").reset();
        const box = document.getElementById("lastIssuedCertPreviewBox");
        if (box) {
          box.innerHTML = `
            <div class="note-box" style="margin:0">
              ✅ صدرت الشهادة بكود <b>${escapeHtml(code)}</b> —
              <button type="button" id="btnOpenLastIssuedCert" class="btn-gold btn-sm" style="margin-top:6px">👁️ معاينة / طباعة A4 (إلكترونية أو ورقية بدون ختم)</button>
            </div>
          `;
          document.getElementById("btnOpenLastIssuedCert")?.addEventListener("click", () => {
            openCertA4Direct(certData, getCoursesCtx());
          });
        }
      } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
    });
    return;
  }

  // 7. الإعدادات والأسعار + تجهيز Paymob + الإشعارات المستهدفة بالفئة
  const ts = s.transferSettings;
  sub.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">💰 لوحة التحكم في الأسعار، الاشتراكات، Paymob، والعمولات</div>
      <p class="muted-sm">غيّر أي سعر أو فعّل الدفع الأوتوماتيك Paymob في أي لحظة دون تعديل كود.</p>
      <div style="margin:10px 0">
        <button type="button" id="btnAdmBrandAssetsSettings" class="btn-gold full-width">🎨 إدارة لوجو الأونلاين وبنر قاعات الأوفلاين (للمدربين والمراكز)</button>
      </div>
      <form id="transferSettingsForm" style="margin-top:10px">
        <div class="doc-capture-box" style="background:#F0FDF4;border-color:#22C55E">
          <div class="form-label" style="color:#15803D">⚡ الدفع الأوتوماتيك (Paymob — فيزا ومحافظ إلكترونية)</div>
          <label class="checkbox-row">
            <input type="checkbox" id="chkSetPaymobOn" ${ts.paymobEnabled ? "checked" : ""} />
            <span>تفعيل زر الشحن الأوتوماتيك (Paymob) داخل المحفظة</span>
          </label>
          <div class="form-group" style="margin-bottom:0">
            <label class="form-label">رابط وسيط Paymob (Cloudflare Worker URL)</label>
            <input type="url" id="inpSetPaymobUrl" class="input" dir="ltr" style="margin-bottom:0" placeholder="https://afaq-paymob.yourname.workers.dev" value="${escapeHtml(ts.paymobWorkerUrl || "")}" />
          </div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">🎁 الفترة التجريبية المجانية للمكاتب</div>
          <label class="checkbox-row">
            <input type="checkbox" id="chkSetTrialOn" ${ts.freeTrialEnabled !== false ? "checked" : ""} />
            <span>تفعيل الفترة المجانية عند التوثيق الأول</span>
          </label>
          <div class="form-group" style="margin-bottom:0">
            <label class="form-label">عدد أيام الفترة المجانية (0 = إلغاء المجاني)</label>
            <input type="number" id="inpSetTrialDays" class="input" style="margin-bottom:0" min="0" value="${Number(ts.freeTrialDays ?? 15)}" />
          </div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">🏛️ أسعار الاشتراكات الشهرية (ج.م / شهر)</div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">مكاتب إلحاق العمالة</label><input type="number" id="inpSetSubAgency" class="input" min="0" value="${Number(ts.subPriceAgency ?? 100)}" /></div>
            <div class="form-group"><label class="form-label">شركات السياحة</label><input type="number" id="inpSetSubTourism" class="input" min="0" value="${Number(ts.subPriceTourism ?? 100)}" /></div>
          </div>
          <div class="form-group" style="margin-bottom:0"><label class="form-label">مكاتب خدمات السفر والترجمة</label><input type="number" id="inpSetSubService" class="input" style="margin-bottom:0" min="0" value="${Number(ts.subPriceService ?? 50)}" /></div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">⭐ باقات تمييز الإعلانات (للباحثين عن عمل والمكاتب)</div>
          <div class="form-row">
            <div class="form-group" style="margin-bottom:0"><label class="form-label">سعر 7 أيام (ج.م)</label><input type="number" id="inpSetFeat7" class="input" style="margin-bottom:0" min="0" value="${Number(ts.featuredPrice7d ?? 100)}" /></div>
            <div class="form-group" style="margin-bottom:0"><label class="form-label">سعر 30 يوم / شهر (ج.م)</label><input type="number" id="inpSetFeat30" class="input" style="margin-bottom:0" min="0" value="${Number(ts.featuredPrice30d ?? 250)}" /></div>
          </div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">🎓 الكورسات والشهادات الورقية</div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">جدية الكورس (مدرب/مركز)</label><input type="number" id="inpSetTrDeposit" class="input" min="0" value="${Number(ts.trainerDepositEGP ?? 100)}" /></div>
            <div class="form-group"><label class="form-label">عمولة آفاق (%)</label><input type="number" id="inpSetCourseComm" class="input" min="0" max="90" value="${Number(ts.courseCommissionPct ?? 15)}" /></div>
          </div>
          <div class="form-group" style="margin-bottom:0">
            <label class="form-label">📦 سعر الشهادة الورقية (بالختم والعلامة المائية والشحن - ج.م)</label>
            <input type="number" id="inpSetHardcopyPrice" class="input" style="margin-bottom:0" min="0" value="${Number(ts.hardcopyCertPriceEGP ?? 300)}" />
          </div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">🏦 حسابات التحويل ورابط الفيسبوك</div>
          <div class="form-group"><label class="form-label">${t("methodInstaPay")}</label><input type="text" id="inpSetInsta" class="input" value="${escapeHtml(ts.instapay)}" required /></div>
          <div class="form-group"><label class="form-label">${t("methodEWallet")}</label><input type="text" id="inpSetWallet" class="input" value="${escapeHtml(ts.ewallet)}" required /></div>
          <div class="form-group"><label class="form-label">${t("methodBank")}</label><input type="text" id="inpSetBank" class="input" value="${escapeHtml(ts.bank)}" required /></div>
          <div class="form-group" style="margin-bottom:0"><label class="form-label">رابط صفحة فيسبوك آفاق</label><input type="url" id="inpSetFb" class="input" style="margin-bottom:0" placeholder="https://facebook.com/..." value="${escapeHtml(ts.facebookUrl || "")}" /></div>
        </div>

        <button type="submit" id="btnSaveTransferSettings" class="btn-gold full-width">حفظ كل الإعدادات والأسعار ✓</button>
      </form>
    </div>

    <div class="section-card">
      <div class="section-title">🔔 ${t("sendNotifTitle")} (للجميع أو لفئة محددة أو لإيميل)</div>
      <form id="adminSendNotifForm" style="margin-top:8px">
        <div class="form-group">
          <label class="form-label">الفئة المستهدفة</label>
          <select id="inpNotifAudience" class="select-input">
            <option value="ALL">📢 جميع المستخدمين (ALL)</option>
            <option value="ROLE:seeker">👷 كل الباحثين عن عمل فقط</option>
            <option value="ROLE:company">🏬 كل الشركات فقط</option>
            <option value="ROLE:agency">🏛️ كل مكاتب إلحاق العمالة فقط</option>
            <option value="ROLE:tourism">🏝️ كل شركات السياحة فقط</option>
            <option value="ROLE:service">📄 كل مكاتب خدمات السفر فقط</option>
            <option value="ROLE:trainer">👨‍🏫 كل المدربين فقط</option>
            <option value="ROLE:center">🏫 كل مراكز التدريب والأكاديميات فقط</option>
            <option value="EMAIL">✉️ مستخدم محدد بالإيميل</option>
          </select>
        </div>
        <div id="notifEmailWrap" class="form-group hidden">
          <label class="form-label">البريد الإلكتروني للمستخدم</label>
          <input type="email" id="inpNotifEmail" class="input" placeholder="user@gmail.com" />
        </div>
        <div class="form-group"><label class="form-label">${t("notifTitleLabel")}</label><input type="text" id="inpNotifTitle" class="input" required /></div>
        <div class="form-group"><label class="form-label">${t("notifBodyLabel")}</label><textarea id="inpNotifBody" class="textarea" required></textarea></div>
        <div class="form-group">
          <label class="form-label">وجهة الإشعار عند الضغط عليه</label>
          <select id="inpNotifRouteTab" class="select-input">
            <option value="home">الصفحة الرئيسية</option>
            <option value="jobs">قسم الوظائف</option>
            <option value="courses">الكورسات والتدريب</option>
            <option value="trainers">تقييم المدربين</option>
            <option value="requests">طلباتي</option>
            <option value="wallet">المحفظة</option>
          </select>
        </div>
        <button type="submit" id="btnAdminSendNotif" class="btn-primary full-width">${t("sendBtn")}</button>
      </form>
    </div>
  `;

  document.getElementById("btnAdmBrandAssetsSettings")?.addEventListener("click", () => {
    openAdminBrandAssetsUploadModal(getCoursesCtx ? getCoursesCtx() : ctx);
  });

  document.getElementById("inpNotifAudience")?.addEventListener("change", (e) => {
    document.getElementById("notifEmailWrap")?.classList.toggle("hidden", e.target.value !== "EMAIL");
  });

  document.getElementById("transferSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const updated = {
      paymobEnabled: document.getElementById("chkSetPaymobOn").checked,
      paymobWorkerUrl: document.getElementById("inpSetPaymobUrl").value.trim(),
      instapay: document.getElementById("inpSetInsta").value.trim(),
      ewallet: document.getElementById("inpSetWallet").value.trim(),
      bank: document.getElementById("inpSetBank").value.trim(),
      facebookUrl: document.getElementById("inpSetFb").value.trim(),
      freeTrialEnabled: document.getElementById("chkSetTrialOn").checked,
      freeTrialDays: Number(document.getElementById("inpSetTrialDays").value || 0),
      subPriceAgency: Number(document.getElementById("inpSetSubAgency").value || 0),
      subPriceTourism: Number(document.getElementById("inpSetSubTourism").value || 0),
      subPriceService: Number(document.getElementById("inpSetSubService").value || 0),
      featuredPrice7d: Number(document.getElementById("inpSetFeat7").value || 0),
      featuredPrice30d: Number(document.getElementById("inpSetFeat30").value || 0),
      trainerDepositEGP: Number(document.getElementById("inpSetTrDeposit").value || 0),
      courseCommissionPct: Number(document.getElementById("inpSetCourseComm").value || 0),
      hardcopyCertPriceEGP: Number(document.getElementById("inpSetHardcopyPrice").value || 300),
      updatedAtMs: Date.now()
    };
    await setDoc(doc(db, "settings", "transfer_accounts"), updated, { merge: true });
    s.transferSettings = { ...s.transferSettings, ...updated };
    showToast("تم حفظ الإعدادات والأسعار وإعدادات Paymob بنجاح ✓");
    renderHomeTab();
  });

  document.getElementById("adminSendNotifForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const audience = document.getElementById("inpNotifAudience").value;
    const title = document.getElementById("inpNotifTitle").value.trim();
    const msgBody = document.getElementById("inpNotifBody").value.trim();
    const destChoice = document.getElementById("inpNotifRouteTab").value;
    let route = { tab: "home" };
    if (destChoice === "jobs") route = { tab: "jobs", jobsTab: "afaq" };
    else if (destChoice === "courses") route = { tab: "agencies", officeType: "courses" };
    else if (destChoice === "trainers") route = { tab: "agencies", officeType: "trainers" };
    else if (destChoice === "requests") route = { tab: "requests" };
    else if (destChoice === "wallet") route = { tab: "account", subTab: "wallet" };

    const btn = document.getElementById("btnAdminSendNotif");
    btn.disabled = true;
    try {
      if (audience === "ALL") {
        await sendNotification({ userId: "ALL", type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route });
      } else if (audience === "EMAIL") {
        const targetEmail = (document.getElementById("inpNotifEmail")?.value || "").trim().toLowerCase();
        if (!targetEmail) { btn.disabled = false; return showToast("أدخل البريد الإلكتروني للمستخدم."); }
        const uSnap = await getDocs(query(collection(db, "users"), where("email", "==", targetEmail)));
        if (uSnap.empty) { btn.disabled = false; return showToast("لم يتم العثور على مستخدم بهذا الإيميل."); }
        await sendNotification({ userId: uSnap.docs[0].id, type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route });
      } else if (audience.startsWith("ROLE:")) {
        const targetRole = audience.slice(5);
        const recipients = (s.adminUsers || []).filter((u) => (u.role || "seeker") === targetRole);
        if (!recipients.length) { btn.disabled = false; return showToast("لا يوجد مستخدمون مسجّلون في هذه الفئة حالياً."); }
        for (const u of recipients) {
          await sendNotification({ userId: u.id, type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route });
        }
      }
      showToast(t("notifSentSuccess"));
      document.getElementById("adminSendNotifForm").reset();
      document.getElementById("notifEmailWrap")?.classList.add("hidden");
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
}
