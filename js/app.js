import { auth, db, googleProvider, SUPER_ADMIN_EMAIL } from "./config/firebase.js";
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
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import ar from "./i18n/ar.js";
import en from "./i18n/en.js";

const state = {
  lang: localStorage.getItem("afaq_lang") || "ar",
  user: null,
  userData: null,
  isAccountSuspended: false,
  agencies: [],
  isRegisterMode: false,
  pendingName: ""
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
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 2800);
}

// ===== 1. محرك الترجمة التلقائية للمحتوى (جاهز للبورتفوليو والوظائف والكورسات) =====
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

// إتاحة الأدوات للمراحل الجاية (الخطوة 3 و4 و5)
window.AfaqCore = {
  state,
  t,
  showToast,
  escapeHtml,
  translateText,
  createBilingualText,
  getLocalizedText
};

// ===== 2. نظام اللغة (AR / EN) =====
function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.getElementById("btnLang").textContent = state.lang === "ar" ? "EN" : "عربي";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  updateAuthModalLabels();
  renderAgencies(document.getElementById("agencySearchInput").value);
  checkCommercialRegisterExpiry(state.user, state.userData);
  renderAccountView();
}

document.getElementById("btnLang").addEventListener("click", () => {
  state.lang = state.lang === "ar" ? "en" : "ar";
  localStorage.setItem("afaq_lang", state.lang);
  applyLanguage();
});

// ===== 3. التنقل بين التبويبات =====
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// ===== 4. دليل الشركات وعلامة التوثيق الزرقاء (✓) =====
async function loadAgencies() {
  try {
    const res = await fetch("./data/agencies.json");
    const data = await res.json();
    const map = new Map();

    (data.agencies || []).forEach((a) => {
      const key = a.id || a.license;
      map.set(key, { ...a, verified: Boolean(a.verified) });
    });

    // دمج الشركات الموثّقة أو المضافة من لوحة الإدارة في Firebase
    try {
      const overrideSnap = await getDoc(doc(db, "settings", "agency_overrides"));
      if (overrideSnap.exists()) {
        const items = overrideSnap.data().items || {};
        Object.entries(items).forEach(([key, val]) => {
          if (map.has(key)) {
            map.set(key, { ...map.get(key), ...val });
          } else {
            map.set(key, { id: key, ...val });
          }
        });
      }
    } catch (_) {}

    // ترتيب الشركات الموثّقة بعلامة الصح الزرقاء في الأول
    state.agencies = Array.from(map.values()).sort((a, b) => Number(Boolean(b.verified)) - Number(Boolean(a.verified)));
    renderAgencies("");
  } catch (err) {
    console.error("Failed to load agencies:", err);
  }
}

function renderAgencies(query) {
  const container = document.getElementById("agencyResults");
  const countEl = document.getElementById("agenciesCount");
  const q = (query || "").trim().toLowerCase();

  const filtered = state.agencies.filter((a) => {
    const text = `${a.license || ""} ${a.nameAr || ""} ${a.nameEn || ""} ${a.cityAr || ""} ${a.cityEn || ""}`.toLowerCase();
    return text.includes(q);
  });

  countEl.textContent = `${filtered.length} ${t("companiesCount")}`;

  if (!filtered.length) {
    container.innerHTML = `<p class="muted-sm">${t("noResults")}</p>`;
    return;
  }

  container.innerHTML = filtered
    .map((a) => {
      const name = escapeHtml(state.lang === "ar" ? (a.nameAr || a.nameEn) : (a.nameEn || a.nameAr));
      const city = escapeHtml(state.lang === "ar" ? (a.cityAr || a.cityEn || "") : (a.cityEn || a.cityAr || ""));
      const metaParts = [];
      if (a.license) metaParts.push(`${t("licenseNo")} ${escapeHtml(a.license)}`);
      if (city) metaParts.push(city);

      const blueCheck = a.verified ? `<span class="blue-check" title="${t("verifiedBadge")}">✓</span>` : "";
      const verifiedPill = a.verified ? `<span class="verified-pill">✓ ${t("verifiedBadge")}</span>` : "";

      return `
        <div class="agency-item">
          <div>
            <div class="agency-name-row">
              <span class="agency-name">${name}</span>
              ${blueCheck}
            </div>
            <div class="agency-meta">${metaParts.join(" • ")}</div>
          </div>
          ${verifiedPill}
        </div>
      `;
    })
    .join("");
}

