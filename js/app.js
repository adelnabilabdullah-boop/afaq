import { auth, db, googleProvider, SUPER_ADMIN_EMAIL } from "./config/firebase.js?v=8";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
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
import ar from "./i18n/ar.js?v=8";
import en from "./i18n/en.js?v=8";
import { initStep3, refreshStep3Language } from "./modules/step3.js?v=8";

const SUBSCRIPTION_ROLES = ["agency", "tourism", "service"];
const PAGE_OWNER_ROLES = ["agency", "tourism", "service", "company", "center"];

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
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 3000);
}

// ===== 1. نافذة التأكيد المنسّقة (بدلاً من رسائل المتصفح السوداء) =====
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

// ===== 2. محرك الترجمة التلقائية للمحتوى (AR ↔ EN) =====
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

// ===== 3. الأدوار والاشتراك الشهري (15 يوم مجاناً / 100 ج.م شهرياً للمكاتب) =====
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
    return {
      needed: true,
      active: true,
      status: "active",
      endsAtMs: paidEnd,
      daysLeft: Math.ceil((paidEnd - now) / (1000 * 60 * 60 * 24))
    };
  }
  if (trialEnd > now) {
    return {
      needed: true,
      active: true,
      status: "trial",
      endsAtMs: trialEnd,
      daysLeft: Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24))
    };
  }
  return { needed: true, active: false, status: "expired", endsAtMs: Math.max(paidEnd, trialEnd), daysLeft: 0 };
}

// ===== 4. نظام الإشعارات الشامل =====
function getLocalReadBroadcasts() {
  try {
    return new Set(JSON.parse(localStorage.getItem("afaq_read_all_notifs") || "[]"));
  } catch (_) {
    return new Set();
  }
}

function markBroadcastReadLocally(id) {
  const set = getLocalReadBroadcasts();
  set.add(id);
  localStorage.setItem("afaq_read_all_notifs", JSON.stringify(Array.from(set).slice(-100)));
}

async function sendNotification({ userId, type = "general", titleAr = "", titleEn = "", bodyAr = "", bodyEn = "" }) {
  if (!userId) return;
  try {
    await addDoc(collection(db, "notifications"), {
      userId,
      type,
      titleAr: titleAr || titleEn,
      titleEn: titleEn || titleAr,
      bodyAr: bodyAr || bodyEn,
      bodyEn: bodyEn || bodyAr,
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
  if (!user) {
    notifBtn?.classList.add("hidden");
    return;
  }
  notifBtn?.classList.remove("hidden");

  const targets = isSuperAdminUser(user) ? [user.uid, "ALL", "ADMIN"] : [user.uid, "ALL"];
  const q = query(collection(db, "notifications"), where("userId", "in", targets));

  state.notifUnsub = onSnapshot(
    q,
    (snap) => {
      state.notifications = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
        .slice(0, 50);
      updateNotificationsUI();
    },
    () => {}
  );
}

function isNotifUnread(n) {
  if (n.userId === "ALL") return !getLocalReadBroadcasts().has(n.id);
  return !n.read;
}

function updateNotificationsUI() {
  const badge = document.getElementById("notifBadge");
  const listEl = document.getElementById("notificationsList");
  const unreadCount = state.notifications.filter(isNotifUnread).length;

  if (badge) {
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    badge.classList.toggle("hidden", unreadCount === 0);
  }

  if (!listEl) return;
  if (!state.notifications.length) {
    listEl.innerHTML = `<p class="muted-sm" style="text-align:center;padding:18px 0">${t("noNotifications")}</p>`;
    return;
  }

  listEl.innerHTML = state.notifications
    .map((n) => {
      const title = escapeHtml(state.lang === "ar" ? (n.titleAr || n.titleEn) : (n.titleEn || n.titleAr));
      const body = escapeHtml(state.lang === "ar" ? (n.bodyAr || n.bodyEn) : (n.bodyEn || n.bodyAr));
      const unread = isNotifUnread(n);
      const dateStr = n.createdAtMs ? new Date(n.createdAtMs).toLocaleString(state.lang === "ar" ? "ar-EG" : "en-US") : "";
      return `
        <div class="notif-item ${unread ? "unread" : ""}">
          <div class="notif-title">${title}</div>
          <div class="notif-body">${body}</div>
          ${dateStr ? `<div class="notif-time">${escapeHtml(dateStr)}</div>` : ""}
        </div>
      `;
    })
    .join("");
}

document.getElementById("btnNotifications")?.addEventListener("click", () => {
  updateNotificationsUI();
  document.getElementById("notificationsModal")?.classList.remove("hidden");
});

document.getElementById("btnMarkAllRead")?.addEventListener("click", async () => {
  const unread = state.notifications.filter(isNotifUnread);
  for (const n of unread) {
    if (n.userId === "ALL") {
      markBroadcastReadLocally(n.id);
    } else {
      try {
        await updateDoc(doc(db, "notifications", n.id), { read: true });
      } catch (_) {}
    }
  }
  updateNotificationsUI();
});

// ===== 5. التنقل بين التبويبات وتحديث الواجهة =====
function openTab(tabName) {
  const navTarget = tabName === "agencies" ? "home" : tabName;
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === navTarget);
  });
  document.querySelectorAll(".tab-view").forEach((v) => {
    v.classList.toggle("active", v.id === `tab-${tabName}`);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => openTab(btn.dataset.tab));
});

