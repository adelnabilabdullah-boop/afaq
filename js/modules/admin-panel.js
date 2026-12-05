/* ===== Afaq Super Admin & Staff RBAC Control Panel (Synced with Live Support Chat) ===== */
import { db, auth, SUPER_ADMIN_EMAIL } from "../config/firebase.js";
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

const ALL_TABS = [
  { id: "overview", label: "📊 الملخص", perm: "overview" },
  { id: "live", label: "🔴 المحاضرات اللايف", perm: "live" },
  { id: "courses", label: "🎓 الكورسات والجدول", perm: "courses" },
  { id: "shortlist", label: "📋 خلاصة طلبات آفاق", perm: "shortlist" },
  { id: "banners", label: "🖼️ البنرات والصور", perm: "banners" },
  { id: "users", label: "✅ التوثيق والأعضاء", perm: "users" },
  { id: "tickets", label: "🎧 الدعم والشات المباشر", perm: "tickets" },
  { id: "finance", label: "💰 المحاسبة والأسعار", perm: "finance" },
  { id: "broadcast", label: "📣 الإشعارات والطوارئ", perm: "broadcast" },
  { id: "staff", label: "👥 الموظفين والصلاحيات", perm: "staff" },
  { id: "audit", label: "🕵️ سجل المراقبة", perm: "audit" }
];

const DEPT_PRESETS = {
  finance: { label: "محاسب (Finance)", perms: ["overview", "finance"] },
  hr: { label: "موارد بشرية (HR)", perms: ["overview", "shortlist", "users"] },
  academic: { label: "مشرف أكاديمي", perms: ["overview", "live", "courses"] },
  support: { label: "خدمة عملاء ودعم فني", perms: ["overview", "tickets", "users"] },
  marketing: { label: "تسويق وبنرات ومحتوى", perms: ["overview", "banners", "broadcast"] },
  custom: { label: "مخصص (تحديد يدوي)", perms: ["overview"] }
};

let cachedAccess = { isSuper: false, isStaff: false, perms: [], dept: "" };
let activeAdminTab = "overview";
let activeHostEl = null;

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

function fmtDate(ts) {
  const ms = toMs(ts);
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  } catch (_) {
    return new Date(ms).toLocaleString();
  }
}

function compressBannerImage(file, maxW = 1000, quality = 0.74) {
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
    rows.sort((a, b) => toMs(b.createdAt || b.updatedAt) - toMs(a.createdAt || a.updatedAt));
    return rows;
  } catch (_) {
    return [];
  }
}

export async function getAdminAccess(user = auth.currentUser) {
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
      perms: ALL_TABS.map((t) => t.perm)
    };
    return cachedAccess;
  }
  try {
    const snap = await getDoc(doc(db, "staff_roles", email));
    if (snap.exists() && snap.data().active !== false) {
      const d = snap.data();
      const perms = Array.isArray(d.permissions) ? d.permissions : [];
      cachedAccess = {
        isSuper: false,
        isStaff: perms.length > 0,
        dept: d.departmentLabel || d.department || "موظف إدارة",
        perms: Array.from(new Set(["overview", ...perms]))
      };
      return cachedAccess;
    }
  } catch (_) {}
  cachedAccess = { isSuper: false, isStaff: false, perms: [], dept: "" };
  return cachedAccess;
}

export function canPerm(perm) {
  return cachedAccess.isSuper || cachedAccess.perms.includes(perm);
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
      action,
      target,
      details,
      createdAt: serverTimestamp()
    });
  } catch (_) {}
}

window.afaqSaveSupportTicket = async function (ticket) {
  const u = auth.currentUser;
  await addDoc(collection(db, "support_tickets"), {
    ...ticket,
    uid: u?.uid || "",
    userEmail: u?.email || "",
    userName: u?.displayName || "",
    status: "open",
    createdAt: serverTimestamp()
  });
};

async function syncQueuedTickets() {
  try {
    const raw = localStorage.getItem("afaq_support_tickets_queue");
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list) || !list.length) return;
    for (const t of list) {
      await window.afaqSaveSupportTicket(t);
    }
    localStorage.removeItem("afaq_support_tickets_queue");
  } catch (_) {}
}

export async function renderAdminPanel(containerEl) {
  if (!containerEl) return;
  activeHostEl = containerEl;
  const access = await getAdminAccess();

  if (!access.isStaff) {
    containerEl.innerHTML = `<div class="card" style="text-align:center;color:#DC2626;font-weight:800">⛔ هذه اللوحة مخصصة لإدارة وفريق عمل منصة آفاق فقط.</div>`;
    return;
  }

  const allowedTabs = ALL_TABS.filter((t) => canPerm(t.perm));
  if (!allowedTabs.some((t) => t.id === activeAdminTab)) {
    activeAdminTab = allowedTabs[0]?.id || "overview";
  }

  containerEl.innerHTML = `
    <div style="background:linear-gradient(135deg,#0B1F3A,#163A6B);color:#fff;border-radius:16px;padding:13px 14px;margin-bottom:12px;border:1px solid rgba(212,175,55,0.45)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <div style="font-size:15.5px;font-weight:800">🛡️ مركز التحكم والإدارة — منصة آفاق</div>
          <div style="font-size:11.5px;color:#FDE68A;margin-top:2px">${esc(access.dept)} • ${esc(auth.currentUser?.email || "")}</div>
        </div>
        <button type="button" id="admRefreshBtn" class="btn-outline btn-sm" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.28)">🔄 تحديث البيانات</button>
      </div>
    </div>

    <div class="adm-tabs-wrap" id="admTabsBar">
      ${allowedTabs.map((t) => `
        <button type="button" class="adm-tab-pill ${t.id === activeAdminTab ? "active" : ""}" data-adm-tab="${t.id}">
          ${t.label}
        </button>
      `).join("")}
    </div>

    <div id="admTabBody">
      <div class="card" style="text-align:center;color:#64748B">جاري تحميل بيانات القسم...</div>
    </div>
  `;

  containerEl.querySelector("#admRefreshBtn")?.addEventListener("click", () => loadActiveTab());
  containerEl.querySelectorAll("[data-adm-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeAdminTab = btn.dataset.admTab;
      containerEl.querySelectorAll("[data-adm-tab]").forEach((b) => b.classList.toggle("active", b.dataset.admTab === activeAdminTab));
      loadActiveTab();
    });
  });

  await loadActiveTab();
}

async function loadActiveTab() {
  const body = activeHostEl?.querySelector("#admTabBody");
  if (!body) return;
  body.innerHTML = `<div class="card" style="text-align:center;color:#64748B;padding:24px">⏳ جاري التحميل...</div>`;

  switch (activeAdminTab) {
    case "overview": return renderOverviewTab(body);
    case "live": return renderLiveTab(body);
    case "courses": return renderCoursesTab(body);
    case "shortlist": return renderShortlistTab(body);
    case "banners": return renderBannersTab(body);
    case "users": return renderUsersTab(body);
    case "tickets": return renderTicketsTab(body);
    case "finance": return renderFinanceTab(body);
    case "broadcast": return renderBroadcastTab(body);
    case "staff": return renderStaffTab(body);
    case "audit": return renderAuditTab(body);
  }
}