document.getElementById("agencySearchInput").addEventListener("input", (e) => {
  renderAgencies(e.target.value);
});

// ===== 5. متابعة انتهاء السجل التجاري (تنبيه قبل 7 أيام + إيقاف تلقائي عند الانتهاء) =====
async function checkCommercialRegisterExpiry(user, userData) {
  const banner = document.getElementById("expiryBanner");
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

  if (!userData.commercialRegisterExpiry) {
    banner.className = "expiry-banner hidden";
    return;
  }

  const expiryDate = userData.commercialRegisterExpiry?.toDate
    ? userData.commercialRegisterExpiry.toDate()
    : new Date(userData.commercialRegisterExpiry);

  if (Number.isNaN(expiryDate.getTime())) {
    banner.className = "expiry-banner hidden";
    return;
  }

  const now = new Date();
  const diffMs = expiryDate.setHours(23, 59, 59, 999) - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    state.isAccountSuspended = true;
    banner.className = "expiry-banner danger";
    banner.textContent = t("crExpiredSuspended");
  } else if (daysLeft <= 7) {
    banner.className = "expiry-banner warn";
    banner.textContent = t("crExpiryWarn").replace("{days}", daysLeft);

    // تسجيل إشعار واحد فقط يومياً في قاعدة البيانات
    const todayKey = `afaq_cr_notif_${user.uid}_${new Date().toISOString().slice(0, 10)}`;
    if (!localStorage.getItem(todayKey)) {
      localStorage.setItem(todayKey, "1");
      try {
        await addDoc(collection(db, "notifications"), {
          userId: user.uid,
          type: "cr_expiry_warning",
          titleAr: "تنبيه تجديد السجل التجاري",
          titleEn: "Commercial Register Renewal Notice",
          bodyAr: ar.crExpiryWarn.replace("{days}", daysLeft),
          bodyEn: en.crExpiryWarn.replace("{days}", daysLeft),
          read: false,
          createdAt: serverTimestamp()
        });
      } catch (_) {}
    }
  } else {
    banner.className = "expiry-banner hidden";
  }
}

// ===== 6. التحقق من الشهادات (QR / كود بدون تسجيل دخول) =====
document.getElementById("btnVerifyCert").addEventListener("click", () => {
  document.getElementById("certModal").classList.remove("hidden");
});

