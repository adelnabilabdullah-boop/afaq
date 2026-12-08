/* ===== Afaq Unified RBAC Engine + Shared Admin Tabs (v29: Synced Firebase/Live v29 + RBAC Compat + Cairo Time + Bell Notifications + Offline Media) ===== */
import { db, auth, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=30";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const UNIFIED_ADMIN_PERMS = [
  { id: "live", label: "🔴 المحاضرات اللايف" },
  { id: "courses", label: "🎓 الكورسات والحضور والأوفلاين" },
  { id: "certs", label: "🏅 اعتماد الشهادات QR" },
  { id: "banners", label: "🖼️ البنرات والصور" },
  { id: "support_chat", label: "🎧 شات الدعم والتذاكر" },
  { id: "verify", label: "✅ طلبات التوثيق" },
  { id: "users", label: "👥 الأعضاء والحسابات" },
  { id: "reports", label: "🚩 البلاغات والإنذارات" },
  { id: "wallet", label: "💰 المحفظة والمحاسبة" },
  { id: "manpower", label: "📋 خلاصة طلبات العمالة" },
  { id: "notifs", label: "💱 الرسوم والعملات والإشعارات" }
];

const DEPT_PRESETS = {
  finance: { label: "محاسب (Finance)", perms: ["wallet", "notifs"] },
  hr: { label: "موارد بشرية (HR)", perms: ["manpower", "users", "verify"] },
  academic: { label: "مشرف أكاديمي ومراقبة جودة", perms: ["live", "courses", "certs"] },
  support: { label: "خدمة عملاء ودعم فني", perms: ["support_chat", "reports", "users", "verify"] },
  marketing: { label: "تسويق وبنرات ومحتوى", perms: ["banners", "notifs"] },
  custom: { label: "مخصص (تحديد خانة واحدة أو أكثر)", perms: [] }
};

let cachedAccess = { isSuper: false, isStaff: false, perms: [], dept: "" };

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
  clearTimeout(window.__admToast);
  window.__admToast = setTimeout(() => el.classList.add("hidden"), 2500);
}

function toMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  const d = Date.parse(ts);
  return Number.isNaN(d) ? 0 : d;
}

function parseCairoMs(dateStr, timeStr = "20:00") {
  const d = String(dateStr || "").trim();
  if (!d) return 0;
  const t = /^\d{2}:\d{2}$/.test(String(timeStr || "").trim()) ? String(timeStr).trim() : "20:00";
  const ms = Date.parse(`${d}T${t}:00+02:00`);
  return Number.isNaN(ms) ? 0 : ms;
}

function fmtDate(ts) {
  const ms = toMs(ts);
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  } catch (_) {
    return new Date(ms).toLocaleString();
  }
}

function compressImg(file, maxW = 1050, quality = 0.75) {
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
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function safeGetAll(colName) {
  try {
    const snap = await getDocs(collection(db, colName));
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    rows.sort((a, b) => toMs(b.createdAt || b.updatedAt || b.createdAtMs) - toMs(a.createdAt || a.updatedAt || a.createdAtMs));
    return rows;
  } catch (_) {
    return [];
  }
}

export async function refreshAdminAccess(user = auth.currentUser) {
  if (!user || !user.email) {
    cachedAccess = { isSuper: false, isStaff: false, perms: [], dept: "" };
    return cachedAccess;
  }
  const email = user.email.toLowerCase().trim();
  if (email === SUPER_ADMIN_EMAIL.toLowerCase().trim()) {
    cachedAccess = {
      isSuper: true,
      isStaff: true,
      dept: "المدير العام (Super Admin)",
      perms: [...UNIFIED_ADMIN_PERMS.map((p) => p.id), "staff", "audit"]
    };
    return cachedAccess;
  }
  try {
    const snap = await getDoc(doc(db, "staff_roles", email));
    if (snap.exists() && snap.data().active !== false) {
      const d = snap.data();
      const perms = Array.isArray(d.permissions) ? d.permissions : (Array.isArray(d.perms) ? d.perms : []);
      cachedAccess = {
        isSuper: false,
        isStaff: perms.length > 0,
        dept: d.departmentLabel || d.department || "موظف إدارة",
        perms
      };
      return cachedAccess;
    }
  } catch (_) {}
  cachedAccess = { isSuper: false, isStaff: false, perms: [], dept: "" };
  return cachedAccess;
}

export function canPerm(perm) {
  if (cachedAccess.isSuper) return true;
  if (perm === "staff" || perm === "audit") return false;
  return cachedAccess.perms.includes(perm);
}

export async function logAdminAction(action, target = "", details = "") {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, "admin_audit_logs"), {
      actorUid: user.uid,
      actorEmail: user.email || "",
      actorName: user.displayName || (user.email ? user.email.split("@")[0] : "إدارة"),
      actorRole: cachedAccess.isSuper ? "المدير العام" : (cachedAccess.dept || "موظف"),
      action, target, details,
      createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
  } catch (_) {}
}

window.afaqSaveSupportTicket = async function (ticket) {
  const u = auth.currentUser;
  await addDoc(collection(db, "support_tickets"), {
    ...ticket, uid: u?.uid || "", userEmail: u?.email || "", userName: u?.displayName || "",
    status: "open", createdAt: serverTimestamp(), createdAtMs: Date.now()
  });
  window.AfaqCore?.sendNotification?.({
    userId: "ADMIN",
    type: "support_chat_message",
    titleAr: `📩 تذكرة دعم جديدة #${ticket.ticketId || ""}`,
    titleEn: `New Support Ticket #${ticket.ticketId || ""}`,
    bodyAr: String(ticket.details || "").slice(0, 120),
    bodyEn: String(ticket.details || "").slice(0, 120),
    route: { tab: "account", subTab: "admin", adminTab: "support_chat" }
  });
};

async function syncQueuedTickets() {
  try {
    const raw = localStorage.getItem("afaq_support_tickets_queue");
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list) || !list.length) return;
    for (const t of list) await window.afaqSaveSupportTicket(t);
    localStorage.removeItem("afaq_support_tickets_queue");
  } catch (_) {}
}