async function renderOverviewTab(body) {
  const [live, courses, reqs, users, tickets, chats, banners] = await Promise.all([
    safeGetAll("live_sessions"),
    safeGetAll("courses"),
    safeGetAll("afaq_requests"),
    safeGetAll("users"),
    safeGetAll("support_tickets"),
    safeGetAll("support_chats"),
    safeGetAll("banners")
  ]);

  const liveNow = live.filter((s) => s.status === "live");
  const pendingCourses = courses.filter((c) => c.status === "pending");
  const unreadChats = chats.filter((c) => c.unreadByAdmin);
  const openTickets = tickets.filter((t) => t.status !== "closed");
  const pendingVerify = users.filter((u) => u.verificationStatus === "pending");

  body.innerHTML = `
    <div class="adm-kpi-grid">
      <div class="adm-kpi-card" data-jump="live" style="border-color:#FCA5A5;background:#FEF2F2">
        <div class="adm-kpi-num" style="color:#DC2626">${liveNow.length}</div>
        <div class="adm-kpi-lbl">🔴 لايف الآن</div>
      </div>
      <div class="adm-kpi-card" data-jump="tickets" style="${unreadChats.length ? "border-color:#FCA5A5;background:#FFF5F5" : ""}">
        <div class="adm-kpi-num" style="color:${unreadChats.length ? "#DC2626" : "#0B1F3A"}">${unreadChats.length + openTickets.length}</div>
        <div class="adm-kpi-lbl">🎧 شات وتذاكر الدعم</div>
      </div>
      <div class="adm-kpi-card" data-jump="courses">
        <div class="adm-kpi-num">${pendingCourses.length}</div>
        <div class="adm-kpi-lbl">🎓 كورسات للمراجعة</div>
      </div>
      <div class="adm-kpi-card" data-jump="shortlist">
        <div class="adm-kpi-num">${reqs.length}</div>
        <div class="adm-kpi-lbl">📋 طلبات آفاق</div>
      </div>
      <div class="adm-kpi-card" data-jump="users">
        <div class="adm-kpi-num">${pendingVerify.length}</div>
        <div class="adm-kpi-lbl">✅ طلبات توثيق</div>
      </div>
      <div class="adm-kpi-card" data-jump="banners">
        <div class="adm-kpi-num">${banners.filter((b) => b.active !== false).length}</div>
        <div class="adm-kpi-lbl">🖼️ بنرات نشطة</div>
      </div>
    </div>

    ${unreadChats.length ? `
      <div class="card" style="border:1.5px solid #2563EB;background:#EFF6FF">
        <div style="font-weight:800;color:#1E3A8A;margin-bottom:7px">💬 رسائل دعم فني جديدة من العملاء (${unreadChats.length}):</div>
        ${unreadChats.slice(0, 5).map((ch) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 9px;background:#fff;border-radius:10px;border:1px solid #BFDBFE;margin-bottom:6px">
            <div style="min-width:0">
              <strong style="font-size:12.5px">🔴 ${esc(ch.userName || ch.userEmail || "عميل")}</strong>
              <div style="font-size:11.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px">${esc(ch.lastMessage || "")}</div>
            </div>
            <button type="button" class="btn-primary btn-sm" data-adm-reply-chat="${esc(ch.id)}" data-adm-reply-name="${esc(ch.userName || ch.userEmail || "عميل")}">رد في الشات</button>
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${liveNow.length ? `
      <div class="card" style="border:1.5px solid #EF4444;background:#FFF5F5">
        <div style="font-weight:800;color:#B91C1C;margin-bottom:8px">🔴 محاضرات شغالة لايف الآن — ادخل في ثانية:</div>
        ${liveNow.map((s) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;background:#fff;border-radius:10px;border:1px solid #FECACA;margin-bottom:6px;flex-wrap:wrap">
            <div>
              <div style="font-weight:800;font-size:13px">${esc(s.courseTitle || "محاضرة")} — ${esc(s.lectureTitle || "")}</div>
              <div style="font-size:11.5px;color:#64748B">المحاضر: ${esc(s.trainerName || "مدرب")}</div>
            </div>
            <div style="display:flex;gap:5px">
              <button type="button" class="btn-outline btn-sm" data-enter-live="${esc(s.id)}" data-mode="admin_monitor">👁️ مراقبة</button>
              <button type="button" class="btn-primary btn-sm" data-enter-live="${esc(s.id)}" data-mode="admin_host">🛡️ دخول إدارة</button>
            </div>
          </div>
        `).join("")}
      </div>
    ` : `<div class="card" style="font-size:13px;color:#475569">لا توجد محاضرات لايف في هذه اللحظة. يمكنك جدولة أو إطلاق محاضرة من تبويب <strong>🔴 المحاضرات اللايف</strong>.</div>`}
  `;

  body.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!canPerm(el.dataset.jump)) return;
      activeAdminTab = el.dataset.jump;
      renderAdminPanel(activeHostEl);
    });
  });

  bindReplyChatButtons(body);
  bindLiveEnterButtons(body);
}

function bindReplyChatButtons(root) {
  root.querySelectorAll("[data-adm-reply-chat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uid = btn.dataset.admReplyChat;
      const name = btn.dataset.admReplyName || "عميل";
      if (window.AfaqStudios?.openSupportChatThread) {
        window.AfaqStudios.openSupportChatThread(uid, name);
      } else {
        toast("افتح تبويب الدردشة للتواصل المباشر مع العميل");
      }
    });
  });
}

function bindLiveEnterButtons(root) {
  root.querySelectorAll("[data-enter-live]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const sid = btn.dataset.enterLive;
      const mode = btn.dataset.mode || "admin_host";
      await logAdminAction("دخول محاضرة لايف", sid, mode === "admin_monitor" ? "مراقبة صامتة" : "تدخل إدارة");
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
      mod.openLiveClassroom(sid, { mode });
    });
  });
}

