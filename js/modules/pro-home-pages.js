/* ===== Afaq PRO Home (Banners + Live Lectures Strip + Facebook-Style Official Pages for Agencies/Tourism/Companies/Trainers) ===== */
import { db, auth, SUPER_ADMIN_EMAIL } from "../config/firebase.js";
import {
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  increment,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const ENTITY_ROLES = {
  agency: { label: "مكتب إلحاق عمالة", icon: "✈️", color: "#1D4ED8" },
  tourism: { label: "شركة سياحة وتأشيرات", icon: "🌍", color: "#0D9488" },
  company: { label: "شركة توظيف وأعمال", icon: "🏢", color: "#4F46E5" },
  service: { label: "خدمات سفر وترجمة", icon: "🛂", color: "#B45309" },
  trainer: { label: "مدرب معتمد", icon: "👨‍🏫", color: "#7C3AED" },
  center: { label: "مركز تدريب وأكاديمية", icon: "🎓", color: "#BE123C" }
};

// بنرات افتراضية احترافية جذابة تظهر تلقائياً حتى ترفع بنراتك من لوحة الإدارة
const DEFAULT_BANNERS = [
  {
    id: "def-1",
    badge: "✨ منصة آفاق الموثّقة",
    title: "بوابتك الآمنة لوظائف ومكاتب السفر المعتمدة",
    subtitle: "تصفّح صفحات مكاتب إلحاق العمالة والشركات الموثّقة وتابع منشوراتهم وفرصهم الحقيقية يومياً.",
    ctaText: "تصفّح الصفحات الرسمية ←",
    targetTab: "entities",
    gradient: "linear-gradient(135deg, #091A32 0%, #1E3A8A 55%, #D4AF37 145%)"
  },
  {
    id: "def-2",
    badge: "🎥 قاعة محاضرات لايف (بنظام Zoom)",
    title: "كورسات وتدريبات معتمدة بجدول محاضرات كامل",
    subtitle: "احضر المحاضرات مباشرة بالصوت والفيديو والبرزنتيشن المتزامن واحصل على شهادة آفاق بـ QR.",
    ctaText: "استكشف الكورسات واللايف ←",
    targetTab: "courses",
    gradient: "linear-gradient(135deg, #1E1B4B 0%, #5B21B6 58%, #0EA5E9 145%)"
  },
  {
    id: "def-3",
    badge: "✈️ سياحة • تأشيرات • عمالة بالخارج",
    title: "تعامل بثقة مع جهات مُراجعة ومُقيّمة من العملاء",
    subtitle: "اطّلع على التقييمات الحقيقية، الدول المتاحة، وخدمات كل مكتب قبل أي خطوة.",
    ctaText: "تصفح الوظائف والفرص ←",
    targetTab: "jobs",
    gradient: "linear-gradient(135deg, #064E3B 0%, #0F766E 55%, #D4AF37 145%)"
  },
  {
    id: "def-4",
    badge: "🛡️ تحقق فوري بدون تسجيل دخول",
    title: "افحص أي شهادة آفاق بالكاميرا أو كود QR في ثانية",
    subtitle: "نظام توثيق إلكتروني يحمي المتدربين والشركات من الشهادات الوهمية.",
    ctaText: "افتح ماسح QR الآن ←",
    targetTab: "qr",
    gradient: "linear-gradient(135deg, #0B1F3A 0%, #334155 55%, #B45309 145%)"
  }
];

let bannerSlideTimer = null;
let cachedEntities = [];
let lastPageSource = "home"; // home | directory

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toast(msg) {
  if (window.AfaqUX?.showToast) return window.AfaqUX.showToast(msg);
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__proHomeToast);
  window.__proHomeToast = setTimeout(() => el.classList.add("hidden"), 2400);
}

function toMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  const d = Date.parse(ts);
  return Number.isNaN(d) ? 0 : d;
}

function fmtDate(ts) {
  const ms = toMs(ts);
  if (!ms) return "الآن";
  try {
    return new Date(ms).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
  } catch (_) {
    return new Date(ms).toLocaleString();
  }
}