function refreshAccountUI() {
  checkCommercialRegisterExpiry(state.user, state.userData);
  renderAccountView();
}

window.AfaqCore = {
  state,
  t,
  showToast,
  showConfirm,
  escapeHtml,
  translateText,
  createBilingualText,
  getLocalizedText,
  refreshAccountUI,
  sendNotification,
  isOfficeRole,
  isPageOwnerRole,
  getSubscriptionInfo,
  openTab
};

// ===== 6. نظام اللغة (AR / EN) =====
function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  const langBtn = document.getElementById("btnLang");
  if (langBtn) langBtn.textContent = state.lang === "ar" ? "EN" : "عربي";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  updateAuthModalLabels();
  checkCommercialRegisterExpiry(state.user, state.userData);
  renderAccountView();
  updateNotificationsUI();
  try {
    refreshStep3Language();
  } catch (_) {}
}

document.getElementById("btnLang")?.addEventListener("click", () => {
  state.lang = state.lang === "ar" ? "en" : "ar";
  localStorage.setItem("afaq_lang", state.lang);
  applyLanguage();
});

// ===== 7. متابعة انتهاء السجل التجاري والاشتراك =====
async function checkCommercialRegisterExpiry(user, userData) {
  const banner = document.getElementById("expiryBanner");
  if (!banner) return;
  state.isAccountSuspended = false;

  if (!user || !userData) {
    banner.className = "expiry-banner hidden";
    banner.textContent = "";
    return;
  }

  if (userData.status === "suspended") {
    state.isAccountSuspended = true;
    banner.className = "expiry-banner danger";
    banner.textContent = t("crExpiredSuspended");
    return;
  }

  if (userData.commercialRegisterExpiry) {
    const expiryDate = userData.commercialRegisterExpiry?.toDate
      ? userData.commercialRegisterExpiry.toDate()
      : new Date(userData.commercialRegisterExpiry);

    if (!Number.isNaN(expiryDate.getTime())) {
      const diffMs = expiryDate.setHours(23, 59, 59, 999) - Date.now();
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (daysLeft < 0) {
        state.isAccountSuspended = true;
        banner.className = "expiry-banner danger";
        banner.textContent = t("crExpiredSuspended");
        return;
      }
      if (daysLeft <= 7) {
        banner.className = "expiry-banner warn";
        banner.textContent = t("crExpiryWarn").replace("{days}", daysLeft);
        const todayKey = `afaq_cr_notif_${user.uid}_${new Date().toISOString().slice(0, 10)}`;
        if (!localStorage.getItem(todayKey)) {
          localStorage.setItem(todayKey, "1");
          sendNotification({
            userId: user.uid,
            type: "cr_expiry_warning",
            titleAr: "تنبيه تجديد السجل التجاري",
            titleEn: "Commercial Register Renewal Notice",
            bodyAr: ar.crExpiryWarn.replace("{days}", daysLeft),
            bodyEn: en.crExpiryWarn.replace("{days}", daysLeft)
          });
        }
        return;
      }
    }
  }

  const sub = getSubscriptionInfo(userData);
  if (sub.needed && sub.status === "expired") {
    banner.className = "expiry-banner warn";
    banner.textContent = t("subStatusExpired");
    return;
  }

  banner.className = "expiry-banner hidden";
  banner.textContent = "";
}