async function renderLiveTab(body) {
  const sessions = await safeGetAll("live_sessions");
  const liveNow = sessions.filter((s) => s.status === "live");
  const scheduled = sessions.filter((s) => s.status === "scheduled");
  const ended = sessions.filter((s) => s.status === "ended");

  body.innerHTML = `
    <div class="card" style="border:1.5px solid #BFDBFE">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">🎥 إطلاق أو جدولة محاضرة رسمية باسم آفاق</div>
      <input type="text" id="admLiveCourse" class="input" placeholder="اسم الكورس أو الورشة" />
      <input type="text" id="admLiveTitle" class="input" placeholder="عنوان المحاضرة" />
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
        <input type="date" id="admLiveDate" class="input" />
        <input type="time" id="admLiveFrom" class="input" />
        <input type="time" id="admLiveTo" class="input" />
      </div>
      <input type="url" id="admLiveExtUrl" class="input" placeholder="رابط Zoom خارجي (اختياري — القاعة تعمل داخل التطبيق تلقائياً)" />
      <div style="display:flex;gap:7px">
        <button type="button" id="admLaunchLiveNow" class="btn-primary" style="flex:1">🔴 ابدأ البث الآن وادخل القاعة</button>
        <button type="button" id="admScheduleLive" class="btn-outline" style="flex:1">🕒 حفظ كمحاضرة مجدولة</button>
      </div>
    </div>

    <div class="card">
      <div style="font-weight:800;color:#DC2626;margin-bottom:8px">🔴 شغالة لايف الآن (${liveNow.length})</div>
      ${liveNow.length ? liveNow.map(renderSessionRow).join("") : `<div class="muted-sm">لا توجد محاضرات مفتوحة حالياً.</div>`}
    </div>

    <div class="card">
      <div style="font-weight:800;color:#B45309;margin-bottom:8px">🕒 محاضرات قادمة ومجدولة (${scheduled.length})</div>
      ${scheduled.length ? scheduled.map(renderSessionRow).join("") : `<div class="muted-sm">لا توجد محاضرات مجدولة بعد.</div>`}
    </div>

    <div class="card">
      <div style="font-weight:800;color:#334155;margin-bottom:8px">✅ محاضرات منتهية (${ended.length})</div>
      ${ended.slice(0, 12).map(renderSessionRow).join("") || `<div class="muted-sm">لا توجد محاضرات منتهية.</div>`}
    </div>
  `;

  function renderSessionRow(s) {
    return `
      <div style="border:1px solid #E2E8F0;border-radius:12px;padding:10px;margin-bottom:8px;background:#F8FAFC">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
          <div>
            <div style="font-weight:800;font-size:13.5px;color:#0B1F3A">${esc(s.courseTitle || "محاضرة")} — ${esc(s.lectureTitle || "")}</div>
            <div style="font-size:11.5px;color:#475569;margin-top:2px">
              👤 ${esc(s.trainerName || "مدرب")} • 📅 ${esc(s.scheduledDate || "اليوم")} ${s.startTime ? `⏰ ${esc(s.startTime)} - ${esc(s.endTime || "")}` : ""}
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            <button type="button" class="btn-outline btn-sm" data-enter-live="${esc(s.id)}" data-mode="admin_monitor">👁️ مراقبة</button>
            <button type="button" class="btn-primary btn-sm" data-enter-live="${esc(s.id)}" data-mode="admin_host">🛡️ دخول القاعة</button>
            ${s.status !== "ended" ? `<button type="button" class="btn-danger btn-sm" data-end-live="${esc(s.id)}">إنهاء</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  async function createOfficialLive(status) {
    const courseTitle = body.querySelector("#admLiveCourse").value.trim() || "محاضرة رسمية — منصة آفاق";
    const lectureTitle = body.querySelector("#admLiveTitle").value.trim() || "بث مباشر";
    const scheduledDate = body.querySelector("#admLiveDate").value || new Date().toISOString().slice(0, 10);
    const startTime = body.querySelector("#admLiveFrom").value || "";
    const endTime = body.querySelector("#admLiveTo").value || "";
    const externalMeetingUrl = body.querySelector("#admLiveExtUrl").value.trim();

    const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
    if (status === "live") {
      await logAdminAction("إطلاق محاضرة لايف", courseTitle, lectureTitle);
      await mod.launchCourseLiveSession({ courseTitle, lectureTitle, scheduledDate, startTime, endTime, externalMeetingUrl, status: "live" });
    } else {
      const id = `afaq_sched_${Date.now()}`;
      await setDoc(doc(db, "live_sessions", id), {
        sessionId: id,
        courseTitle,
        lectureTitle,
        scheduledDate,
        startTime,
        endTime,
        externalMeetingUrl,
        roomKey: `AfaqPlatformRoom_${id}`,
        trainerUid: auth.currentUser.uid,
        trainerName: "إدارة منصة آفاق",
        status: "scheduled",
        chatLocked: false,
        currentSlideIndex: 0,
        createdAt: serverTimestamp()
      });
      await logAdminAction("جدولة محاضرة", courseTitle, `${scheduledDate} ${startTime}`);
      toast("تمت جدولة المحاضرة بنجاح ✅");
      loadActiveTab();
    }
  }

  body.querySelector("#admLaunchLiveNow")?.addEventListener("click", () => createOfficialLive("live"));
  body.querySelector("#admScheduleLive")?.addEventListener("click", () => createOfficialLive("scheduled"));

  bindLiveEnterButtons(body);
  body.querySelectorAll("[data-end-live]").forEach((b) => {
    b.addEventListener("click", async () => {
      await updateDoc(doc(db, "live_sessions", b.dataset.endLive), { status: "ended", endedAt: serverTimestamp() });
      await logAdminAction("إنهاء محاضرة لايف", b.dataset.endLive);
      toast("تم إنهاء البث ✅");
      loadActiveTab();
    });
  });
}

async function renderCoursesTab(body) {
  const courses = await safeGetAll("courses");
  body.innerHTML = `
    <div class="card">
      <div style="font-weight:800;font-size:14px;color:#0B1F3A;margin-bottom:8px">🎓 مراجعة واعتماد الكورسات وجدول المحاضرات (${courses.length})</div>
      <div class="muted-sm" style="margin-bottom:10px">أي كورس توافق عليه ينشر مباشرة بختم وهوية <strong>منصة آفاق</strong> مع كامل جدول مواعيده وقاعاته اللايف.</div>
      ${courses.length ? courses.map((c) => {
        const modeTxt = c.mode === "offline" ? `📍 أوفلاين (${esc(c.location || "غير محدد")})` : c.mode === "hybrid" ? `🔄 هجين (أونلاين + ${esc(c.location || "")})` : "🎥 أونلاين (قاعة آفاق اللايف)";
        const sched = Array.isArray(c.schedule) ? c.schedule : [];
        return `
          <div style="border:1px solid #E2E8F0;border-radius:13px;padding:11px;margin-bottom:10px;background:#fff">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:14px;color:#0B1F3A">${esc(c.title || "كورس بدون عنوان")}</strong>
              <span style="font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:${c.status === "approved" ? "#DCFCE7;color:#166534" : c.status === "rejected" ? "#FEE2E2;color:#991B1B" : "#FEF3C7;color:#92400E"}">
                ${c.status === "approved" ? "✅ منشور باسم آفاق" : c.status === "rejected" ? "❌ مرفوض" : "⏳ بانتظار موافقتك"}
              </span>
            </div>
            <div style="font-size:12px;color:#475569;margin:5px 0;line-height:1.6">
              👤 المدرب/المركز: <strong>${esc(c.trainerName || "مدرب")}</strong> • 💵 السعر: <strong>${esc(c.price || 0)} ج.م</strong><br/>
              ${modeTxt}<br/>
              📅 الفترة: ${esc(c.startDate || "—")} إلى ${esc(c.endDate || "—")} • الأيام: <strong>${esc(Array.isArray(c.days) ? c.days.join("، ") : (c.days || "—"))}</strong> • ⏰ ${esc(c.timeFrom || "—")} - ${esc(c.timeTo || "—")}
            </div>
            ${sched.length ? `
              <details style="margin:6px 0;font-size:12px;background:#F8FAFC;padding:7px 9px;border-radius:9px">
                <summary style="cursor:pointer;font-weight:800;color:#1E3A8A">📅 عرض جدول المحاضرات (${sched.length} محاضرة)</summary>
                <div style="margin-top:6px">
                  ${sched.map((lec, idx) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed #E2E8F0">
                      <span>${idx + 1}. ${esc(lec.title || `المحاضرة ${idx + 1}`)} — ${esc(lec.date || "")} (${esc(lec.timeFrom || "")})</span>
                      ${c.mode !== "offline" ? `<button type="button" class="btn-outline btn-sm" style="padding:2px 7px;font-size:11px" data-launch-lec="${esc(c.id)}" data-lec-idx="${idx}">🔴 فتح لايف</button>` : ""}
                    </div>
                  `).join("")}
                </div>
              </details>
            ` : ""}
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              ${c.status !== "approved" ? `<button type="button" class="btn-primary btn-sm" data-approve-course="${esc(c.id)}">✅ اعتماد ونشر باسم آفاق</button>` : ""}
              ${c.status !== "rejected" ? `<button type="button" class="btn-danger btn-sm" data-reject-course="${esc(c.id)}">❌ رفض</button>` : ""}
            </div>
          </div>
        `;
      }).join("") : `<div class="muted-sm">لا توجد كورسات مرفوعة حتى الآن.</div>`}
    </div>
  `;

  body.querySelectorAll("[data-approve-course]").forEach((b) => {
    b.addEventListener("click", async () => {
      const id = b.dataset.approveCourse;
      const c = courses.find((x) => x.id === id);
      await updateDoc(doc(db, "courses", id), {
        status: "approved",
        publishedAsAfaq: true,
        approvedBy: auth.currentUser?.email || "",
        approvedAt: serverTimestamp()
      });
      await logAdminAction("اعتماد كورس باسم آفاق", c?.title || id);
      toast("تم اعتماد الكورس ونشره رسمياً باسم آفاق ✅");
      window.AfaqStudios?.refreshCourses();
      loadActiveTab();
    });
  });

  body.querySelectorAll("[data-reject-course]").forEach((b) => {
    b.addEventListener("click", async () => {
      const reason = prompt("اذكر سبب الرفض ليصل للمدرب:");
      if (reason === null) return;
      const id = b.dataset.rejectCourse;
      await updateDoc(doc(db, "courses", id), { status: "rejected", rejectReason: reason });
      await logAdminAction("رفض كورس", id, reason);
      toast("تم رفض الكورس وإبلاغ المدرب");
      loadActiveTab();
    });
  });

  body.querySelectorAll("[data-launch-lec]").forEach((b) => {
    b.addEventListener("click", async () => {
      const c = courses.find((x) => x.id === b.dataset.launchLec);
      const idx = Number(b.dataset.lecIdx || 0);
      const lec = c?.schedule?.[idx] || {};
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
      await logAdminAction("تشغيل محاضرة كورس", c?.title || "", lec.title || `المحاضرة ${idx + 1}`);
      await mod.launchCourseLiveSession({
        sessionId: lec.sessionId || `course_${c.id}_lec_${idx + 1}`,
        courseId: c.id,
        courseTitle: c.title,
        lectureTitle: lec.title || `المحاضرة ${idx + 1}`,
        lectureNumber: idx + 1,
        scheduledDate: lec.date || "",
        startTime: lec.timeFrom || c.timeFrom || "",
        endTime: lec.timeTo || c.timeTo || "",
        status: "live"
      });
    });
  });
}

async function renderShortlistTab(body) {
  const reqs = await safeGetAll("afaq_requests");
  let filterMode = "all";
  let searchQ = "";

  body.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <div style="font-weight:800;color:#0B1F3A">📋 خلاصة طلبات آفاق والعمالة (فرز سريع)</div>
        <button type="button" id="admExportShortlist" class="btn-outline btn-sm">📥 تصدير المختارين CSV</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <input type="text" id="admReqSearch" class="input" style="margin:0;flex:1;min-width:160px" placeholder="فلتر بالمهنة أو الدولة أو الاسم..." />
        <select id="admReqFilter" class="select-input" style="margin:0;width:auto">
          <option value="all">الكل (${reqs.length})</option>
          <option value="shortlisted">⭐ المختارين فقط</option>
          <option value="pending">⏳ بانتظار المراجعة</option>
          <option value="approved">✅ منشور باسم آفاق</option>
        </select>
      </div>
      <div id="admReqList"></div>
    </div>
  `;

  function drawList() {
    const box = body.querySelector("#admReqList");
    const list = reqs.filter((r) => {
      if (filterMode === "shortlisted" && !r.shortlisted) return false;
      if (filterMode === "pending" && r.status && r.status !== "pending") return false;
      if (filterMode === "approved" && r.status !== "approved") return false;
      if (searchQ) {
        const hay = `${r.name || ""} ${r.profession || ""} ${r.country || ""} ${r.details || ""}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    if (!list.length) {
      box.innerHTML = `<div class="muted-sm" style="text-align:center;padding:16px">لا توجد طلبات مطابقة للفلتر الحالي.</div>`;
      return;
    }

    box.innerHTML = list.map((r) => `
      <div style="border:1.5px solid ${r.shortlisted ? "#D4AF37" : "#E2E8F0"};background:${r.shortlisted ? "#FFFBEB" : "#FFFFFF"};border-radius:13px;padding:10px;margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <strong style="color:#0B1F3A;font-size:13.5px">${r.shortlisted ? "⭐ " : ""}${esc(r.name || "طلب")} — ${esc(r.profession || r.title || "عمالة / توظيف")}</strong>
          <span style="font-size:11px;font-weight:800;color:${r.status === "approved" ? "#15803D" : "#B45309"}">${r.status === "approved" ? "✅ منشور باسم آفاق" : "⏳ قيد الفرز"}</span>
        </div>
        <div style="font-size:12px;color:#475569;margin:4px 0;line-height:1.55">
          🌍 الدولة/المكان: <strong>${esc(r.country || "—")}</strong> • 💼 الخبرة/العدد: <strong>${esc(r.experience || r.count || "—")}</strong> • 💵 الراتب/الميزانية: <strong>${esc(r.budget || "—")}</strong><br/>
          📞 تواصل: ${esc(r.phone || r.email || "—")} • 📝 ${esc((r.details || "").slice(0, 120))}
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px">
          <button type="button" class="btn-outline btn-sm" data-shortlist-id="${esc(r.id)}">${r.shortlisted ? "إزالة من المختارين" : "⭐ ترشيح للمختارين"}</button>
          ${r.status !== "approved" ? `<button type="button" class="btn-primary btn-sm" data-approve-req="${esc(r.id)}">✅ اعتماد باسم آفاق</button>` : ""}
          ${r.uid ? `<button type="button" class="btn-outline btn-sm" data-adm-reply-chat="${esc(r.uid)}" data-adm-reply-name="${esc(r.name || "متقدم")}">💬 محادثة بالشات</button>` : ""}
          <button type="button" class="btn-danger btn-sm" data-reject-req="${esc(r.id)}">❌ استبعاد</button>
        </div>
      </div>
    `).join("");

    bindReplyChatButtons(box);

    box.querySelectorAll("[data-shortlist-id]").forEach((b) => {
      b.addEventListener("click", async () => {
        const item = reqs.find((x) => x.id === b.dataset.shortlistId);
        const next = !item.shortlisted;
        await updateDoc(doc(db, "afaq_requests", item.id), { shortlisted: next });
        item.shortlisted = next;
        await logAdminAction(next ? "ترشيح طلب للمختارين" : "إزالة من المختارين", item.name || item.id);
        drawList();
      });
    });

    box.querySelectorAll("[data-approve-req]").forEach((b) => {
      b.addEventListener("click", async () => {
        const id = b.dataset.approveReq;
        await updateDoc(doc(db, "afaq_requests", id), { status: "approved", publishedAsAfaq: true, approvedAt: serverTimestamp() });
        await logAdminAction("اعتماد طلب عمالة باسم آفاق", id);
        toast("تم اعتماد الطلب باسم آفاق ✅");
        loadActiveTab();
      });
    });

    box.querySelectorAll("[data-reject-req]").forEach((b) => {
      b.addEventListener("click", async () => {
        await updateDoc(doc(db, "afaq_requests", b.dataset.rejectReq), { status: "rejected" });
        await logAdminAction("استبعاد طلب", b.dataset.rejectReq);
        toast("تم استبعاد الطلب");
        loadActiveTab();
      });
    });
  }

  body.querySelector("#admReqSearch")?.addEventListener("input", (e) => {
    searchQ = e.target.value.trim().toLowerCase();
    drawList();
  });
  body.querySelector("#admReqFilter")?.addEventListener("change", (e) => {
    filterMode = e.target.value;
    drawList();
  });
  body.querySelector("#admExportShortlist")?.addEventListener("click", () => {
    const selected = reqs.filter((r) => r.shortlisted || filterMode === "all");
    const csv = ["الاسم,المهنة,الدولة,الخبرة,التواصل,الحالة"]
      .concat(selected.map((r) => `"${(r.name || "").replace(/"/g, '""')}","${(r.profession || "").replace(/"/g, '""')}","${r.country || ""}","${r.experience || ""}","${r.phone || r.email || ""}","${r.status || ""}"`))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `afaq-shortlist-${Date.now()}.csv`;
    a.click();
  });

  drawList();
}

async function renderBannersTab(body) {
  const banners = await safeGetAll("banners");
  let uploadedBase64 = "";

  body.innerHTML = `
    <div class="card" style="border:1.5px solid #D4AF37">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">🖼️ إضافة بنر مصوّر جديد للرئيسية</div>
      <input type="text" id="bnBadge" class="input" placeholder="الشارة (مثلاً: 🔥 عرض حصري / 🎓 كورس معتمد / ✈️ فرص سفر)" />
      <input type="text" id="bnTitle" class="input" placeholder="العنوان الجذاب للبنر" />
      <input type="text" id="bnSub" class="input" placeholder="وصف مختصر يشد المستخدم" />
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <input type="text" id="bnCta" class="input" value="اكتشف الآن ←" placeholder="نص الزر" />
        <select id="bnTarget" class="select-input">
          <option value="jobs">توجيه إلى: الوظائف</option>
          <option value="courses">توجيه إلى: الكورسات</option>
          <option value="agencies">توجيه إلى: مكاتب إلحاق العمالة</option>
          <option value="tourism">توجيه إلى: السياحة والتأشيرات</option>
          <option value="account">توجيه إلى: حسابي والتوثيق</option>
        </select>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:center;margin-bottom:8px">
        <label class="btn-outline btn-sm" style="text-align:center;cursor:pointer">📷 اختيار صورة من الموبايل<input type="file" id="bnFile" accept="image/*" style="display:none" /></label>
        <input type="date" id="bnExpires" class="input" style="margin:0" title="تاريخ انتهاء البنر تلقائياً (اختياري)" />
      </div>
      <input type="url" id="bnUrl" class="input" placeholder="أو ضع رابط صورة مباشر (اختياري)" />
      <img id="bnPreview" class="adm-banner-preview" style="display:none" />
      <button type="button" id="bnSaveBtn" class="btn-primary full-width">نشر البنر في الصفحة الرئيسية ✅</button>
    </div>

    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">البنرات الحالية (${banners.length})</div>
      ${banners.length ? banners.map((b) => `
        <div style="border:1px solid #E2E8F0;border-radius:12px;padding:9px;margin-bottom:8px;background:#F8FAFC">
          ${b.imageData ? `<img src="${esc(b.imageData)}" class="adm-banner-preview" />` : ""}
          <div style="font-weight:800;font-size:13.5px">${esc(b.title)}</div>
          <div style="font-size:11.5px;color:#64748B">${esc(b.subtitle || "")} ${b.expiresAt ? `• ينتهي: ${esc(b.expiresAt)}` : ""}</div>
          <div style="display:flex;gap:6px;margin-top:7px">
            <button type="button" class="btn-outline btn-sm" data-toggle-bn="${esc(b.id)}">${b.active === false ? "تفعيل" : "إخفاء مؤقت"}</button>
            <button type="button" class="btn-danger btn-sm" data-del-bn="${esc(b.id)}">حذف</button>
          </div>
        </div>
      `).join("") : `<div class="muted-sm">لا توجد بنرات مضافة بعد — يعرض التطبيق البنرات الافتراضية تلقائياً حتى تضيف بنراتك.</div>`}
    </div>
  `;

  body.querySelector("#bnFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    uploadedBase64 = await compressBannerImage(f);
    const prev = body.querySelector("#bnPreview");
    prev.src = uploadedBase64;
    prev.style.display = "block";
    toast("تم تجهيز وضغط صورة البنر ✅");
  });

  body.querySelector("#bnSaveBtn")?.addEventListener("click", async () => {
    const title = body.querySelector("#bnTitle").value.trim();
    if (!title) return toast("اكتب عنوان البنر أولاً");
    const imageData = uploadedBase64 || body.querySelector("#bnUrl").value.trim();
    await addDoc(collection(db, "banners"), {
      badge: body.querySelector("#bnBadge").value.trim() || "✨ منصة آفاق",
      title,
      subtitle: body.querySelector("#bnSub").value.trim(),
      ctaText: body.querySelector("#bnCta").value.trim() || "اكتشف الآن ←",
      targetTab: body.querySelector("#bnTarget").value,
      expiresAt: body.querySelector("#bnExpires").value || "",
      imageData,
      active: true,
      createdAt: serverTimestamp()
    });
    await logAdminAction("إضافة بنر للرئيسية", title);
    toast("تم نشر البنر في الصفحة الرئيسية ✅");
    window.AfaqProHome?.refreshHomeWidgets();
    loadActiveTab();
  });

  body.querySelectorAll("[data-toggle-bn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const b = banners.find((x) => x.id === btn.dataset.toggleBn);
      await updateDoc(doc(db, "banners", b.id), { active: b.active === false });
      await logAdminAction("تغيير حالة بنر", b.title);
      window.AfaqProHome?.refreshHomeWidgets();
      loadActiveTab();
    });
  });

  body.querySelectorAll("[data-del-bn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("حذف هذا البنر نهائياً؟")) return;
      await deleteDoc(doc(db, "banners", btn.dataset.delBn));
      await logAdminAction("حذف بنر", btn.dataset.delBn);
      toast("تم حذف البنر");
      window.AfaqProHome?.refreshHomeWidgets();
      loadActiveTab();
    });
  });
}

async function renderUsersTab(body) {
  const users = await safeGetAll("users");
  body.innerHTML = `
    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">✅ التوثيق وإدارة الأعضاء والجهات (${users.length})</div>
      <input type="text" id="admUserSearch" class="input" placeholder="ابحث بالاسم أو الإيميل أو نوع الحساب..." />
      <div id="admUsersList"></div>
    </div>
  `;

  function drawUsers(q = "") {
    const list = users.filter((u) => `${u.name || ""} ${u.email || ""} ${u.role || ""}`.toLowerCase().includes(q));
    body.querySelector("#admUsersList").innerHTML = list.slice(0, 60).map((u) => `
      <div style="border:1px solid ${u.suspended ? "#FCA5A5" : "#E2E8F0"};border-radius:12px;padding:10px;margin-bottom:8px;background:${u.suspended ? "#FEF2F2" : "#fff"}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <strong>${esc(u.name || "عضو")} ${u.verified ? "✅" : ""}</strong>
          <span style="font-size:11px;background:#EFF6FF;color:#1E3A8A;padding:2px 8px;border-radius:999px;font-weight:700">${esc(u.role || "seeker")}</span>
        </div>
        <div style="font-size:11.5px;color:#64748B;margin:3px 0">${esc(u.email || u.id)} • إنذارات: ${Number(u.warningsCount || 0)} ${u.suspended ? "• ⛔ موقوف" : ""}</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
          <button type="button" class="btn-primary btn-sm" data-verify-u="${esc(u.id)}">${u.verified ? "إلغاء التوثيق" : "✅ توثيق الحساب"}</button>
          <button type="button" class="btn-outline btn-sm" data-adm-reply-chat="${esc(u.id)}" data-adm-reply-name="${esc(u.name || u.email || "عضو")}">💬 شات مباشر</button>
          <button type="button" class="btn-outline btn-sm" data-warn-u="${esc(u.id)}">⚠️ إنذار</button>
          <button type="button" class="btn-danger btn-sm" data-suspend-u="${esc(u.id)}">${u.suspended ? "فك الإيقاف" : "⛔ إيقاف"}</button>
        </div>
      </div>
    `).join("") || `<div class="muted-sm">لا يوجد أعضاء.</div>`;

    bindReplyChatButtons(body);

    body.querySelectorAll("[data-verify-u]").forEach((b) => {
      b.addEventListener("click", async () => {
        const u = users.find((x) => x.id === b.dataset.verifyU);
        const next = !u.verified;
        await updateDoc(doc(db, "users", u.id), { verified: next, verificationStatus: next ? "approved" : "none" });
        await logAdminAction(next ? "توثيق حساب" : "إلغاء توثيق", u.email || u.id);
        toast(next ? "تم توثيق الحساب ✅" : "تم إلغاء التوثيق");
        loadActiveTab();
      });
    });

    body.querySelectorAll("[data-warn-u]").forEach((b) => {
      b.addEventListener("click", async () => {
        const reason = prompt("سبب الإنذار:");
        if (!reason) return;
        const u = users.find((x) => x.id === b.dataset.warnU);
        const nextCount = Number(u.warningsCount || 0) + 1;
        await updateDoc(doc(db, "users", u.id), { warningsCount: nextCount, lastWarning: reason });
        await logAdminAction("إرسال إنذار لعضو", u.email || u.id, reason);
        toast("تم تسجيل الإنذار ⚠️");
        loadActiveTab();
      });
    });

    body.querySelectorAll("[data-suspend-u]").forEach((b) => {
      b.addEventListener("click", async () => {
        const u = users.find((x) => x.id === b.dataset.suspendU);
        const next = !u.suspended;
        await updateDoc(doc(db, "users", u.id), { suspended: next });
        await logAdminAction(next ? "إيقاف حساب" : "فك إيقاف حساب", u.email || u.id);
        toast(next ? "تم إيقاف الحساب ⛔" : "تم إعادة تفعيل الحساب ✅");
        loadActiveTab();
      });
    });
  }

  body.querySelector("#admUserSearch")?.addEventListener("input", (e) => drawUsers(e.target.value.trim().toLowerCase()));
  drawUsers();
}

// تبويب الدعم والشات المباشر (يجمع محادثات الشات اللايف + تذاكر الدعم الذكي AI)
async function renderTicketsTab(body) {
  await syncQueuedTickets();
  const [chats, tickets] = await Promise.all([
    safeGetAll("support_chats"),
    safeGetAll("support_tickets")
  ]);

  chats.sort((a, b) => (b.unreadByAdmin ? 1 : 0) - (a.unreadByAdmin ? 1 : 0) || toMs(b.updatedAt) - toMs(a.updatedAt));

  body.innerHTML = `
    <div class="card" style="border:1.5px solid #1E3A8A">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">💬 محادثات الشات المباشر مع العملاء داخل التطبيق (${chats.length})</div>
      ${chats.length ? chats.map((c) => `
        <div style="border:1.5px solid ${c.unreadByAdmin ? "#EF4444" : "#E2E8F0"};background:${c.unreadByAdmin ? "#FEF2F2" : "#F8FAFC"};border-radius:12px;padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="min-width:0;flex:1">
            <div style="font-weight:800;font-size:13px;color:#0B1F3A">
              ${c.unreadByAdmin ? "🔴 رسالة جديدة — " : "👤 "}${esc(c.userName || c.userEmail || "عميل آفاق")}
            </div>
            <div style="font-size:11.5px;color:#475569;margin-top:2px">${esc(c.lastMessage || "محادثة مفتوحة")} • ${fmtDate(c.updatedAt)}</div>
          </div>
          <button type="button" class="btn-primary btn-sm" data-adm-reply-chat="${esc(c.id)}" data-adm-reply-name="${esc(c.userName || c.userEmail || "عميل")}">💬 رد في الشات الآن</button>
        </div>
      `).join("") : `<div class="muted-sm">لا توجد محادثات شات دعم مباشر حتى الآن.</div>`}
    </div>

    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">📩 تذاكر الدعم الذكي AI والشكاوى (${tickets.length})</div>
      ${tickets.length ? tickets.map((t) => `
        <div style="border:1px solid #E2E8F0;border-radius:12px;padding:10px;margin-bottom:8px;background:#fff">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>#${esc(t.ticketId || t.id.slice(0, 6))}</strong>
            <span style="font-size:11px;font-weight:800;color:${t.status === "closed" ? "#15803D" : "#DC2626"}">${t.status === "closed" ? "✅ تم الحل" : "🔴 مفتوحة"}</span>
          </div>
          <div style="font-size:12px;color:#475569;margin:4px 0">📞 التواصل: <strong>${esc(t.contact || t.userEmail || "—")}</strong> • ${fmtDate(t.createdAt)}</div>
          <div style="font-size:13px;background:#F8FAFC;padding:8px;border-radius:8px;margin:5px 0">${esc(t.details || "")}</div>
          ${t.adminReply ? `<div style="font-size:12px;color:#166534;background:#DCFCE7;padding:6px 8px;border-radius:8px;margin-bottom:6px"><strong>رد الإدارة:</strong> ${esc(t.adminReply)}</div>` : ""}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${t.uid ? `<button type="button" class="btn-outline btn-sm" data-adm-reply-chat="${esc(t.uid)}" data-adm-reply-name="${esc(t.userName || t.contact || "عميل")}">💬 تواصل بالشات</button>` : ""}
            ${t.status !== "closed" ? `<button type="button" class="btn-primary btn-sm" data-close-ticket="${esc(t.id)}">✅ تسجيل رد وإغلاق التذكرة</button>` : ""}
          </div>
        </div>
      `).join("") : `<div class="muted-sm">لا توجد تذاكر دعم مفتوحة حالياً.</div>`}
    </div>
  `;

  bindReplyChatButtons(body);

  body.querySelectorAll("[data-close-ticket]").forEach((b) => {
    b.addEventListener("click", async () => {
      const reply = prompt("اكتب الرد أو ملاحظة الحل:");
      if (reply === null) return;
      await updateDoc(doc(db, "support_tickets", b.dataset.closeTicket), {
        status: "closed",
        adminReply: reply || "تمت المعالجة والتواصل مع العميل",
        closedBy: auth.currentUser?.email || "",
        closedAt: serverTimestamp()
      });
      await logAdminAction("إغلاق تذكرة دعم", b.dataset.closeTicket, reply);
      toast("تم إغلاق التذكرة ✅");
      loadActiveTab();
    });
  });
}

async function renderFinanceTab(body) {
  const [txs, settingsSnap] = await Promise.all([
    safeGetAll("wallet_transactions"),
    getDoc(doc(db, "app_settings", "global")).catch(() => null)
  ]);
  const s = settingsSnap?.exists() ? settingsSnap.data() : {};

  body.innerHTML = `
    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">💳 إعدادات الأسعار والعمولات وبوابة الدفع Paymob</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
        <div>
          <label class="muted-sm">نسبة عمولة آفاق (%)</label>
          <input type="number" id="finComm" class="input" value="${esc(s.commissionPercent ?? 15)}" />
        </div>
        <div>
          <label class="muted-sm">رسوم توثيق المكاتب (ج.م)</label>
          <input type="number" id="finAgencyFee" class="input" value="${esc(s.agencySubFee ?? 500)}" />
        </div>
      </div>
      <label class="muted-sm">رقم Paymob Iframe / Integration ID (اختياري)</label>
      <input type="text" id="finPaymob" class="input" value="${esc(s.paymobIframeId || "")}" placeholder="Paymob Iframe ID" />
      <button type="button" id="finSaveSettings" class="btn-primary full-width">حفظ الإعدادات المالية ✅</button>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div style="font-weight:800;color:#0B1F3A">💰 سجل المعاملات والمحفظة (${txs.length})</div>
        <button type="button" id="finExportCsv" class="btn-outline btn-sm">📥 كشف حساب CSV</button>
      </div>
      ${txs.length ? txs.slice(0, 40).map((t) => `
        <div style="border:1px solid #E2E8F0;border-radius:10px;padding:9px;margin-bottom:7px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <strong>${esc(t.userName || t.uid || "عضو")} — ${esc(t.amount || 0)} ج.م</strong>
            <div style="font-size:11.5px;color:#64748B">${esc(t.type || "معاملة")} • ${esc(t.method || "")} • ${fmtDate(t.createdAt)}</div>
          </div>
          ${t.status === "pending" ? `<button type="button" class="btn-primary btn-sm" data-approve-tx="${esc(t.id)}">✅ اعتماد التسوية</button>` : `<span style="font-size:11.5px;font-weight:800;color:#15803D">${esc(t.status || "مكتمل")}</span>`}
        </div>
      `).join("") : `<div class="muted-sm">لا توجد معاملات مالية مسجلة حتى الآن.</div>`}
    </div>
  `;

  body.querySelector("#finSaveSettings")?.addEventListener("click", async () => {
    await setDoc(doc(db, "app_settings", "global"), {
      commissionPercent: Number(body.querySelector("#finComm").value || 15),
      agencySubFee: Number(body.querySelector("#finAgencyFee").value || 500),
      paymobIframeId: body.querySelector("#finPaymob").value.trim(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    await logAdminAction("تعديل الإعدادات المالية", "app_settings/global");
    toast("تم حفظ الإعدادات المالية ✅");
  });

  body.querySelectorAll("[data-approve-tx]").forEach((b) => {
    b.addEventListener("click", async () => {
      await updateDoc(doc(db, "wallet_transactions", b.dataset.approveTx), { status: "approved", approvedBy: auth.currentUser?.email || "", approvedAt: serverTimestamp() });
      await logAdminAction("اعتماد معاملة مالية", b.dataset.approveTx);
      toast("تم اعتماد المعاملة ✅");
      loadActiveTab();
    });
  });

  body.querySelector("#finExportCsv")?.addEventListener("click", () => {
    const csv = ["العضو,النوع,المبلغ,الوسيلة,الحالة"]
      .concat(txs.map((t) => `"${t.userName || t.uid || ""}","${t.type || ""}","${t.amount || 0}","${t.method || ""}","${t.status || ""}"`))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `afaq-finance-${Date.now()}.csv`;
    a.click();
  });
}

async function renderBroadcastTab(body) {
  const settingsSnap = await getDoc(doc(db, "app_settings", "global")).catch(() => null);
  const s = settingsSnap?.exists() ? settingsSnap.data() : {};

  body.innerHTML = `
    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">📣 إرسال إشعار جماعي حسب الفئة</div>
      <select id="bcRole" class="select-input">
        <option value="all">جميع مستخدمي آفاق</option>
        <option value="seeker">الباحثين عن عمل فقط</option>
        <option value="agency">مكاتب إلحاق العمالة فقط</option>
        <option value="tourism">شركات السياحة والتأشيرات فقط</option>
        <option value="company">الشركات فقط</option>
        <option value="trainer">المدربين ومراكز التدريب فقط</option>
      </select>
      <input type="text" id="bcTitle" class="input" placeholder="عنوان الإشعار" />
      <textarea id="bcBody" class="input" rows="3" placeholder="نص الإشعار..."></textarea>
      <button type="button" id="bcSendBtn" class="btn-primary full-width">إرسال الإشعار الآن 🚀</button>
    </div>

    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">🚨 شريط الإعلان العاجل وإعدادات الطوارئ</div>
      <input type="text" id="emUrgentTxt" class="input" value="${esc(s.urgentBannerText || "")}" placeholder="نص الشريط العاجل أعلى التطبيق" />
      <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;font-weight:700">
        <input type="checkbox" id="emUrgentOn" ${s.urgentBannerActive ? "checked" : ""} /> تفعيل الشريط العاجل في أعلى التطبيق
      </label>
      <input type="text" id="emWa" class="input" value="${esc(s.supportWhatsapp || "")}" placeholder="رقم واتساب الدعم الرسمي" />
      <button type="button" id="emSaveBtn" class="btn-primary full-width">حفظ إعدادات التطبيق ✅</button>
    </div>
  `;

  body.querySelector("#bcSendBtn")?.addEventListener("click", async () => {
    const title = body.querySelector("#bcTitle").value.trim();
    const text = body.querySelector("#bcBody").value.trim();
    const targetRole = body.querySelector("#bcRole").value;
    if (!title || !text) return toast("اكتب عنوان ونص الإشعار");
    await addDoc(collection(db, "notifications"), {
      targetRole,
      title,
      body: text,
      createdBy: auth.currentUser?.email || "",
      createdAt: serverTimestamp()
    });
    await logAdminAction("إرسال إشعار جماعي", targetRole, title);
    toast("تم إرسال الإشعار الجماعي ✅");
    body.querySelector("#bcTitle").value = "";
    body.querySelector("#bcBody").value = "";
  });

  body.querySelector("#emSaveBtn")?.addEventListener("click", async () => {
    await setDoc(doc(db, "app_settings", "global"), {
      urgentBannerText: body.querySelector("#emUrgentTxt").value.trim(),
      urgentBannerActive: body.querySelector("#emUrgentOn").checked,
      supportWhatsapp: body.querySelector("#emWa").value.trim(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    await logAdminAction("تحديث إعدادات الطوارئ والشريط العاجل", "global");
    window.AfaqProHome?.refreshHomeWidgets();
    toast("تم حفظ الإعدادات ✅");
  });
}

async function renderStaffTab(body) {
  if (!cachedAccess.isSuper) {
    body.innerHTML = `<div class="card" style="color:#DC2626;font-weight:800">⛔ إدارة الموظفين والصلاحيات حصرية للمدير العام فقط.</div>`;
    return;
  }
  const staff = await safeGetAll("staff_roles");
  const selectablePerms = ALL_TABS.filter((t) => t.id !== "staff" && t.id !== "audit");

  body.innerHTML = `
    <div class="card" style="border:1.5px solid #0B1F3A">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">👥 إضافة موظف وتحديد صلاحياته بالإيميل</div>
      <div class="muted-sm" style="margin-bottom:8px">تقدر تختار قسم جاهز (محاسب، HR، خدمة عملاء...) أو تعلّم على <strong>خانة واحدة بس</strong> تظهر للموظف ده لما يسجل دخول بإيميله.</div>
      <input type="text" id="stName" class="input" placeholder="اسم الموظف" />
      <input type="email" id="stEmail" class="input" placeholder="البريد الإلكتروني للموظف" />
      <select id="stDept" class="select-input">
        ${Object.entries(DEPT_PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}
      </select>
      <div style="font-weight:800;font-size:12.5px;margin:8px 0 6px">الخانات المسموح للموظف برؤيتها والعمل عليها:</div>
      <div id="stPermsGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px">
        ${selectablePerms.map((p) => `
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;background:#F8FAFC;padding:7px 8px;border-radius:8px;border:1px solid #E2E8F0">
            <input type="checkbox" class="st-perm-cb" value="${p.perm}" ${p.perm === "overview" || p.perm === "finance" ? "checked" : ""} />
            <span>${p.label}</span>
          </label>
        `).join("")}
      </div>
      <button type="button" id="stSaveBtn" class="btn-primary full-width">حفظ وتفعيل صلاحية الموظف ✅</button>
    </div>

    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">فريق عمل إدارة آفاق الحالي (${staff.length})</div>
      ${staff.length ? staff.map((m) => `
        <div style="border:1px solid #E2E8F0;border-radius:12px;padding:10px;margin-bottom:8px;background:${m.active === false ? "#FEF2F2" : "#fff"}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <strong>${esc(m.name || "موظف")} (${esc(m.departmentLabel || m.department || "")})</strong>
            <span style="font-size:11px;font-weight:800;color:${m.active === false ? "#DC2626" : "#15803D"}">${m.active === false ? "⛔ موقوف" : "✅ نشط"}</span>
          </div>
          <div style="font-size:12px;color:#475569;margin:3px 0">📧 ${esc(m.email || m.id)}</div>
          <div style="font-size:11.5px;color:#1E3A8A;margin-bottom:7px">الصلاحيات: ${(m.permissions || []).map((p) => ALL_TABS.find((t) => t.perm === p)?.label || p).join(" • ")}</div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn-outline btn-sm" data-toggle-staff="${esc(m.id)}">${m.active === false ? "تفعيل" : "إيقاف مؤقت"}</button>
            <button type="button" class="btn-danger btn-sm" data-del-staff="${esc(m.id)}">سحب الصلاحية نهائياً</button>
          </div>
        </div>
      `).join("") : `<div class="muted-sm">لم تقم بإضافة موظفين بعد — أنت حالياً المدير العام الوحيد.</div>`}
    </div>
  `;

  body.querySelector("#stDept")?.addEventListener("change", (e) => {
    const preset = DEPT_PRESETS[e.target.value];
    if (!preset) return;
    body.querySelectorAll(".st-perm-cb").forEach((cb) => {
      cb.checked = preset.perms.includes(cb.value);
    });
  });

  body.querySelector("#stSaveBtn")?.addEventListener("click", async () => {
    const name = body.querySelector("#stName").value.trim();
    const email = body.querySelector("#stEmail").value.trim().toLowerCase();
    const deptKey = body.querySelector("#stDept").value;
    const perms = Array.from(body.querySelectorAll(".st-perm-cb:checked")).map((c) => c.value);
    if (!email || !email.includes("@")) return toast("أدخل بريداً إلكترونياً صحيحاً للموظف");
    if (email === SUPER_ADMIN_EMAIL.toLowerCase()) return toast("هذا هو حساب المدير العام بالفعل");
    if (!perms.length) return toast("اختر صلاحية واحدة على الأقل للموظف");

    await setDoc(doc(db, "staff_roles", email), {
      name: name || email.split("@")[0],
      email,
      department: deptKey,
      departmentLabel: DEPT_PRESETS[deptKey]?.label || "موظف",
      permissions: perms,
      active: true,
      updatedBy: auth.currentUser?.email || "",
      updatedAt: serverTimestamp()
    });
    await logAdminAction("إضافة/تعديل صلاحية موظف", email, perms.join(", "));
    toast("تم تفعيل صلاحية الموظف بنجاح ✅");
    loadActiveTab();
  });

  body.querySelectorAll("[data-toggle-staff]").forEach((b) => {
    b.addEventListener("click", async () => {
      const m = staff.find((x) => x.id === b.dataset.toggleStaff);
      await updateDoc(doc(db, "staff_roles", m.id), { active: m.active === false });
      await logAdminAction("تغيير حالة موظف", m.id);
      loadActiveTab();
    });
  });

  body.querySelectorAll("[data-del-staff]").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!confirm("سحب كل صلاحيات هذا الموظف نهائياً؟")) return;
      await deleteDoc(doc(db, "staff_roles", b.dataset.delStaff));
      await logAdminAction("حذف موظف وسحب صلاحياته", b.dataset.delStaff);
      toast("تم سحب الصلاحية ✅");
      loadActiveTab();
    });
  });
}

async function renderAuditTab(body) {
  if (!cachedAccess.isSuper) {
    body.innerHTML = `<div class="card" style="color:#DC2626;font-weight:800">⛔ سجل المراقبة حصري للمدير العام فقط.</div>`;
    return;
  }
  const logs = await safeGetAll("admin_audit_logs");
  body.innerHTML = `
    <div class="card">
      <div style="font-weight:800;color:#0B1F3A;margin-bottom:8px">🕵️ سجل مراقبة حركات الموظفين والإدارة (آخر 60 حركة)</div>
      ${logs.length ? logs.slice(0, 60).map((l) => `
        <div style="border-bottom:1px solid #E2E8F0;padding:8px 0;font-size:12.5px">
          <div style="display:flex;justify-content:space-between;gap:6px">
            <strong style="color:#0B1F3A">${esc(l.action)}</strong>
            <span style="font-size:11px;color:#64748B">${fmtDate(l.createdAt)}</span>
          </div>
          <div style="font-size:11.5px;color:#475569">
            👤 ${esc(l.actorName || "")} (${esc(l.actorRole || "")} • ${esc(l.actorEmail || "")})
            ${l.target ? `• الهدف: <strong>${esc(l.target)}</strong>` : ""}
            ${l.details ? `<br/>📝 ${esc(l.details)}` : ""}
          </div>
        </div>
      `).join("") : `<div class="muted-sm">لا توجد حركات مسجلة بعد.</div>`}
    </div>
  `;
}

function ensureAdminModal() {
  if (document.getElementById("afaqAdminModal")) return document.getElementById("afaqAdminModal");
  const m = document.createElement("div");
  m.id = "afaqAdminModal";
  m.className = "modal hidden";
  m.innerHTML = `
    <div class="modal-box ats-modal-box" style="max-width:780px;max-height:92vh">
      <div class="modal-header">
        <h3>🛡️ لوحة إدارة منصة آفاق</h3>
        <button class="close-modal" data-close="afaqAdminModal">✕</button>
      </div>
      <div id="afaqAdminModalBody" class="ats-modal-body" style="padding:12px"></div>
    </div>
  `;
  m.querySelector(".close-modal").addEventListener("click", () => m.classList.add("hidden"));
  document.body.appendChild(m);
  return m;
}

export function openAdminModal() {
  const m = ensureAdminModal();
  m.classList.remove("hidden");
  renderAdminPanel(m.querySelector("#afaqAdminModalBody"));
}

onAuthStateChanged(auth, async (user) => {
  const existingBtn = document.getElementById("btnQuickAdminTop");
  if (!user) {
    existingBtn?.remove();
    return;
  }
  const access = await getAdminAccess(user);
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
        btn.addEventListener("click", openAdminModal);
        topActions.prepend(btn);
      }
    }
  } else {
    existingBtn?.remove();
  }
});

window.AfaqAdmin = {
  getAdminAccess,
  renderAdminPanel,
  openAdminModal,
  logAdminAction
};