// ===== نافذة صور وفيديوهات المحاضرة الأوفلاين + تعيين وتقرير مراقب الجودة =====
function ensureOfflineMediaModal() {
  let m = document.getElementById("afaqOfflineMediaModal");
  if (m) return m;
  m = document.createElement("div");
  m.id = "afaqOfflineMediaModal";
  m.className = "modal hidden";
  m.innerHTML = `
    <div class="modal-box ats-modal-box" style="max-width:740px">
      <div class="modal-header">
        <h3 id="afaqOffMediaTitle">📸 توثيق المحاضرة الأوفلاين ومراقب الجودة</h3>
        <button class="close-modal" id="afaqOffMediaClose">✕</button>
      </div>
      <div id="afaqOffMediaBody" class="ats-modal-body" style="padding:12px"></div>
    </div>
  `;
  m.querySelector("#afaqOffMediaClose").addEventListener("click", () => m.classList.add("hidden"));
  document.body.appendChild(m);
  return m;
}

export async function openOfflineMediaAndObserverModal(courseId, courseTitle = "كورس أوفلاين", options = {}) {
  const m = ensureOfflineMediaModal();
  const titleEl = m.querySelector("#afaqOffMediaTitle");
  const body = m.querySelector("#afaqOffMediaBody");
  if (titleEl) titleEl.textContent = `📸 توثيق الأوفلاين ومراقب الجودة: ${courseTitle}`;
  body.innerHTML = `<div class="muted-sm" style="text-align:center;padding:24px">⏳ جاري تحميل صور وفيديوهات القاعة وتقرير المراقبة...</div>`;
  m.classList.remove("hidden");

  const user = auth.currentUser;
  const isAdmin = Boolean(options.isAdmin || cachedAccess.isSuper || canPerm("courses"));

  const [courseSnap, mediaSnap] = await Promise.all([
    getDoc(doc(db, "home_posts", courseId)).catch(() => null),
    getDocs(collection(db, "home_posts", courseId, "offline_media")).catch(() => null)
  ]);

  const course = courseSnap?.exists() ? { id: courseSnap.id, ...courseSnap.data() } : { id: courseId };
  const isOwner = Boolean(user && course.trainerId === user.uid);
  const canUpload = isOwner || isAdmin;
  const mediaList = mediaSnap
    ? mediaSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => toMs(b.createdAt || b.createdAtMs) - toMs(a.createdAt || a.createdAtMs))
    : [];
  const obs = course.offlineObserverReport || {};

  body.innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:10px;border-inline-start:4px solid #0B1F3A">
      <strong>🛡️ شرط الرقابة الميدانية لمنصة آفاق:</strong><br/>
      ${course.offlineObserverAgreed !== false
        ? "✅ المركز/الأكاديمية موافق رسمياً على حق إدارة آفاق أو <b>مراقب جودة مفوّض من طرفها</b> في حضور المحاضرات الأوفلاين (معلنة أو مفاجئة) بدون أي اعتراض."
        : "⚠️ لم يُسجّل الإقرار الكتابي للمراقب على هذا الكورس القديم."}
      ${course.location ? `<br/>📍 <b>موقع القاعة:</b> ${esc(course.location)}` : ""}
    </div>

    ${canUpload ? `
      <div class="section-card" style="margin-top:0;margin-bottom:12px;border:1.5px solid #1E3A8A">
        <div class="section-title" style="font-size:14px">📷 رفع صور وفيديوهات من داخل المحاضرة الأوفلاين</div>
        <p class="muted-xs" style="margin-bottom:8px">صوّر القاعة والبنر والحضور بالكاميرا مباشرة أو اختار من جهازك ليصل فوراً لإدارة آفاق.</p>
        <input type="text" id="offMediaCaption" class="input" placeholder="وصف الصورة أو الفيديو (مثلاً: المحاضرة الأولى + بنر آفاق في القاعة)" />
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:9px">
          <label class="btn-primary btn-sm" style="cursor:pointer;flex:1;text-align:center">📷 تصوير بالكاميرا الآن<input type="file" id="offCamPhotoInp" accept="image/*" capture="environment" style="display:none" /></label>
          <label class="btn-outline btn-sm" style="cursor:pointer;flex:1;text-align:center">🖼️ رفع صور من الجهاز<input type="file" id="offGalleryPhotoInp" accept="image/*" multiple style="display:none" /></label>
        </div>
        <div style="border-top:1px dashed #CBD5E1;padding-top:9px;margin-top:4px">
          <div style="font-weight:800;font-size:12.5px;color:#0B1F3A;margin-bottom:5px">🎥 إرفاق فيديو من المحاضرة الأوفلاين:</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <input type="url" id="offVideoUrlInp" class="input" dir="ltr" style="margin:0;flex:1;min-width:180px" placeholder="رابط فيديو (Google Drive / YouTube / Facebook)..." />
            <button type="button" id="offAddVideoUrlBtn" class="btn-gold btn-sm">إرسال رابط الفيديو</button>
          </div>
        </div>
      </div>
    ` : ""}

    ${isAdmin ? `
      <div class="section-card" style="margin-top:0;margin-bottom:12px;border:1.5px solid #D4AF37;background:#FFFDF7">
        <div class="section-title" style="font-size:14px;color:#92400E">🕵️ تعيين مراقب جودة لحضور المحاضرة الأوفلاين (إدارة فقط)</div>
        <div class="form-row">
          <input type="text" id="obsName" class="input" placeholder="اسم المراقب المفوّض من طرفك" value="${esc(obs.observerName || "")}" />
          <input type="tel" id="obsPhone" class="input" placeholder="رقم هاتف المراقب" value="${esc(obs.observerPhone || "")}" />
        </div>
        <div class="form-row">
          <input type="date" id="obsDate" class="input" value="${esc(obs.visitDate || "")}" />
          <select id="obsType" class="select-input">
            <option value="surprise" ${obs.visitType !== "announced" ? "selected" : ""}>🕵️ زيارة مفاجئة (بدون إخطار)</option>
            <option value="announced" ${obs.visitType === "announced" ? "selected" : ""}>📅 زيارة معلنة للمركز</option>
          </select>
        </div>
        <select id="obsStatus" class="select-input">
          <option value="scheduled" ${obs.status === "scheduled" ? "selected" : ""}>🕒 مجدولة — لم تتم الزيارة بعد</option>
          <option value="passed" ${obs.status === "passed" ? "selected" : ""}>✅ تمت الزيارة — القاعة والبنر والحضور مطابقون</option>
          <option value="issues" ${obs.status === "issues" ? "selected" : ""}>⚠️ تمت الزيارة — توجد ملاحظات / مخالفة</option>
        </select>
        <textarea id="obsNotes" class="textarea" rows="2" placeholder="تقرير وملاحظات المراقب الميداني...">${esc(obs.notes || "")}</textarea>
        <button type="button" id="btnSaveObserverReport" class="btn-primary btn-sm full-width">حفظ بيانات المراقب وتقرير الزيارة ✅</button>
      </div>
    ` : (obs.visitType === "announced" && obs.visitDate ? `
      <div class="note-box" style="background:#EFF6FF;border-color:#93C5FD;margin-bottom:10px">
        🕵️ <b>إشعار زيارة رقابية معلنة:</b> سيحضر مراقب جودة من منصة آفاق بتاريخ <b>${esc(obs.visitDate)}</b>.
      </div>
    ` : "")}

    <div style="font-weight:800;font-size:13.5px;color:#0B1F3A;margin-bottom:8px">📂 صور وفيديوهات المحاضرة الأوفلاين (${mediaList.length})</div>
    ${mediaList.length ? `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:9px">
        ${mediaList.map((item) => `
          <div style="border:1px solid #E2E8F0;border-radius:11px;padding:7px;background:#fff">
            ${item.mediaType === "video_url"
              ? `<div style="height:105px;border-radius:8px;background:#0B1F3A;color:#FDE68A;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6px">
                   <div style="font-size:24px">🎥</div>
                   <a href="${esc(item.url)}" target="_blank" rel="noopener" class="btn-gold btn-sm" style="margin-top:5px;text-decoration:none;font-size:11px">تشغيل الفيديو</a>
                 </div>`
              : `<img src="${esc(item.imageData)}" data-off-zoom="${esc(item.imageData)}" style="width:100%;height:105px;object-fit:cover;border-radius:8px;cursor:pointer" />`}
            <div style="font-size:11.5px;font-weight:700;color:#0B1F3A;margin-top:5px">${esc(item.caption || "توثيق محاضرة")}</div>
            <div style="font-size:10px;color:#64748B">${esc(item.uploadedByName || "")} • ${fmtDate(item.createdAt || item.createdAtMs)}</div>
            ${canUpload ? `<button type="button" class="btn-danger-outline btn-sm" style="width:100%;margin-top:5px;font-size:10.5px;padding:3px" data-del-off-media="${esc(item.id)}">حذف</button>` : ""}
          </div>
        `).join("")}
      </div>
    ` : `<div class="card" style="text-align:center;color:#64748B;font-size:12.5px">لم تُرفع صور أو فيديوهات من المحاضرة الأوفلاين بعد.</div>`}
  `;

  async function handlePhotoFiles(files) {
    if (!files || !files.length) return;
    const caption = body.querySelector("#offMediaCaption")?.value.trim() || "صورة من المحاضرة الأوفلاين";
    toast(`جاري ضغط ورفع ${files.length} صورة لإدارة آفاق...`);
    for (const f of files) {
      try {
        const imageData = await compressImg(f, 980, 0.72);
        await addDoc(collection(db, "home_posts", courseId, "offline_media"), {
          mediaType: "photo", imageData, caption,
          uploadedByUid: user?.uid || "", uploadedByName: user?.displayName || user?.email || "المركز/الأكاديمية",
          createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
      } catch (_) {}
    }
    await updateDoc(doc(db, "home_posts", courseId), { offlineMediaCount: mediaList.length + files.length, lastOfflineMediaAtMs: Date.now() }).catch(() => {});
    if (!isAdmin) {
      window.AfaqCore?.sendNotification?.({
        userId: "ADMIN", type: "offline_media_uploaded",
        titleAr: `📸 صور محاضرة أوفلاين جديدة (${courseTitle})`,
        titleEn: `New Offline Hall Photos (${courseTitle})`,
        bodyAr: `تم رفع ${files.length} صورة من داخل القاعة (${caption}).`,
        bodyEn: `${files.length} photos uploaded.`,
        route: { tab: "account", subTab: "admin", adminTab: "courses" }
      });
    }
    toast("تم رفع صور المحاضرة الأوفلاين بنجاح ✅");
    openOfflineMediaAndObserverModal(courseId, courseTitle, options);
  }

  body.querySelector("#offCamPhotoInp")?.addEventListener("change", (e) => handlePhotoFiles(Array.from(e.target.files || [])));
  body.querySelector("#offGalleryPhotoInp")?.addEventListener("change", (e) => handlePhotoFiles(Array.from(e.target.files || [])));

  body.querySelector("#offAddVideoUrlBtn")?.addEventListener("click", async () => {
    const url = body.querySelector("#offVideoUrlInp")?.value.trim();
    if (!url) return toast("ضع رابط الفيديو أولاً");
    const caption = body.querySelector("#offMediaCaption")?.value.trim() || "فيديو من المحاضرة الأوفلاين";
    await addDoc(collection(db, "home_posts", courseId, "offline_media"), {
      mediaType: "video_url", url, caption,
      uploadedByUid: user?.uid || "", uploadedByName: user?.displayName || user?.email || "المركز/الأكاديمية",
      createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    await updateDoc(doc(db, "home_posts", courseId), { offlineMediaCount: mediaList.length + 1, lastOfflineMediaAtMs: Date.now() }).catch(() => {});
    if (!isAdmin) {
      window.AfaqCore?.sendNotification?.({
        userId: "ADMIN", type: "offline_media_uploaded",
        titleAr: `🎥 فيديو محاضرة أوفلاين (${courseTitle})`,
        titleEn: `New Offline Hall Video (${courseTitle})`,
        bodyAr: `تم إرفاق فيديو من داخل القاعة (${caption}).`,
        bodyEn: caption,
        route: { tab: "account", subTab: "admin", adminTab: "courses" }
      });
    }
    toast("تم إرسال فيديو المحاضرة لإدارة آفاق ✅");
    openOfflineMediaAndObserverModal(courseId, courseTitle, options);
  });

  body.querySelector("#btnSaveObserverReport")?.addEventListener("click", async () => {
    const report = {
      observerName: body.querySelector("#obsName").value.trim(),
      observerPhone: body.querySelector("#obsPhone").value.trim(),
      visitDate: body.querySelector("#obsDate").value,
      visitType: body.querySelector("#obsType").value,
      status: body.querySelector("#obsStatus").value,
      notes: body.querySelector("#obsNotes").value.trim(),
      updatedBy: user?.email || "", updatedAtMs: Date.now()
    };
    await updateDoc(doc(db, "home_posts", courseId), { offlineObserverReport: report });
    await logAdminAction("تحديث تقرير مراقب الأوفلاين", courseTitle, `${report.observerName} (${report.status})`);
    toast("تم حفظ بيانات المراقب وتقرير الزيارة بنجاح ✅");
    openOfflineMediaAndObserverModal(courseId, courseTitle, options);
  });

  body.querySelectorAll("[data-del-off-media]").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!confirm("حذف هذا الملف من المعرض؟")) return;
      await deleteDoc(doc(db, "home_posts", courseId, "offline_media", b.dataset.delOffMedia));
      toast("تم الحذف");
      openOfflineMediaAndObserverModal(courseId, courseTitle, options);
    });
  });

  body.querySelectorAll("[data-off-zoom]").forEach((img) => {
    img.addEventListener("click", () => {
      const lb = document.getElementById("afaqLightboxModal");
      const lbT = document.getElementById("afaqLightboxTitle");
      const lbB = document.getElementById("afaqLightboxBody");
      if (lb && lbB) {
        if (lbT) lbT.textContent = `توثيق أوفلاين — ${courseTitle}`;
        lbB.innerHTML = `<img src="${esc(img.dataset.offZoom)}" style="max-width:100%;max-height:76vh;border-radius:10px" />`;
        lb.classList.remove("hidden");
      }
    });
  });
}

// ===== تبويب المحاضرات اللايف (v29: خاص افتراضياً + Zoom Web للابتوب + توقيت القاهرة) =====
export async function renderUnifiedLiveTab(sub) {
  const sessions = await safeGetAll("live_sessions");
  const liveNow = sessions.filter((s) => s.status === "live" || s.status === "waiting");
  const scheduled = sessions.filter((s) => s.status === "scheduled");
  const ended = sessions.filter((s) => s.status === "ended");

  sub.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #BFDBFE">
      <div class="section-title">🎥 إطلاق أو جدولة بث مباشر من الإدارة</div>
      <input type="text" id="admLiveCourse" class="input" placeholder="اسم الكورس أو الندوة" />
      <input type="text" id="admLiveTitle" class="input" placeholder="عنوان المحاضرة" />
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
        <input type="date" id="admLiveDate" class="input" />
        <input type="time" id="admLiveFrom" class="input" />
        <input type="time" id="admLiveTo" class="input" />
      </div>
      <input type="url" id="admLiveExtUrl" class="input" placeholder="رابط عرض خارجي اختياري (القاعة تعمل داخل المتصفح على الموبايل واللابتوب تلقائياً)" />

      <label class="checkbox-row" style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:8px 10px;margin-bottom:9px;font-size:12px;font-weight:800;color:#0B1F3A">
        <input type="checkbox" id="admLiveIsPublic" />
        <span>📢 إظهار هذا البث للجميع في الصفحة الرئيسية (ندوة عامة مفتوحة) — <span style="font-weight:600;color:#475569">اتركها غير محددة ليبقى خاصاً ولا يظهر للزوار بره</span></span>
      </label>

      <div style="display:flex;gap:7px">
        <button type="button" id="admLaunchLiveNow" class="btn-primary" style="flex:1">🔴 ابدأ البث الآن وادخل القاعة</button>
        <button type="button" id="admScheduleLive" class="btn-outline" style="flex:1">🕒 حفظ كمحاضرة مجدولة</button>
      </div>
    </div>

    <div class="section-card">
      <div class="section-title" style="color:#DC2626">🔴 شغالة أو مفتوحة للانتظار الآن — دخول فوري للإدارة (${liveNow.length})</div>
      ${liveNow.length ? liveNow.map(rowHtml).join("") : `<p class="muted-sm">لا توجد محاضرات لايف مفتوحة حالياً.</p>`}
    </div>

    <div class="section-card">
      <div class="section-title" style="color:#B45309">🕒 محاضرات قادمة ومجدولة (${scheduled.length})</div>
      ${scheduled.length ? scheduled.map(rowHtml).join("") : `<p class="muted-sm">لا توجد محاضرات مجدولة بعد.</p>`}
    </div>

    <div class="section-card">
      <div class="section-title">✅ محاضرات منتهية (${ended.length})</div>
      ${ended.slice(0, 10).map(rowHtml).join("") || `<p class="muted-sm">لا توجد محاضرات منتهية.</p>`}
    </div>
  `;

  function rowHtml(s) {
    const isPub = Boolean(s.isPublic || s.isPublicWebinar);
    return `
      <div class="admin-audit-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
          <div>
            <div style="font-weight:800;font-size:13.5px;color:#0B1F3A">${esc(s.courseTitle || "محاضرة")} — ${esc(s.lectureTitle || "")}</div>
            <div class="muted-xs">
              👤 ${esc(s.trainerName || "مدرب")} • 📅 ${esc(s.scheduledDate || "اليوم")} ${s.startTime ? `⏰ ${esc(s.startTime)} - ${esc(s.endTime || "")}` : ""}
              • <b style="color:${isPub ? "#15803D" : "#475569"}">${isPub ? "📢 ظاهر بالرئيسية (عام)" : "🔒 خاص (مخفي عن العامة)"}</b>
              ${s.status === "waiting" && !s.trainerJoined ? ` • <b style="color:#DC2626">⏳ المدرب لم يدخل بعد</b>` : ""}
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button type="button" class="btn-outline btn-sm" data-enter-live="${esc(s.id)}" data-mode="admin_monitor">👁️ مراقبة</button>
            <button type="button" class="btn-primary btn-sm" data-enter-live="${esc(s.id)}" data-mode="admin_host">🛡️ دخول إدارة</button>
            ${s.status !== "ended" ? `<button type="button" class="btn-outline btn-sm" data-toggle-pub="${esc(s.id)}" data-pub="${isPub ? "1" : "0"}">${isPub ? "🔒 إخفاء عن الرئيسية" : "📢 إظهار بالرئيسية"}</button>` : ""}
            ${s.status !== "ended" ? `<button type="button" class="btn-danger-outline btn-sm" data-end-live="${esc(s.id)}">إنهاء</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  async function createOfficialLive(status) {
    const courseTitle = sub.querySelector("#admLiveCourse").value.trim() || "محاضرة رسمية — منصة آفاق";
    const lectureTitle = sub.querySelector("#admLiveTitle").value.trim() || "بث مباشر";
    const scheduledDate = sub.querySelector("#admLiveDate").value || new Date().toISOString().slice(0, 10);
    const startTime = sub.querySelector("#admLiveFrom").value || "20:00";
    const endTime = sub.querySelector("#admLiveTo").value || "22:00";
    const presentationUrl = sub.querySelector("#admLiveExtUrl").value.trim();
    const isPublic = Boolean(sub.querySelector("#admLiveIsPublic")?.checked);
    const startAtMs = parseCairoMs(scheduledDate, startTime);

    const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=30"));
    if (status === "live") {
      const id = `afaq_live_${Date.now()}`;
      await logAdminAction("إطلاق محاضرة لايف", courseTitle, isPublic ? "ندوة عامة" : "بث خاص");
      await mod.launchCourseLiveSession({
        sessionId: id,
        courseId: "admin_live",
        courseTitle,
        lectureTitle,
        scheduledDate,
        startTime,
        endTime,
        startAtMs,
        presentationUrl,
        isPublic,
        isPublicWebinar: isPublic,
        trainerName: "إدارة منصة آفاق",
        status: "live"
      });
      await updateDoc(doc(db, "live_sessions", id), { isPublic, isPublicWebinar: isPublic }).catch(() => {});
      window.AfaqProHome?.refreshHomeWidgets();
    } else {
      const id = `afaq_sched_${Date.now()}`;
      await setDoc(doc(db, "live_sessions", id), {
        sessionId: id, courseTitle, lectureTitle, scheduledDate, startTime, endTime, startAtMs,
        deckUrl: presentationUrl, deckType: presentationUrl ? "link" : "none",
        isPublic, isPublicWebinar: isPublic,
        trainerId: auth.currentUser.uid, trainerName: "إدارة منصة آفاق",
        status: "scheduled", trainerJoined: false, hardMuteLocked: true,
        createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      await logAdminAction("جدولة محاضرة", courseTitle, `${scheduledDate} ${startTime} (${isPublic ? "عام" : "خاص"})`);
      toast("تمت جدولة المحاضرة بنجاح ✅");
      window.AfaqProHome?.refreshHomeWidgets();
      renderUnifiedLiveTab(sub);
    }
  }

  sub.querySelector("#admLaunchLiveNow")?.addEventListener("click", () => createOfficialLive("live"));
  sub.querySelector("#admScheduleLive")?.addEventListener("click", () => createOfficialLive("scheduled"));

  sub.querySelectorAll("[data-enter-live]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const sid = btn.dataset.enterLive;
      const mode = btn.dataset.mode || "admin_host";
      await logAdminAction("دخول محاضرة لايف", sid, mode === "admin_monitor" ? "مراقبة صامتة" : "تدخل إدارة");
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=30"));
      mod.openLiveClassroom(sid, { mode });
    });
  });

  sub.querySelectorAll("[data-toggle-pub]").forEach((b) => {
    b.addEventListener("click", async () => {
      const nextPub = b.dataset.pub !== "1";
      await updateDoc(doc(db, "live_sessions", b.dataset.togglePub), { isPublic: nextPub, isPublicWebinar: nextPub });
      toast(nextPub ? "تم إظهار البث في الرئيسية للجميع 📢" : "تم إخفاء البث عن الصفحة الرئيسية 🔒");
      window.AfaqProHome?.refreshHomeWidgets();
      renderUnifiedLiveTab(sub);
    });
  });

  sub.querySelectorAll("[data-end-live]").forEach((b) => {
    b.addEventListener("click", async () => {
      await updateDoc(doc(db, "live_sessions", b.dataset.endLive), { status: "ended", endedAt: serverTimestamp(), endedAtMs: Date.now() });
      await logAdminAction("إنهاء محاضرة لايف", b.dataset.endLive);
      toast("تم إنهاء البث ✅");
      window.AfaqProHome?.refreshHomeWidgets();
      renderUnifiedLiveTab(sub);
    });
  });
}