// ===== 8. التحقق من الشهادات (QR / كود) =====
document.getElementById("btnVerifyCert")?.addEventListener("click", () => {
  document.getElementById("certModal")?.classList.remove("hidden");
});

document.getElementById("btnCheckCert")?.addEventListener("click", async () => {
  const code = document.getElementById("certCodeInput").value.trim().toUpperCase();
  const resultEl = document.getElementById("certResult");
  if (!code) return;

  resultEl.classList.remove("hidden");
  resultEl.textContent = "...";

  try {
    const snap = await getDoc(doc(db, "certificates", code));
    if (snap.exists()) {
      const c = snap.data();
      resultEl.innerHTML = `
        <strong style="color:var(--success)">${t("certValid")}</strong><br/>
        <b>${escapeHtml(c.studentNameEn || c.studentName || "")}</b><br/>
        ${escapeHtml(c.courseTitleEn || c.courseTitle || "")} — ${escapeHtml(c.issueDate || "")}
      `;
    } else {
      resultEl.innerHTML = `<strong style="color:var(--danger)">${t("certNotFound")}</strong>`;
    }
  } catch (err) {
    resultEl.textContent = err.message;
  }
});

// ===== 9. نظام الدخول وإنشاء الحساب =====
const authModal = document.getElementById("authModal");

function updateAuthModalLabels() {
  document.getElementById("authName")?.classList.toggle("hidden", !state.isRegisterMode);
  document.getElementById("authRole")?.classList.toggle("hidden", !state.isRegisterMode);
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
    document.getElementById(btn.dataset.close)?.classList.add("hidden");
  });
});

document.getElementById("toggleAuthMode")?.addEventListener("click", (e) => {
  e.preventDefault();
  state.isRegisterMode = !state.isRegisterMode;
  updateAuthModalLabels();
});

document.getElementById("btnGoogleLogin")?.addEventListener("click", async () => {
  const errEl = document.getElementById("authError");
  errEl.classList.add("hidden");
  try {
    await signInWithPopup(auth, googleProvider);
    authModal.classList.add("hidden");
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove("hidden");
  }
});

document.getElementById("emailAuthForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const pass = document.getElementById("authPassword").value;
  const name = document.getElementById("authName").value.trim();
  const chosenRole = document.getElementById("authRole").value;
  const errEl = document.getElementById("authError");
  errEl.classList.add("hidden");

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
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove("hidden");
  }
});

// ===== 10. إنشاء وجلب ملف المستخدم وعرض كارت الحساب =====
async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const newUser = {
      name: state.pendingName || user.displayName || user.email.split("@")[0],
      email: user.email.toLowerCase(),
      role: state.pendingRole || "seeker",
      balanceEGP: 0,
      isModerator: false,
      verified: false,
      afaqCertificates: [],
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
    seeker: t("roleSeeker"),
    company: t("roleCompany"),
    agency: t("roleAgency"),
    tourism: t("roleTourism"),
    service: t("roleService"),
    trainer: t("roleTrainer"),
    center: isAr ? "مركز تدريب / كورسات / أكاديمية" : "Training Center / Academy"
  };
  return roles[userData?.role] || t("roleSeeker");
}