document.getElementById("btnCheckCert").addEventListener("click", async () => {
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
        <b>${escapeHtml(c.studentNameEn || "")}</b><br/>
        ${escapeHtml(c.courseTitleEn || "")} — ${escapeHtml(c.issueDate || "")}
      `;
    } else {
      resultEl.innerHTML = `<strong style="color:var(--danger)">${t("certNotFound")}</strong>`;
    }
  } catch (err) {
    resultEl.textContent = err.message;
  }
});

// ===== 7. نظام الدخول وإنشاء الحساب (Google & Email) =====
const authModal = document.getElementById("authModal");

function updateAuthModalLabels() {
  document.getElementById("authName").classList.toggle("hidden", !state.isRegisterMode);
  document.getElementById("authModalTitle").textContent = state.isRegisterMode ? t("registerTitle") : t("loginTitle");
  document.getElementById("btnEmailSubmit").textContent = state.isRegisterMode ? t("createAccount") : t("login");
  document.getElementById("authSwitchText").textContent = state.isRegisterMode ? t("hasAccount") : t("noAccount");
  document.getElementById("toggleAuthMode").textContent = state.isRegisterMode ? t("login") : t("createAccount");
}

document.getElementById("btnAuthHeader").addEventListener("click", () => {
  if (state.user) {
    document.querySelector('[data-tab="account"]').click();
  } else {
    authModal.classList.remove("hidden");
  }
});

document.querySelectorAll(".close-modal").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById(btn.dataset.close).classList.add("hidden");
  });
});

document.getElementById("toggleAuthMode").addEventListener("click", (e) => {
  e.preventDefault();
  state.isRegisterMode = !state.isRegisterMode;
  updateAuthModalLabels();
});

document.getElementById("btnGoogleLogin").addEventListener("click", async () => {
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

document.getElementById("emailAuthForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const pass = document.getElementById("authPassword").value;
  const name = document.getElementById("authName").value.trim();
  const errEl = document.getElementById("authError");
  errEl.classList.add("hidden");

  try {
    if (state.isRegisterMode) {
      state.pendingName = name;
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

// ===== 8. إنشاء وجلب حساب المستخدم من Firestore =====
async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const newUser = {
      name: state.pendingName || user.displayName || user.email.split("@")[0],
      email: user.email.toLowerCase(),
      role: "seeker",
      balanceEGP: 0,
      isModerator: false,
      verified: false,
      createdAt: serverTimestamp()
    };
    await setDoc(ref, newUser);
    state.pendingName = "";
    return newUser;
  }
  return snap.data();
}

function getRoleLabel(user, userData) {
  if (user.email.toLowerCase() === SUPER_ADMIN_EMAIL) return t("roleAdmin");
  const roles = {
    seeker: t("roleSeeker"),
    agency: t("roleAgency"),
    trainer: t("roleTrainer"),
    service: t("roleService")
  };
  return roles[userData.role] || t("roleSeeker");
}

function renderAccountView() {
  const box = document.getElementById("accountContainer");
  if (!state.user || !state.userData) {
    box.innerHTML = `
      <div class="empty-state">
        <p style="margin-bottom:14px">${t("loginPrompt")}</p>
        <button id="btnOpenAuthFromAccount" class="btn-primary">${t("login")}</button>
      </div>
    `;
    document.getElementById("btnOpenAuthFromAccount").addEventListener("click", () => {
      authModal.classList.remove("hidden");
    });
    return;
  }

  const roleLabel = getRoleLabel(state.user, state.userData);
  const blueCheck = state.userData.verified ? `<span class="blue-check">✓</span>` : "";
  const statusTag = state.isAccountSuspended
    ? `<span style="color:var(--danger);font-weight:700">${t("accountSuspended")}</span>`
    : state.userData.verified
      ? `<span class="verified-pill">✓ ${t("accountVerified")}</span>`
      : `<span class="muted-xs">${t("accountUnverified")}</span>`;

  box.innerHTML = `
    <div class="agency-name-row" style="margin-bottom:6px">
      <h2 style="color:var(--navy)">${escapeHtml(state.userData.name)}</h2>
      ${blueCheck}
    </div>
    <p class="muted-sm">${escapeHtml(state.user.email)} • <b>${roleLabel}</b></p>
    <div style="margin-bottom:10px">${statusTag}</div>
    <div class="wallet-box">
      <span>${t("walletBalance")}</span>
      <span class="wallet-amount">${state.userData.balanceEGP || 0} ${t("egp")}</span>
    </div>
    <button id="btnLogout" class="btn-danger">${t("logout")}</button>
  `;

  document.getElementById("btnLogout").addEventListener("click", async () => {
    await signOut(auth);
    showToast(t("logout"));
  });
}

onAuthStateChanged(auth, async (user) => {
  state.user = user;
  const headerBtn = document.getElementById("btnAuthHeader");

  if (user) {
    state.userData = await ensureUserDoc(user);
    headerBtn.textContent = (state.userData.name || "U").slice(0, 10);
    await checkCommercialRegisterExpiry(user, state.userData);
  } else {
    state.userData = null;
    state.isAccountSuspended = false;
    headerBtn.textContent = t("login");
    checkCommercialRegisterExpiry(null, null);
  }
  renderAccountView();
});

// تشغيل التطبيق
applyLanguage();
loadAgencies();