// تبويب البنرات المصوّرة في الرئيسية
export async function renderUnifiedBannersTab(sub) {
  const banners = await safeGetAll("banners");
  let uploadedBase64 = "";

  sub.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #D4AF37">
      <div class="section-title">🖼️ إضافة بنر مصوّر جديد للرئيسية</div>
      <input type="text" id="bnBadge" class="input" placeholder="الشارة (مثلاً: 🔥 عرض حصري / 🎓 كورس معتمد / ✈️ فرص سفر)" />
      <input type="text" id="bnTitle" class="input" placeholder="العنوان الجذاب للبنر" />
      <input type="text" id="bnSub" class="input" placeholder="وصف مختصر يشد المستخدم" />
      <div class="form-row">
        <input type="text" id="bnCta" class="input" value="اكتشف الآن ←" placeholder="نص الزر" />
        <select id="bnTarget" class="select-input">
          <option value="jobs">توجيه إلى: الوظائف</option>
          <option value="courses">توجيه إلى: الكورسات</option>
          <option value="agencies">توجيه إلى: مكاتب إلحاق العمالة</option>
          <option value="tourism">توجيه إلى: السياحة والتأشيرات</option>
          <option value="account">توجيه إلى: حسابي والتوثيق</option>
        </select>
      </div>
      <div class="form-row" style="align-items:center">
        <label class="btn-outline btn-sm" style="text-align:center;cursor:pointer">📷 اختيار صورة من الموبايل<input type="file" id="bnFile" accept="image/*" style="display:none" /></label>
        <input type="date" id="bnExpires" class="input" style="margin:0" title="تاريخ انتهاء البنر تلقائياً (اختياري)" />
      </div>
      <input type="url" id="bnUrl" class="input" placeholder="أو ضع رابط صورة مباشر (اختياري)" />
      <img id="bnPreview" class="adm-banner-preview" style="display:none" />
      <button type="button" id="bnSaveBtn" class="btn-primary full-width">نشر البنر في الصفحة الرئيسية ✅</button>
    </div>

    <div class="section-card">
      <div class="section-title">البنرات الحالية (${banners.length})</div>
      ${banners.length ? banners.map((b) => `
        <div class="admin-audit-card">
          ${b.imageData ? `<img src="${esc(b.imageData)}" class="adm-banner-preview" />` : ""}
          <div style="font-weight:800;font-size:13.5px">${esc(b.title)}</div>
          <div class="muted-xs">${esc(b.subtitle || "")} ${b.expiresAt ? `• ينتهي: ${esc(b.expiresAt)}` : ""}</div>
          <div class="actions-row" style="margin-top:7px">
            <button type="button" class="btn-outline btn-sm" data-toggle-bn="${esc(b.id)}">${b.active === false ? "تفعيل" : "إخفاء مؤقت"}</button>
            <button type="button" class="btn-danger-outline btn-sm" data-del-bn="${esc(b.id)}">حذف</button>
          </div>
        </div>
      `).join("") : `<p class="muted-sm">لا توجد بنرات مضافة بعد — يعرض التطبيق البنرات الافتراضية تلقائياً.</p>`}
    </div>
  `;

  sub.querySelector("#bnFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    uploadedBase64 = await compressImg(f, 1000, 0.74);
    const prev = sub.querySelector("#bnPreview");
    prev.src = uploadedBase64;
    prev.style.display = "block";
    toast("تم تجهيز صورة البنر ✅");
  });

  sub.querySelector("#bnSaveBtn")?.addEventListener("click", async () => {
    const title = sub.querySelector("#bnTitle").value.trim();
    if (!title) return toast("اكتب عنوان البنر أولاً");
    const imageData = uploadedBase64 || sub.querySelector("#bnUrl").value.trim();
    await addDoc(collection(db, "banners"), {
      badge: sub.querySelector("#bnBadge").value.trim() || "✨ منصة آفاق",
      title, subtitle: sub.querySelector("#bnSub").value.trim(),
      ctaText: sub.querySelector("#bnCta").value.trim() || "اكتشف الآن ←",
      targetTab: sub.querySelector("#bnTarget").value,
      expiresAt: sub.querySelector("#bnExpires").value || "",
      imageData, active: true, createdAt: serverTimestamp()
    });
    await logAdminAction("إضافة بنر للرئيسية", title);
    toast("تم نشر البنر في الصفحة الرئيسية ✅");
    window.AfaqProHome?.refreshHomeWidgets();
    renderUnifiedBannersTab(sub);
  });

  sub.querySelectorAll("[data-toggle-bn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const b = banners.find((x) => x.id === btn.dataset.toggleBn);
      await updateDoc(doc(db, "banners", b.id), { active: b.active === false });
      await logAdminAction("تغيير حالة بنر", b.title);
      window.AfaqProHome?.refreshHomeWidgets();
      renderUnifiedBannersTab(sub);
    });
  });

  sub.querySelectorAll("[data-del-bn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("حذف هذا البنر نهائياً؟")) return;
      await deleteDoc(doc(db, "banners", btn.dataset.delBn));
      await logAdminAction("حذف بنر", btn.dataset.delBn);
      toast("تم حذف البنر");
      window.AfaqProHome?.refreshHomeWidgets();
      renderUnifiedBannersTab(sub);
    });
  });
}

// تبويب شات الدعم المباشر وتذاكر AI
export async function renderUnifiedSupportTab(sub) {
  await syncQueuedTickets();
  const [chats, tickets] = await Promise.all([safeGetAll("support_chats"), safeGetAll("support_tickets")]);
  chats.sort((a, b) => (b.unreadByAdmin ? 1 : 0) - (a.unreadByAdmin ? 1 : 0) || toMs(b.updatedAt) - toMs(a.updatedAt));

  sub.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #1E3A8A">
      <div class="section-title">💬 محادثات الشات المباشر مع العملاء داخل التطبيق (${chats.length})</div>
      ${chats.length ? chats.map((c) => `
        <div class="admin-audit-card" style="${c.unreadByAdmin ? "border-color:#EF4444;background:#FEF2F2" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <div style="font-weight:800;font-size:13px;color:#0B1F3A">${c.unreadByAdmin ? "🔴 رسالة جديدة — " : "👤 "}${esc(c.userName || c.userEmail || "عميل آفاق")}</div>
              <div class="muted-xs">${esc(c.lastMessage || "محادثة مفتوحة")} • ${fmtDate(c.updatedAt)}</div>
            </div>
            <button type="button" class="btn-primary btn-sm" data-adm-reply-chat="${esc(c.id)}" data-adm-reply-name="${esc(c.userName || c.userEmail || "عميل")}">💬 رد في الشات الآن</button>
          </div>
        </div>
      `).join("") : `<p class="muted-sm">لا توجد محادثات شات دعم مباشر حتى الآن.</p>`}
    </div>

    <div class="section-card">
      <div class="section-title">📩 تذاكر الدعم الذكي AI والشكاوى (${tickets.length})</div>
      ${tickets.length ? tickets.map((t) => `
        <div class="admin-audit-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>#${esc(t.ticketId || t.id.slice(0, 6))}</strong>
            <span class="status-badge ${t.status === "closed" ? "status-approved" : "status-rejected"}">${t.status === "closed" ? "✓ تم الحل" : "مفتوحة"}</span>
          </div>
          <div class="muted-xs" style="margin:4px 0">📞 التواصل: <b>${esc(t.contact || t.userEmail || "—")}</b> • ${fmtDate(t.createdAt)}</div>
          <div class="note-box" style="margin:5px 0">${esc(t.details || "")}</div>
          ${t.adminReply ? `<div class="admin-audit-ok">رد الإدارة: ${esc(t.adminReply)}</div>` : ""}
          <div class="actions-row" style="margin-top:6px">
            ${t.uid ? `<button type="button" class="btn-outline btn-sm" data-adm-reply-chat="${esc(t.uid)}" data-adm-reply-name="${esc(t.userName || t.contact || "عميل")}">💬 تواصل بالشات</button>` : ""}
            ${t.status !== "closed" ? `<button type="button" class="btn-success btn-sm" data-close-ticket="${esc(t.id)}">✓ تسجيل رد وإغلاق</button>` : ""}
          </div>
        </div>
      `).join("") : `<p class="muted-sm">لا توجد تذاكر دعم مفتوحة حالياً.</p>`}
    </div>
  `;

  sub.querySelectorAll("[data-adm-reply-chat]").forEach((btn) => {
    btn.addEventListener("click", () => window.AfaqStudios?.openSupportChatThread(btn.dataset.admReplyChat, btn.dataset.admReplyName));
  });

  sub.querySelectorAll("[data-close-ticket]").forEach((b) => {
    b.addEventListener("click", async () => {
      const reply = prompt("اكتب الرد أو ملاحظة الحل:");
      if (reply === null) return;
      const ticketObj = tickets.find((x) => x.id === b.dataset.closeTicket);
      await updateDoc(doc(db, "support_tickets", b.dataset.closeTicket), {
        status: "closed", adminReply: reply || "تمت المعالجة والتواصل مع العميل",
        closedBy: auth.currentUser?.email || "", closedAt: serverTimestamp()
      });
      if (ticketObj?.uid) {
        window.AfaqCore?.sendNotification?.({
          userId: ticketObj.uid,
          type: "support_chat_message",
          titleAr: `✅ تم الرد على تذكرتك #${ticketObj.ticketId || ""}`,
          titleEn: `Support Ticket Resolved`,
          bodyAr: reply || "تمت معالجة طلبك من فريق خدمة عملاء آفاق.",
          bodyEn: reply || "Your support ticket has been resolved.",
          route: { tab: "chat", supportUid: ticketObj.uid, supportName: "دعم آفاق" }
        });
      }
      await logAdminAction("إغلاق تذكرة دعم", b.dataset.closeTicket, reply);
      toast("تم إغلاق التذكرة وإشعار العميل ✅");
      renderUnifiedSupportTab(sub);
    });
  });
}