function compressPostImage(file, maxW = 1000, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function showLightbox(title, imgSrc) {
  const lb = document.getElementById("afaqLightboxModal");
  const lbT = document.getElementById("afaqLightboxTitle");
  const lbB = document.getElementById("afaqLightboxBody");
  if (!lb || !lbB) return;
  if (lbT) lbT.textContent = title || "معاينة الصورة";
  lbB.innerHTML = `<img src="${esc(imgSrc)}" style="max-width:100%;max-height:76vh;border-radius:12px" />`;
  lb.classList.remove("hidden");
}

function switchToSection(sectionId) {
  document.querySelectorAll(".tab-view").forEach((s) => s.classList.remove("active"));
  document.getElementById(sectionId)?.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleBannerTarget(target) {
  if (target === "qr") {
    document.getElementById("btnVerifyCert")?.click();
    return;
  }
  if (target === "entities" || target === "agencies" || target === "tourism") {
    openEntitiesDirectory(target === "tourism" ? "tourism" : target === "agencies" ? "agency" : "all");
    return;
  }
  if (target === "courses") {
    const courseBtn = document.querySelector('[data-tile="courses"], [data-category="courses"], [data-section="courses"]');
    if (courseBtn) {
      courseBtn.click();
      return;
    }
    openEntitiesDirectory("trainer");
    return;
  }
  const nav = document.querySelector(`.bottom-nav .nav-item[data-tab="${target}"]`);
  if (nav) nav.click();
}

// ===== 1. تحميل وعرض شريط الطوارئ + سلايدر البنرات + المحاضرات اللايف + الصفحات الرسمية =====
export async function refreshHomeWidgets() {
  const homeTab = document.getElementById("tab-home");
  if (!homeTab) return;

  let topWrap = document.getElementById("afaqProHomeTop");
  if (!topWrap) {
    topWrap = document.createElement("div");
    topWrap.id = "afaqProHomeTop";
    homeTab.prepend(topWrap);
  }

  let bottomWrap = document.getElementById("afaqProHomeEntities");
  const footer = document.getElementById("afaqHomeFooter");
  if (!bottomWrap) {
    bottomWrap = document.createElement("div");
    bottomWrap.id = "afaqProHomeEntities";
    if (footer) homeTab.insertBefore(bottomWrap, footer);
    else homeTab.appendChild(bottomWrap);
  }

  // جلب البيانات بالتوازي بدون أخطاء Index
  const [settingsSnap, bannersSnap, liveSnap, usersSnap] = await Promise.all([
    getDoc(doc(db, "app_settings", "global")).catch(() => null),
    getDocs(collection(db, "banners")).catch(() => null),
    getDocs(collection(db, "live_sessions")).catch(() => null),
    getDocs(collection(db, "users")).catch(() => null)
  ]);

  // أ) شريط الإعلان العاجل من الإدارة
  const settings = settingsSnap?.exists() ? settingsSnap.data() : {};
  const urgentHtml = settings.urgentBannerActive && settings.urgentBannerText
    ? `<div style="background:linear-gradient(90deg,#991B1B,#DC2626);color:#fff;padding:9px 13px;border-radius:12px;font-size:12.5px;font-weight:800;margin-bottom:10px;display:flex;align-items:center;gap:7px;box-shadow:0 4px 12px rgba(220,38,38,0.22)">
         <span>📢</span><span>${esc(settings.urgentBannerText)}</span>
       </div>`
    : "";

  // ب) البنرات المصوّرة (المضافة من الإدارة + فلترة المنتهي صلاحيته)
  const now = Date.now();
  let banners = [];
  if (bannersSnap) {
    banners = bannersSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((b) => {
        if (b.active === false) return false;
        if (b.expiresAt) {
          const expMs = Date.parse(b.expiresAt + "T23:59:59");
          if (!Number.isNaN(expMs) && expMs < now) return false;
        }
        return true;
      })
      .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
  }
  const finalBanners = banners.length ? banners : DEFAULT_BANNERS;

  // ج) المحاضرات اللايف والمجدولة الآن
  const liveList = liveSnap
    ? liveSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((s) => s.status === "live" || s.status === "scheduled")
        .sort((a, b) => (a.status === "live" ? -1 : 1) - (b.status === "live" ? -1 : 1))
    : [];

  topWrap.innerHTML = `
    ${urgentHtml}
    <div class="afaq-banner-section">
      <div class="afaq-banner-head">
        <span class="afaq-welcome-pill">✨ منصة آفاق الموثّقة للتوظيف والسفر والتدريب</span>
        <button type="button" id="proOpenEntitiesQuick" class="btn-outline btn-sm" style="padding:4px 10px;font-size:11.5px;border-radius:999px">🏢 صفحات المكاتب</button>
      </div>
      <div class="afaq-banner-track" id="afaqBannerTrack">
        ${finalBanners.map((b, idx) => `
          <div class="afaq-banner-slide" data-bn-target="${esc(b.targetTab || "jobs")}" data-bn-idx="${idx}"
               style="${b.imageData ? `background-image:url('${esc(b.imageData)}')` : `background:${b.gradient || DEFAULT_BANNERS[0].gradient}`}">
            <div class="afaq-banner-content">
              <span class="afaq-banner-badge">${esc(b.badge || "✨ منصة آفاق")}</span>
              <h2 class="afaq-banner-title">${esc(b.title || "")}</h2>
              ${b.subtitle ? `<p class="afaq-banner-sub">${esc(b.subtitle)}</p>` : ""}
              <span class="afaq-banner-cta">${esc(b.ctaText || "اكتشف الآن ←")}</span>
            </div>
          </div>
        `).join("")}
      </div>
      <div class="afaq-banner-dots" id="afaqBannerDots">
        ${finalBanners.map((_, i) => `<button type="button" class="afaq-banner-dot ${i === 0 ? "active" : ""}" data-dot="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}
      </div>
    </div>

    ${liveList.length ? `
      <div class="pro-section-head">
        <div class="pro-section-title">🔴 محاضرات لايف ومجدولة (${liveList.length})</div>
      </div>
      <div class="pro-hscroll" style="margin-bottom:12px">
        ${liveList.slice(0, 10).map((s) => `
          <div class="pro-mini-entity" style="flex:0 0 245px;border-color:${s.status === "live" ? "#FCA5A5" : "#FDE68A"};background:${s.status === "live" ? "#FFF5F5" : "#FFFBEB"}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
              <span style="font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:${s.status === "live" ? "#DC2626;color:#fff" : "#D97706;color:#fff"}">
                ${s.status === "live" ? "🔴 لايف الآن" : "🕒 قادمة"}
              </span>
              <span style="font-size:11px;color:#64748B">${esc(s.scheduledDate || "اليوم")} ${esc(s.startTime || "")}</span>
            </div>
            <div style="font-weight:800;font-size:13px;color:#0B1F3A;margin-bottom:2px">${esc(s.courseTitle || "محاضرة آفاق")}</div>
            <div style="font-size:11.5px;color:#475569;margin-bottom:8px">${esc(s.lectureTitle || "")} • ${esc(s.trainerName || "مدرب")}</div>
            <button type="button" class="btn-primary btn-sm full-width" data-join-live="${esc(s.id)}">
              ${s.status === "live" ? "🎥 دخول القاعة الآن" : "🚪 معاينة القاعة والملفات"}
            </button>
          </div>
        `).join("")}
      </div>
    ` : ""}
  `;

  // تشغيل التمرير التلقائي والنقاط للبنرات
  setupBannerCarousel(topWrap, finalBanners.length);

  topWrap.querySelector("#proOpenEntitiesQuick")?.addEventListener("click", () => openEntitiesDirectory("all"));
  topWrap.querySelectorAll(".afaq-banner-slide").forEach((sl) => {
    sl.addEventListener("click", () => handleBannerTarget(sl.dataset.bnTarget));
  });
  topWrap.querySelectorAll("[data-join-live]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
      mod.openLiveClassroom(btn.dataset.joinLive);
    });
  });

  // د) شريط الصفحات الرسمية للمكاتب والشركات والمدربين (نظام فيسبوك)
  cachedEntities = usersSnap
    ? usersSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((u) => ENTITY_ROLES[u.role] && !u.suspended)
        .sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0) || Number(b.ratingAvg || 0) - Number(a.ratingAvg || 0))
    : [];

  bottomWrap.innerHTML = `
    <div class="pro-section-head">
      <div class="pro-section-title">🏢 الصفحات الرسمية للمكاتب والشركات والمدربين</div>
      <button type="button" id="proViewAllEntitiesBtn" class="btn-outline btn-sm" style="padding:4px 10px;font-size:11.5px">عرض الكل (${cachedEntities.length})</button>
    </div>
    ${cachedEntities.length ? `
      <div class="pro-hscroll" style="margin-bottom:14px">
        ${cachedEntities.slice(0, 12).map((ent) => {
          const meta = ENTITY_ROLES[ent.role] || { label: "جهة رسمية", icon: "🏢" };
          const avatarHtml = ent.logoData || ent.photoURL
            ? `<img src="${esc(ent.logoData || ent.photoURL)}" class="pro-mini-logo" alt="${esc(ent.name)}" />`
            : `<div class="pro-mini-logo">${esc((ent.name || "آ").slice(0, 1))}</div>`;
          return `
            <div class="pro-mini-entity" data-open-entity="${esc(ent.id)}">
              <div class="pro-mini-head">
                ${avatarHtml}
                <div style="min-width:0">
                  <div style="font-weight:800;font-size:13px;color:#0B1F3A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${esc(ent.name || "جهة آفاق")} ${ent.verified ? "✅" : ""}
                  </div>
                  <div style="font-size:11px;color:#64748B">${meta.icon} ${meta.label}</div>
                </div>
              </div>
              <div style="font-size:11.5px;color:#475569;margin-bottom:7px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
                ${esc(ent.bio || ent.tagline || "صفحة رسمية على منصة آفاق — تصفح المنشورات والخدمات.")}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;color:#1E3A8A">
                <span>⭐ ${Number(ent.ratingAvg || 5).toFixed(1)}</span>
                <span>فتح الصفحة ←</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    ` : `<div class="card" style="font-size:12.5px;color:#64748B;text-align:center">ستظهر هنا الصفحات الرسمية لمكاتب إلحاق العمالة والسياحة والشركات والمدربين فور تسجيلهم.</div>`}
  `;

  bottomWrap.querySelector("#proViewAllEntitiesBtn")?.addEventListener("click", () => openEntitiesDirectory("all"));
  bottomWrap.querySelectorAll("[data-open-entity]").forEach((card) => {
    card.addEventListener("click", () => {
      lastPageSource = "home";
      openEntityPage(card.dataset.openEntity);
    });
  });
}

function setupBannerCarousel(root, count) {
  clearInterval(bannerSlideTimer);
  const track = root.querySelector("#afaqBannerTrack");
  const dots = Array.from(root.querySelectorAll(".afaq-banner-dot"));
  if (!track || count <= 1) return;

  let current = 0;
  function goTo(idx) {
    current = (idx + count) % count;
    const targetSlide = track.children[current];
    if (targetSlide) {
      targetSlide.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    dots.forEach((d, i) => d.classList.toggle("active", i === current));
  }

  dots.forEach((d) => {
    d.addEventListener("click", () => goTo(Number(d.dataset.dot || 0)));
  });

  bannerSlideTimer = setInterval(() => {
    if (document.getElementById("tab-home")?.classList.contains("active")) {
      goTo(current + 1);
    }
  }, 4800);
}

// ===== 2. دليل الصفحات الرسمية بفلاتر حسب النوع =====
export async function openEntitiesDirectory(initialRole = "all") {
  const sec = document.getElementById("tab-agencies");
  if (!sec) return;
  switchToSection("tab-agencies");

  if (!cachedEntities.length) {
    const snap = await getDocs(collection(db, "users")).catch(() => null);
    if (snap) {
      cachedEntities = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((u) => ENTITY_ROLES[u.role] && !u.suspended);
    }
  }

  let selectedRole = initialRole;
  let searchQ = "";

  sec.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <strong style="font-size:15px;color:#0B1F3A">🏢 الصفحات الرسمية على منصة آفاق</strong>
        <button type="button" class="btn-outline btn-sm fb-cover-back" id="dirBackHome" style="position:static;background:#F1F5F9;color:#0B1F3A;border-color:#CBD5E1">← الرئيسية</button>
      </div>
      <input type="text" id="dirSearchInput" class="input" placeholder="ابحث باسم المكتب، الشركة، المدرب، أو الدولة..." />
      <div class="adm-tabs-wrap" id="dirRoleTabs">
        <button type="button" class="adm-tab-pill ${selectedRole === "all" ? "active" : ""}" data-r="all">الكل</button>
        ${Object.entries(ENTITY_ROLES).map(([k, v]) => `
          <button type="button" class="adm-tab-pill ${selectedRole === k ? "active" : ""}" data-r="${k}">${v.icon} ${v.label}</button>
        `).join("")}
      </div>
      <div id="dirCardsList"></div>
    </div>
  `;

  function drawDir() {
    const list = cachedEntities.filter((e) => {
      if (selectedRole !== "all" && e.role !== selectedRole) return false;
      if (searchQ) {
        const hay = `${e.name || ""} ${e.bio || ""} ${e.city || ""} ${(e.countries || []).join(" ")} ${(e.services || []).join(" ")}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    sec.querySelector("#dirCardsList").innerHTML = list.length
      ? list.map((e) => {
          const meta = ENTITY_ROLES[e.role] || { label: "جهة", icon: "🏢" };
          const logo = e.logoData || e.photoURL
            ? `<img src="${esc(e.logoData || e.photoURL)}" class="pro-mini-logo" />`
            : `<div class="pro-mini-logo">${esc((e.name || "آ").slice(0, 1))}</div>`;
          return `
            <div class="card" style="margin-bottom:9px;cursor:pointer;border:1px solid #E2E8F0" data-dir-open="${esc(e.id)}">
              <div style="display:flex;align-items:center;gap:10px">
                ${logo}
                <div style="flex:1;min-width:0">
                  <div style="font-weight:800;font-size:14px;color:#0B1F3A">${esc(e.name || "صفحة رسمية")} ${e.verified ? "✅" : ""}</div>
                  <div style="font-size:11.5px;color:#64748B">${meta.icon} ${meta.label} ${e.city ? `• 📍 ${esc(e.city)}` : ""}</div>
                </div>
                <span class="btn-primary btn-sm">فتح الصفحة</span>
              </div>
              ${e.bio ? `<div style="font-size:12px;color:#475569;margin-top:7px">${esc(e.bio)}</div>` : ""}
            </div>
          `;
        }).join("")
      : `<div class="muted-sm" style="text-align:center;padding:24px">لا توجد صفحات مطابقة حالياً في هذا التصنيف.</div>`;

    sec.querySelectorAll("[data-dir-open]").forEach((c) => {
      c.addEventListener("click", () => {
        lastPageSource = "directory";
        openEntityPage(c.dataset.dirOpen);
      });
    });
  }

  sec.querySelector("#dirBackHome")?.addEventListener("click", () => {
    document.querySelector('.bottom-nav .nav-item[data-tab="home"]')?.click();
  });
  sec.querySelector("#dirSearchInput")?.addEventListener("input", (e) => {
    searchQ = e.target.value.trim().toLowerCase();
    drawDir();
  });
  sec.querySelectorAll("[data-r]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRole = btn.dataset.r;
      sec.querySelectorAll("[data-r]").forEach((x) => x.classList.toggle("active", x.dataset.r === selectedRole));
      drawDir();
    });
  });

  drawDir();
}