function renderAccountView() {
  const box = document.getElementById("accountContainer");
  if (!box) return;

  if (!state.user || !state.userData) {
    box.innerHTML = `
      <div class="empty-state">
        <p style="margin-bottom:14px">${t("loginPrompt")}</p>
        <button id="btnOpenAuthFromAccount" class="btn-primary">${t("login")}</button>
      </div>
    `;
    document.getElementById("btnOpenAuthFromAccount")?.addEventListener("click", () => {
      authModal?.classList.remove("hidden");
    });
    return;
  }

  const isAdmin = isSuperAdminUser(state.user);
  const isVerified = isAdmin || Boolean(state.userData.verified);
  const roleLabel = getRoleLabel(state.user, state.userData);
  const blueCheck = isVerified ? `<span class="blue-check">✓</span>` : "";
  const sub = getSubscriptionInfo(state.userData);

  const statusTag = state.isAccountSuspended
    ? `<span style="color:var(--danger);font-weight:700">${t("accountSuspended")}</span>`
    : isVerified
      ? `<span class="verified-pill">✓ ${t("accountVerified")}</span>`
      : `<span class="muted-xs">${t("accountUnverified")}</span>`;

  let subBadge = "";
  if (sub.needed) {
    if (sub.status === "trial") subBadge = `<span class="status-badge status-pending">${t("subStatusTrial")} (${sub.daysLeft})</span>`;
    else if (sub.status === "active") subBadge = `<span class="status-badge status-approved">${t("subStatusActive")} (${sub.daysLeft})</span>`;
    else if (sub.status === "expired") subBadge = `<span class="status-badge status-rejected">${t("subStatusExpired")}</span>`;
    else subBadge = `<span class="status-badge status-pending">${t("subStatusPending")}</span>`;
  }

  box.innerHTML = `
    <div class="agency-name-row" style="margin-bottom:6px">
      <h2 style="color:var(--navy)">${escapeHtml(state.userData.name)}</h2>
      ${blueCheck}
    </div>
    <p class="muted-sm">${escapeHtml(state.user.email)} • <b>${roleLabel}</b></p>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      ${statusTag}
      ${subBadge}
    </div>
    <div class="wallet-box">
      <span>${t("walletBalance")}</span>
      <span class="wallet-amount">${state.userData.balanceEGP || 0} ${t("egp")}</span>
    </div>
    <button id="btnLogout" class="btn-danger">${t("logout")}</button>
  `;

  document.getElementById("btnLogout")?.addEventListener("click", async () => {
    await signOut(auth);
    showToast(t("logout"));
  });
}

onAuthStateChanged(auth, async (user) => {
  state.user = user;
  const headerBtn = document.getElementById("btnAuthHeader");

  if (user) {
    try {
      state.userData = await ensureUserDoc(user);
    } catch (err) {
      console.error("ensureUserDoc error:", err);
      state.userData = { name: user.displayName || user.email.split("@")[0], email: user.email, role: "seeker", balanceEGP: 0 };
    }
    if (headerBtn) headerBtn.textContent = (state.userData.name || "U").slice(0, 10);
    await checkCommercialRegisterExpiry(user, state.userData);
    startNotificationsListener(user);
  } else {
    state.userData = null;
    state.isAccountSuspended = false;
    if (headerBtn) headerBtn.textContent = t("login");
    checkCommercialRegisterExpiry(null, null);
    stopNotificationsListener();
  }

  renderAccountView();
  try {
    initStep3();
  } catch (err) {
    console.error("initStep3 error:", err);
  }
});

// تشغيل التطبيق
applyLanguage();