// تبويب الموظفين والصلاحيات بالإيميل (حصري للمدير العام — يحفظ permissions و perms معاً لتوحيد الإشعارات)
export async function renderUnifiedStaffTab(sub) {
  if (!cachedAccess.isSuper) {
    sub.innerHTML = `<div class="section-card" style="color:#DC2626;font-weight:800">⛔ إدارة الموظفين والصلاحيات حصرية للمدير العام فقط.</div>`;
    return;
  }
  const staff = await safeGetAll("staff_roles");

  sub.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #0B1F3A">
      <div class="section-title">👥 إضافة موظف وتحديد صلاحياته بالإيميل</div>
      <p class="muted-xs" style="margin-bottom:8px">اختر قسماً جاهزاً أو علّم على <b>خانة واحدة فقط</b> تظهر للموظف وتصله إشعاراتها فقط عند دخوله بإيميله.</p>
      <input type="text" id="stName" class="input" placeholder="اسم الموظف" />
      <input type="email" id="stEmail" class="input" placeholder="البريد الإلكتروني للموظف" />
      <select id="stDept" class="select-input">
        ${Object.entries(DEPT_PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}
      </select>
      <div class="form-label" style="margin:8px 0 6px">الخانات المسموح للموظف برؤيتها والعمل عليها:</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px">
        ${UNIFIED_ADMIN_PERMS.map((p) => `
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;background:#F8FAFC;padding:7px 8px;border-radius:8px;border:1px solid #E2E8F0">
            <input type="checkbox" class="st-perm-cb" value="${p.id}" ${p.id === "wallet" ? "checked" : ""} />
            <span>${p.label}</span>
          </label>
        `).join("")}
      </div>
      <button type="button" id="stSaveBtn" class="btn-primary full-width">حفظ وتفعيل صلاحية الموظف ✅</button>
    </div>

    <div class="section-card">
      <div class="section-title">فريق عمل إدارة آفاق الحالي (${staff.length})</div>
      ${staff.length ? staff.map((m) => `
        <div class="admin-audit-card" style="${m.active === false ? "border-color:#FCA5A5;background:#FEF2F2" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <strong>${esc(m.name || "موظف")} (${esc(m.departmentLabel || m.department || "")})</strong>
            <span class="status-badge ${m.active === false ? "status-rejected" : "status-approved"}">${m.active === false ? "⛔ موقوف" : "✓ نشط"}</span>
          </div>
          <div class="muted-xs" style="margin:3px 0">📧 ${esc(m.email || m.id)}</div>
          <div style="font-size:11.5px;color:#1E3A8A;margin-bottom:7px">الصلاحيات: ${(m.permissions || m.perms || []).map((p) => UNIFIED_ADMIN_PERMS.find((t) => t.id === p)?.label || p).join(" • ")}</div>
          <div class="actions-row">
            <button type="button" class="btn-outline btn-sm" data-toggle-staff="${esc(m.id)}">${m.active === false ? "تفعيل" : "إيقاف مؤقت"}</button>
            <button type="button" class="btn-danger-outline btn-sm" data-del-staff="${esc(m.id)}">سحب الصلاحية نهائياً</button>
          </div>
        </div>
      `).join("") : `<p class="muted-sm">لم تقم بإضافة موظفين بعد — أنت حالياً المدير العام الوحيد.</p>`}
    </div>
  `;

  sub.querySelector("#stDept")?.addEventListener("change", (e) => {
    const preset = DEPT_PRESETS[e.target.value];
    if (!preset) return;
    sub.querySelectorAll(".st-perm-cb").forEach((cb) => { cb.checked = preset.perms.includes(cb.value); });
  });

  sub.querySelector("#stSaveBtn")?.addEventListener("click", async () => {
    const name = sub.querySelector("#stName").value.trim();
    const email = sub.querySelector("#stEmail").value.trim().toLowerCase();
    const deptKey = sub.querySelector("#stDept").value;
    const perms = Array.from(sub.querySelectorAll(".st-perm-cb:checked")).map((c) => c.value);
    if (!email || !email.includes("@")) return toast("أدخل بريداً إلكترونياً صحيحاً للموظف");
    if (email === SUPER_ADMIN_EMAIL.toLowerCase()) return toast("هذا هو حساب المدير العام بالفعل");
    if (!perms.length) return toast("اختر صلاحية واحدة على الأقل للموظف");

    await setDoc(doc(db, "staff_roles", email), {
      name: name || email.split("@")[0], email, department: deptKey,
      departmentLabel: DEPT_PRESETS[deptKey]?.label || "موظف",
      permissions: perms, perms, active: true,
      updatedBy: auth.currentUser?.email || "", updatedAt: serverTimestamp()
    });
    await logAdminAction("إضافة/تعديل صلاحية موظف", email, perms.join(", "));
    toast("تم تفعيل صلاحية الموظف بنجاح ✅");
    renderUnifiedStaffTab(sub);
  });

  sub.querySelectorAll("[data-toggle-staff]").forEach((b) => {
    b.addEventListener("click", async () => {
      const m = staff.find((x) => x.id === b.dataset.toggleStaff);
      await updateDoc(doc(db, "staff_roles", m.id), { active: m.active === false });
      await logAdminAction("تغيير حالة موظف", m.id);
      renderUnifiedStaffTab(sub);
    });
  });

  sub.querySelectorAll("[data-del-staff]").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!confirm("سحب كل صلاحيات هذا الموظف نهائياً؟")) return;
      await deleteDoc(doc(db, "staff_roles", b.dataset.delStaff));
      await logAdminAction("حذف موظف وسحب صلاحياته", b.dataset.delStaff);
      toast("تم سحب الصلاحية ✅");
      renderUnifiedStaffTab(sub);
    });
  });
}

// تبويب سجل المراقبة (حصري للمدير العام)
export async function renderUnifiedAuditTab(sub) {
  if (!cachedAccess.isSuper) {
    sub.innerHTML = `<div class="section-card" style="color:#DC2626;font-weight:800">⛔ سجل المراقبة حصري للمدير العام فقط.</div>`;
    return;
  }
  const logs = await safeGetAll("admin_audit_logs");
  sub.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">🕵️ سجل مراقبة حركات الموظفين والإدارة (آخر 60 حركة)</div>
      ${logs.length ? logs.slice(0, 60).map((l) => `
        <div style="border-bottom:1px solid #E2E8F0;padding:8px 0;font-size:12.5px">
          <div style="display:flex;justify-content:space-between;gap:6px">
            <strong style="color:#0B1F3A">${esc(l.action)}</strong>
            <span class="muted-xs">${fmtDate(l.createdAt || l.createdAtMs)}</span>
          </div>
          <div class="muted-xs">
            👤 ${esc(l.actorName || "")} (${esc(l.actorRole || "")} • ${esc(l.actorEmail || "")})
            ${l.target ? `• الهدف: <b>${esc(l.target)}</b>` : ""}
            ${l.details ? `<br/>📝 ${esc(l.details)}` : ""}
          </div>
        </div>
      `).join("") : `<p class="muted-sm">لا توجد حركات مسجلة بعد.</p>`}
    </div>
  `;
}

export function jumpToUnifiedAdminPanel() {
  document.querySelector('.bottom-nav .nav-item[data-tab="account"]')?.click();
  setTimeout(() => {
    const tabBtn = document.querySelector('[data-acctab="admin"]');
    if (tabBtn) tabBtn.click();
    else setTimeout(() => document.querySelector('[data-acctab="admin"]')?.click(), 350);
  }, 140);
}

onAuthStateChanged(auth, async (user) => {
  const existingBtn = document.getElementById("btnQuickAdminTop");
  if (!user) {
    cachedAccess = { isSuper: false, isStaff: false, perms: [], dept: "" };
    existingBtn?.remove();
    return;
  }
  const access = await refreshAdminAccess(user);
  if (access.isStaff) {
    syncQueuedTickets();
    if (!existingBtn) {
      const topActions = document.querySelector(".top-actions");
      if (topActions) {
        const btn = document.createElement("button");
        btn.id = "btnQuickAdminTop";
        btn.type = "button";
        btn.className = "icon-btn gold-outline";
        btn.style.cssText = "background:#D4AF37;color:#0B1F3A;font-weight:800;font-size:11.5px;padding:0 10px;border-radius:999px";
        btn.textContent = "🛡️ الإدارة";
        btn.addEventListener("click", jumpToUnifiedAdminPanel);
        topActions.prepend(btn);
      }
    }
    window.dispatchEvent(new CustomEvent("afaq-rbac-ready", { detail: access }));
  } else {
    existingBtn?.remove();
  }
});

window.AfaqRBAC = {
  refresh: refreshAdminAccess,
  get: () => cachedAccess,
  getAccess: () => cachedAccess,
  isSuper: () => cachedAccess.isSuper,
  isStaff: () => cachedAccess.isStaff,
  can: canPerm,
  logAction: logAdminAction,
  jumpToAdmin: jumpToUnifiedAdminPanel
};

window.AfaqAdminTabs = {
  renderLive: renderUnifiedLiveTab,
  renderBanners: renderUnifiedBannersTab,
  renderSupport: renderUnifiedSupportTab,
  renderStaff: renderUnifiedStaffTab,
  renderAudit: renderUnifiedAuditTab
};

window.AfaqOfflineMedia = {
  open: openOfflineMediaAndObserverModal
};

window.AfaqAdmin = {
  getAdminAccess: refreshAdminAccess,
  openAdminModal: jumpToUnifiedAdminPanel,
  logAdminAction
};