// ===== 3. صفحة المكتب / السياحة / الشركة / المدرب بنظام الفيسبوك =====
export async function openEntityPage(entityUid) {
  const sec = document.getElementById("tab-agencies");
  if (!sec || !entityUid) return;
  switchToSection("tab-agencies");
  sec.innerHTML = `<div class="card" style="text-align:center;padding:30px;color:#64748B">⏳ جاري فتح الصفحة الرسمية...</div>`;

  const [uSnap, postsSnap, reviewsSnap, coursesSnap] = await Promise.all([
    getDoc(doc(db, "users", entityUid)).catch(() => null),
    getDocs(query(collection(db, "entity_posts"), where("entityUid", "==", entityUid))).catch(() => null),
    getDocs(query(collection(db, "entity_reviews"), where("entityUid", "==", entityUid))).catch(() => null),
    getDocs(query(collection(db, "courses"), where("trainerUid", "==", entityUid))).catch(() => null)
  ]);

  if (!uSnap || !uSnap.exists()) {
    sec.innerHTML = `<div class="card" style="text-align:center;color:#DC2626">لم يتم العثور على هذه الصفحة.</div>`;
    return;
  }

  const ent = { id: uSnap.id, ...uSnap.data() };
  const meta = ENTITY_ROLES[ent.role] || { label: "صفحة رسمية", icon: "🏢" };
  const me = auth.currentUser;
  const isOwner = !!me && me.uid === entityUid;
  const isSuper = !!me && (me.email || "").toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  const canManage = isOwner || isSuper;

  let posts = postsSnap ? postsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)) : [];
  let reviews = reviewsSnap ? reviewsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)) : [];
  let courses = coursesSnap
    ? coursesSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((c) => canManage || c.status === "approved").sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt))
    : [];

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + Number(r.stars || 5), 0) / reviews.length).toFixed(1)
    : Number(ent.ratingAvg || 5).toFixed(1);

  const isTrainerType = ent.role === "trainer" || ent.role === "center";
  let activeSubTab = "posts";
  let pendingPostImage = "";

  const coverStyle = ent.coverData
    ? `background-image:url('${esc(ent.coverData)}')`
    : `background:linear-gradient(135deg,#0B1F3A 0%,${meta.color || "#1E3A8A"} 65%,#D4AF37 150%)`;

  const avatarHtml = ent.logoData || ent.photoURL
    ? `<img src="${esc(ent.logoData || ent.photoURL)}" class="fb-avatar-img" alt="${esc(ent.name)}" />`
    : `<div class="fb-avatar-init">${esc((ent.name || "آ").slice(0, 1))}</div>`;

  sec.innerHTML = `
    <div class="fb-page-shell">
      <div class="fb-cover-box" style="${coverStyle}">
        <button type="button" class="fb-cover-back" id="fbBackBtn">← رجوع</button>
        <span class="fb-cover-badge">${meta.icon} ${meta.label}</span>
      </div>

      <div class="fb-profile-body">
        <div class="fb-avatar-row">
          ${avatarHtml}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${ent.phone ? `<a href="tel:${esc(ent.phone)}" class="btn-outline btn-sm" style="text-decoration:none">📞 اتصال</a>` : ""}
            ${ent.whatsapp ? `<a href="https://wa.me/${esc(ent.whatsapp.replace(/[^0-9]/g, ""))}" target="_blank" rel="noopener" class="btn-primary btn-sm" style="text-decoration:none;background:#16A34A">💬 واتساب</a>` : ""}
            ${canManage ? `<button type="button" id="fbEditStudioBtn" class="btn-outline btn-sm">⚙️ تعديل الصفحة</button>` : ""}
          </div>
        </div>

        <div class="fb-page-title">
          <span>${esc(ent.name || "صفحة رسمية")}</span>
          ${ent.verified ? `<span style="font-size:12px;background:#DBEAFE;color:#1D4ED8;padding:2px 8px;border-radius:999px">✅ موثّق رسمياً</span>` : `<span style="font-size:11px;background:#FEF3C7;color:#92400E;padding:2px 8px;border-radius:999px">قيد التوثيق</span>`}
        </div>

        ${ent.tagline || ent.bio ? `<p style="font-size:13px;color:#334155;margin:6px 0;line-height:1.6">${esc(ent.tagline || ent.bio)}</p>` : ""}

        <div class="fb-page-meta">
          <span>⭐ <strong>${avgRating}</strong> (${reviews.length} تقييم)</span>
          <span>📝 <strong>${posts.length}</strong> منشور</span>
          ${ent.city ? `<span>📍 ${esc(ent.city)}</span>` : ""}
          ${ent.licenseNumber ? `<span>📜 ترخيص: ${esc(ent.licenseNumber)}</span>` : ""}
          ${ent.workingHours ? `<span>⏰ ${esc(ent.workingHours)}</span>` : ""}
        </div>
      </div>

      <div class="fb-tabs-bar">
        <button type="button" class="fb-tab-btn active" data-fb-tab="posts">📝 المنشورات</button>
        <button type="button" class="fb-tab-btn" data-fb-tab="about">🛠️ الخدمات</button>
        ${isTrainerType ? `<button type="button" class="fb-tab-btn" data-fb-tab="courses">🎓 الكورسات (${courses.length})</button>` : ""}
        <button type="button" class="fb-tab-btn" data-fb-tab="reviews">⭐ التقييمات</button>
      </div>
    </div>

    <div id="fbTabContent"></div>
  `;

  sec.querySelector("#fbBackBtn")?.addEventListener("click", () => {
    if (lastPageSource === "directory") openEntitiesDirectory("all");
    else document.querySelector('.bottom-nav .nav-item[data-tab="home"]')?.click();
  });

  sec.querySelector("#fbEditStudioBtn")?.addEventListener("click", () => {
    document.querySelector('.bottom-nav .nav-item[data-tab="account"]')?.click();
  });

  function renderSubTab() {
    const box = sec.querySelector("#fbTabContent");
    if (!box) return;

    // 1) تبويب المنشورات (زي الفيسبوك: صندوق النشر للمالك + تايم لاين المنشورات)
    if (activeSubTab === "posts") {
      const composerHtml = canManage ? `
        <div class="fb-composer-card">
          <div class="fb-composer-head">✍️ انشر منشوراً جديداً على صفحتك الرسمية</div>
          <select id="fbPostCat" class="select-input" style="margin-bottom:7px">
            <option value="فرصة عمل / سفر ✈️">فرصة عمل / سفر ✈️</option>
            <option value="عرض سياحة وتأشيرة 🌍">عرض سياحة وتأشيرة 🌍</option>
            <option value="كورس / تدريب جديد 🎓">كورس / تدريب جديد 🎓</option>
            <option value="إعلان رسمي 📢">إعلان رسمي 📢</option>
            <option value="نصيحة ومعلومة 💡">نصيحة ومعلومة 💡</option>
          </select>
          <textarea id="fbPostText" class="input" rows="3" placeholder="اكتب تفاصيل العرض، الوظيفة، الدولة المطلوبة، الشروط، أو التحديث الجديد على صفحتك..."></textarea>
          <img id="fbPostImgPreview" class="fb-post-photo" style="display:none;max-height:160px" />
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px">
            <label class="btn-outline btn-sm" style="cursor:pointer">📷 إرفاق صورة<input type="file" id="fbPostImgFile" accept="image/*" style="display:none" /></label>
            <button type="button" id="fbPublishPostBtn" class="btn-primary btn-sm">نشر على صفحتي 🚀</button>
          </div>
        </div>
      ` : "";

      const postsHtml = posts.length
        ? posts.map((p) => `
            <div class="card" style="margin-bottom:10px;border:1px solid #E2E8F0">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
                <div>
                  <strong style="font-size:13.5px;color:#0B1F3A">${esc(ent.name || "صفحة رسمية")} ${ent.verified ? "✅" : ""}</strong>
                  <div style="font-size:11px;color:#64748B">${fmtDate(p.createdAt)} • <span style="color:#1E3A8A;font-weight:700">${esc(p.category || "منشور")}</span></div>
                </div>
                ${canManage ? `<button type="button" class="btn-danger btn-sm" style="padding:3px 8px;font-size:11px" data-del-post="${esc(p.id)}">حذف</button>` : ""}
              </div>
              <div style="font-size:13.5px;color:#1E293B;line-height:1.7;white-space:pre-line">${esc(p.text || "")}</div>
              ${p.imageData ? `<img src="${esc(p.imageData)}" class="fb-post-photo" data-zoom-img="${esc(p.imageData)}" />` : ""}
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid #F1F5F9">
                <button type="button" class="btn-outline btn-sm" data-like-post="${esc(p.id)}">👍 أعجبني (${Number(p.likesCount || 0)})</button>
                ${ent.whatsapp ? `<a href="https://wa.me/${esc(ent.whatsapp.replace(/[^0-9]/g, ""))}?text=${encodeURIComponent("استفسار بخصوص منشوركم على منصة آفاق: " + (p.text || "").slice(0, 60))}" target="_blank" rel="noopener" class="btn-outline btn-sm" style="text-decoration:none;color:#15803D;border-color:#BBF7D0">💬 تواصل بخصوص المنشور</a>` : ""}
              </div>
            </div>
          `).join("")
        : `<div class="card" style="text-align:center;color:#64748B;padding:22px">لا توجد منشورات على هذه الصفحة بعد.</div>`;

      box.innerHTML = composerHtml + postsHtml;

      box.querySelector("#fbPostImgFile")?.addEventListener("change", async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        pendingPostImage = await compressPostImage(f);
        const prev = box.querySelector("#fbPostImgPreview");
        prev.src = pendingPostImage;
        prev.style.display = "block";
        toast("تم إرفاق الصورة وجاهزة للنشر ✅");
      });

      box.querySelector("#fbPublishPostBtn")?.addEventListener("click", async () => {
        const text = box.querySelector("#fbPostText").value.trim();
        const category = box.querySelector("#fbPostCat").value;
        if (!text && !pendingPostImage) return toast("اكتب محتوى المنشور أو أرفق صورة أولاً");
        const docRef = await addDoc(collection(db, "entity_posts"), {
          entityUid,
          entityName: ent.name || "صفحة رسمية",
          entityRole: ent.role || "",
          category,
          text,
          imageData: pendingPostImage,
          likesCount: 0,
          createdAt: serverTimestamp()
        });
        posts.unshift({
          id: docRef.id,
          entityUid,
          category,
          text,
          imageData: pendingPostImage,
          likesCount: 0,
          createdAt: new Date().toISOString()
        });
        pendingPostImage = "";
        toast("تم نشر المنشور على صفحتك الرسمية ✅");
        renderSubTab();
      });

      box.querySelectorAll("[data-del-post]").forEach((b) => {
        b.addEventListener("click", async () => {
          if (!confirm("حذف هذا المنشور نهائياً؟")) return;
          await deleteDoc(doc(db, "entity_posts", b.dataset.delPost));
          posts = posts.filter((x) => x.id !== b.dataset.delPost);
          toast("تم حذف المنشور");
          renderSubTab();
        });
      });

      box.querySelectorAll("[data-like-post]").forEach((b) => {
        b.addEventListener("click", async () => {
          const pid = b.dataset.likePost;
          if (b.dataset.liked) return;
          b.dataset.liked = "1";
          await updateDoc(doc(db, "entity_posts", pid), { likesCount: increment(1) }).catch(() => {});
          const item = posts.find((x) => x.id === pid);
          if (item) item.likesCount = Number(item.likesCount || 0) + 1;
          b.textContent = `👍 أعجبني (${item ? item.likesCount : 1})`;
        });
      });

      box.querySelectorAll("[data-zoom-img]").forEach((im) => {
        im.addEventListener("click", () => showLightbox(ent.name, im.dataset.zoomImg));
      });
      return;
    }

    // 2) تبويب الخدمات والدول ومعلومات الجهة
    if (activeSubTab === "about") {
      const services = Array.isArray(ent.services) ? ent.services : [];
      const countries = Array.isArray(ent.countries) ? ent.countries : [];
      box.innerHTML = `
        <div class="card">
          <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">ℹ️ نبذة رسمية عن ${esc(ent.name || "الجهة")}</div>
          <p style="font-size:13px;color:#334155;line-height:1.7;margin:0 0 12px">${esc(ent.bio || "لم تتم إضافة نبذة تفصيلية بعد.")}</p>

          <div style="font-weight:800;font-size:13px;color:#0B1F3A;margin-bottom:5px">🛠️ الخدمات والتخصصات:</div>
          <div class="pro-tag-list">
            ${services.length ? services.map((s) => `<span class="pro-tag-chip">${esc(s)}</span>`).join("") : `<span class="muted-sm">لم تُضف خدمات بعد</span>`}
          </div>

          <div style="font-weight:800;font-size:13px;color:#0B1F3A;margin:10px 0 5px">🌍 الدول / نطاق العمل:</div>
          <div class="pro-tag-list">
            ${countries.length ? countries.map((c) => `<span class="pro-tag-chip" style="background:#ECFDF5;color:#065F46;border-color:#A7F3D0">${esc(c)}</span>`).join("") : `<span class="muted-sm">داخل وخارج مصر</span>`}
          </div>

          <div style="margin-top:12px;font-size:12.5px;color:#475569;line-height:1.8;border-top:1px solid #E2E8F0;padding-top:10px">
            ${ent.address ? `<div>📍 <strong>العنوان:</strong> ${esc(ent.address)}</div>` : ""}
            ${ent.workingHours ? `<div>⏰ <strong>مواعيد العمل:</strong> ${esc(ent.workingHours)}</div>` : ""}
            ${ent.licenseNumber ? `<div>📜 <strong>رقم الترخيص / الاعتماد:</strong> ${esc(ent.licenseNumber)}</div>` : ""}
            ${ent.phone ? `<div>📞 <strong>الهاتف:</strong> ${esc(ent.phone)}</div>` : ""}
          </div>
        </div>
      `;
      return;
    }

    // 3) تبويب الكورسات وجدول المحاضرات (للمدربين والمراكز)
    if (activeSubTab === "courses") {
      box.innerHTML = courses.length
        ? courses.map((c) => {
            const sched = Array.isArray(c.schedule) ? c.schedule : [];
            const modeTxt = c.mode === "offline" ? `📍 أوفلاين — ${esc(c.location || "")}` : c.mode === "hybrid" ? `🔄 هجين (لايف + ${esc(c.location || "")})` : "🎥 أونلاين داخل قاعة آفاق اللايف";
            return `
              <div class="card" style="margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong style="font-size:14.5px;color:#0B1F3A">${esc(c.title)}</strong>
                  <span style="font-size:12px;font-weight:800;color:#15803D">${Number(c.price || 0) > 0 ? `${esc(c.price)} ج.م` : "مجاني"}</span>
                </div>
                <div style="font-size:12px;color:#475569;margin:5px 0;line-height:1.65">
                  ${modeTxt}<br/>
                  📅 المدة: ${esc(c.durationLabel || "")} (${esc(c.startDate || "")} ← ${esc(c.endDate || "")})<br/>
                  🗓️ الأيام: <strong>${esc(Array.isArray(c.days) ? c.days.join("، ") : (c.days || "—"))}</strong> • ⏰ ${esc(c.timeFrom || "")} إلى ${esc(c.timeTo || "")}
                </div>
                ${sched.length ? `
                  <div style="background:#F8FAFC;border-radius:10px;padding:8px;margin-top:6px">
                    <div style="font-weight:800;font-size:12px;color:#1E3A8A;margin-bottom:5px">📅 جدول المحاضرات (${sched.length} محاضرة):</div>
                    ${sched.map((lec, idx) => `
                      <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #E2E8F0;font-size:12px">
                        <span>${idx + 1}. ${esc(lec.title || `المحاضرة ${idx + 1}`)} — ${esc(lec.date || "")} (${esc(lec.timeFrom || c.timeFrom || "")})</span>
                        ${c.mode !== "offline" ? `<button type="button" class="btn-primary btn-sm" style="padding:3px 9px;font-size:11px" data-open-course-lec="${esc(c.id)}" data-idx="${idx}">${canManage ? "🔴 ابدأ لايف" : "🎥 دخول"}</button>` : ""}
                      </div>
                    `).join("")}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")
        : `<div class="card" style="text-align:center;color:#64748B;padding:22px">لا توجد كورسات معتمدة منشورة على هذه الصفحة بعد.</div>`;

      box.querySelectorAll("[data-open-course-lec]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const c = courses.find((x) => x.id === btn.dataset.openCourseLec);
          const idx = Number(btn.dataset.idx || 0);
          const lec = c?.schedule?.[idx] || {};
          const sid = lec.sessionId || `course_${c.id}_lec_${idx + 1}`;
          const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
          if (canManage) {
            await mod.launchCourseLiveSession({
              sessionId: sid,
              courseId: c.id,
              courseTitle: c.title,
              lectureTitle: lec.title || `المحاضرة ${idx + 1}`,
              lectureNumber: idx + 1,
              scheduledDate: lec.date || "",
              startTime: lec.timeFrom || c.timeFrom || "",
              endTime: lec.timeTo || c.timeTo || "",
              status: "live"
            });
          } else {
            await mod.openLiveClassroom(sid);
          }
        });
      });
      return;
    }

    // 4) تبويب التقييمات الحقيقية
    if (activeSubTab === "reviews") {
      const canReview = !!me && !isOwner;
      box.innerHTML = `
        ${canReview ? `
          <div class="card" style="border:1.5px solid #FDE68A;background:#FFFBEB">
            <div style="font-weight:800;font-size:13px;color:#92400E;margin-bottom:7px">⭐ أضف تقييمك لتجربتك مع ${esc(ent.name)}</div>
            <select id="fbRevStars" class="select-input">
              <option value="5">⭐⭐⭐⭐⭐ ممتاز (5/5)</option>
              <option value="4">⭐⭐⭐⭐ جيد جداً (4/5)</option>
              <option value="3">⭐⭐⭐ جيد (3/5)</option>
              <option value="2">⭐⭐ مقبول (2/5)</option>
              <option value="1">⭐ سيئ (1/5)</option>
            </select>
            <textarea id="fbRevText" class="input" rows="2" placeholder="اكتب رأيك بكل مصداقية لمساعدة باقي مستخدمي آفاق..."></textarea>
            <button type="button" id="fbRevSaveBtn" class="btn-primary btn-sm full-width">نشر التقييم ✅</button>
          </div>
        ` : ""}
        ${reviews.length ? reviews.map((r) => `
          <div class="card" style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13px">${esc(r.authorName || "عضو آفاق")}</strong>
              <span style="color:#D97706;font-weight:800;font-size:12.5px">${"⭐".repeat(Math.max(1, Math.min(5, Number(r.stars || 5))))}</span>
            </div>
            <div style="font-size:12.5px;color:#334155;margin-top:4px">${esc(r.comment || "")}</div>
            <div style="font-size:10.5px;color:#94A3B8;margin-top:4px">${fmtDate(r.createdAt)}</div>
          </div>
        `).join("") : `<div class="card" style="text-align:center;color:#64748B;padding:20px">لا توجد تقييمات بعد.</div>`}
      `;

      box.querySelector("#fbRevSaveBtn")?.addEventListener("click", async () => {
        const stars = Number(box.querySelector("#fbRevStars").value || 5);
        const comment = box.querySelector("#fbRevText").value.trim();
        if (!comment) return toast("اكتب تعليقك أولاً");
        await addDoc(collection(db, "entity_reviews"), {
          entityUid,
          authorUid: me.uid,
          authorName: me.displayName || (me.email ? me.email.split("@")[0] : "عضو"),
          stars,
          comment,
          createdAt: serverTimestamp()
        });
        reviews.unshift({ authorName: me.displayName || "عضو", stars, comment, createdAt: new Date().toISOString() });
        const newAvg = reviews.reduce((s, r) => s + Number(r.stars || 5), 0) / reviews.length;
        await updateDoc(doc(db, "users", entityUid), { ratingAvg: Number(newAvg.toFixed(1)), ratingCount: reviews.length }).catch(() => {});
        toast("شكراً لك! تم نشر تقييمك ✅");
        renderSubTab();
      });
    }
  }

  sec.querySelectorAll("[data-fb-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSubTab = btn.dataset.fbTab;
      sec.querySelectorAll("[data-fb-tab]").forEach((b) => b.classList.toggle("active", b.dataset.fbTab === activeSubTab));
      renderSubTab();
    });
  });

  renderSubTab();
}

window.AfaqProHome = {
  refreshHomeWidgets,
  openEntityPage,
  openEntitiesDirectory
};

// تشغيل تلقائي عند تحميل الصفحة
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => setTimeout(refreshHomeWidgets, 250));
} else {
  setTimeout(refreshHomeWidgets, 250);
}
