/* ===== Afaq Pro Full-Screen Live Classroom (v28: 100% Full Phone Screen + Zoom Floating Dock + Bottom Drawer + Live Poll + Live Reactions + Mandatory Afaq Logo) ===== */
import { db, auth, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=15";
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let activeUnsubs = [];
let attendanceTimer = null;
let currentState = null;
let cachedBrandLogoUrl = "./logo.jpg";
let lastReactionTsSeen = 0;

function esc(str) {
  return String(str ?? "")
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
  clearTimeout(window.__liveToastT);
  window.__liveToastT = setTimeout(() => el.classList.add("hidden"), 2500);
}

async function getOfficialOnlineLogo() {
  try {
    const snap = await getDoc(doc(db, "settings", "brand_assets"));
    if (snap.exists() && snap.data()?.onlineLogoUrl) {
      cachedBrandLogoUrl = snap.data().onlineLogoUrl;
      return cachedBrandLogoUrl;
    }
  } catch (_) {}
  cachedBrandLogoUrl = "./logo.jpg";
  return cachedBrandLogoUrl;
}

function loadImgElement(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// دمج لوجو منصة آفاق الإجباري داخل كل شريحة Presentation قبل الحفظ
async function compressSlideWithMandatoryAfaqLogo(file, maxW = 1280, quality = 0.78) {
  const logoUrl = await getOfficialOnlineLogo();
  const logoImg = await loadImgElement(logoUrl);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const pad = Math.max(10, Math.round(w * 0.016));
        const badgeH = Math.max(40, Math.round(h * 0.085));
        const logoSize = badgeH - 10;
        const badgeW = Math.max(175, Math.round(w * 0.24));
        const bx = w - badgeW - pad;
        const by = pad;

        ctx.save();
        ctx.fillStyle = "rgba(11, 31, 58, 0.88)";
        ctx.strokeStyle = "#D4AF37";
        ctx.lineWidth = 2;
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(bx, by, badgeW, badgeH, 10);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(bx, by, badgeW, badgeH);
          ctx.strokeRect(bx, by, badgeW, badgeH);
        }

        if (logoImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(bx + badgeW - logoSize / 2 - 6, by + badgeH / 2, logoSize / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(bx + badgeW - logoSize - 6, by + 5, logoSize, logoSize);
          ctx.drawImage(logoImg, bx + badgeW - logoSize - 6, by + 5, logoSize, logoSize);
          ctx.restore();
        }

        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${Math.max(13, Math.round(badgeH * 0.34))}px Cairo, Arial, sans-serif`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        const textRightX = bx + badgeW - (logoImg ? logoSize + 14 : 12);
        ctx.fillText("منصة آفاق | Afaq", textRightX, by + badgeH * 0.38);

        ctx.fillStyle = "#FDE68A";
        ctx.font = `700 ${Math.max(10, Math.round(badgeH * 0.22))}px Arial, sans-serif`;
        ctx.fillText("Verified Training", textRightX, by + badgeH * 0.72);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-0.35);
        ctx.fillStyle = "#0B1F3A";
        ctx.font = `800 ${Math.max(28, Math.round(w * 0.055))}px Cairo, Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("AFAQ TRAINING • منصة آفاق", 0, 0);
        ctx.restore();

        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function injectClassroomStyles() {
  const old = document.getElementById("afaq-live-room-css");
  if (old) old.remove();
  const st = document.createElement("style");
  st.id = "afaq-live-room-css";
  st.textContent = `
    #liveClassroomModal {
      position: fixed !important;
      inset: 0 !important;
      z-index: 99999 !important;
      padding: 0 !important;
      margin: 0 !important;
      background: #040914 !important;
      display: flex !important;
      align-items: stretch !important;
      justify-content: center !important;
    }
    #liveClassroomModal.hidden { display: none !important; }
    .live-room-box {
      width: 100vw !important;
      max-width: 100vw !important;
      height: 100dvh !important;
      max-height: 100dvh !important;
      border-radius: 0 !important;
      background: #040914 !important;
      color: #F8FAFC !important;
      position: relative !important;
      overflow: hidden !important;
      padding: 0 !important;
      margin: 0 !important;
      border: none !important;
      display: flex !important;
      flex-direction: column !important;
    }
    /* المسرح الكامل — يأخذ 100% من شاشة التليفون */
    .lr-full-canvas {
      position: relative;
      flex: 1;
      width: 100%;
      height: 100%;
      background: #000;
      overflow: hidden;
    }
    .lr-video-wrap, .lr-slides-wrap {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #030712;
    }
    .lr-video-wrap iframe, .lr-embed-iframe {
      width: 100%;
      height: 100%;
      border: none;
      background: #000;
    }
    .lr-slide-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      cursor: zoom-in;
      background: #060D1C;
    }
    /* الشريط العلوي الزجاجي العائم */
    .lr-float-top {
      position: absolute;
      top: 0;
      inset-inline: 0;
      z-index: 50;
      padding: calc(env(safe-area-inset-top, 6px) + 8px) 10px 10px;
      background: linear-gradient(180deg, rgba(4,9,20,0.92) 0%, rgba(4,9,20,0.58) 72%, rgba(4,9,20,0) 100%);
      display: flex;
      flex-direction: column;
      gap: 7px;
      transition: transform 0.25s ease, opacity 0.25s ease;
    }
    .live-room-box.hud-hidden .lr-float-top {
      transform: translateY(-110%);
      opacity: 0;
      pointer-events: none;
    }
    .lr-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .lr-live-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #DC2626;
      color: #fff;
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      box-shadow: 0 2px 8px rgba(220,38,38,0.45);
    }
    .lr-live-pill.ended { background: #475569; box-shadow: none; }
    .lr-live-pill.scheduled { background: #D97706; box-shadow: none; }
    .lr-live-pill.test { background: #7C3AED; box-shadow: none; }
    .lr-admin-pill {
      background: rgba(212,175,55,0.25);
      border: 1px solid #D4AF37;
      color: #FDE68A;
      font-size: 10px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .lr-mode-bar {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      padding-bottom: 2px;
    }
    .lr-mode-bar::-webkit-scrollbar { display: none; }
    .lr-mode-chip {
      flex: 0 0 auto;
      background: rgba(15,29,53,0.82);
      color: #E2E8F0;
      border: 1px solid rgba(255,255,255,0.18);
      border-radius: 999px;
      padding: 5px 11px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
      backdrop-filter: blur(8px);
    }
    .lr-mode-chip.active {
      background: #D4AF37;
      color: #0B1F3A;
      border-color: #D4AF37;
    }
    /* لوجو آفاق الرسمي الإجباري ثابت دائماً على شاشة العرض */
    .lr-afaq-watermark {
      position: absolute;
      top: 96px;
      inset-inline-start: 10px;
      z-index: 42;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(11, 31, 58, 0.82);
      border: 1.5px solid rgba(212, 175, 55, 0.85);
      border-radius: 999px;
      padding: 3px 10px 3px 4px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(6px);
      transition: top 0.25s ease;
    }
    .live-room-box.hud-hidden .lr-afaq-watermark { top: 12px; }
    .lr-afaq-watermark img {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      object-fit: cover;
      background: #fff;
    }
    .lr-afaq-watermark span {
      font-size: 10.5px;
      font-weight: 800;
      color: #FDE68A;
    }
    /* أزرار التحكم بالشرائح */
    .lr-slide-controls {
      position: absolute;
      bottom: 84px;
      inset-inline: 12px;
      z-index: 45;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: rgba(11, 21, 38, 0.88);
      border: 1px solid rgba(255,255,255,0.18);
      padding: 6px 10px;
      border-radius: 14px;
      backdrop-filter: blur(8px);
      font-size: 12px;
    }
    /* شريط التحكم السفلي الاحترافي (زي Zoom) */
    .lr-dock {
      position: absolute;
      bottom: 0;
      inset-inline: 0;
      z-index: 55;
      padding: 8px 8px calc(env(safe-area-inset-bottom, 6px) + 8px);
      background: linear-gradient(0deg, rgba(4,9,20,0.96) 0%, rgba(4,9,20,0.82) 75%, rgba(4,9,20,0) 100%);
      display: flex;
      flex-direction: column;
      gap: 7px;
      transition: transform 0.25s ease, opacity 0.25s ease;
    }
    .live-room-box.hud-hidden .lr-dock {
      transform: translateY(115%);
      opacity: 0;
      pointer-events: none;
    }
    .lr-react-strip {
      display: flex;
      justify-content: center;
      gap: 8px;
    }
    .lr-react-btn {
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 999px;
      padding: 4px 11px;
      font-size: 14px;
      cursor: pointer;
      backdrop-filter: blur(6px);
    }
    .lr-dock-row {
      display: flex;
      align-items: center;
      justify-content: space-around;
      gap: 5px;
      background: rgba(15, 29, 53, 0.92);
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 16px;
      padding: 6px 5px;
      backdrop-filter: blur(10px);
    }
    .lr-dock-btn {
      position: relative;
      flex: 1;
      background: transparent;
      border: none;
      color: #E2E8F0;
      font-family: inherit;
      font-size: 10.5px;
      font-weight: 800;
      padding: 5px 2px;
      border-radius: 11px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      cursor: pointer;
    }
    .lr-dock-btn .ico { font-size: 17px; line-height: 1.1; }
    .lr-dock-btn.active { background: rgba(212,175,55,0.22); color: #FDE68A; }
    .lr-dock-btn.hand-on { background: #F59E0B; color: #0B1F3A; }
    .lr-dock-btn.danger { background: #DC2626; color: #fff; }
    .lr-dock-badge {
      position: absolute;
      top: 1px;
      inset-inline-end: 6px;
      background: #EF4444;
      color: #fff;
      font-size: 9.5px;
      font-weight: 800;
      min-width: 16px;
      height: 16px;
      line-height: 16px;
      text-align: center;
      border-radius: 999px;
      padding: 0 4px;
    }
    /* زر إظهار الأزرار عند وضع السينما الكامل */
    .lr-restore-hud-btn {
      position: absolute;
      bottom: 16px;
      inset-inline-end: 14px;
      z-index: 60;
      display: none;
      background: rgba(11,31,58,0.88);
      color: #FDE68A;
      border: 1.5px solid #D4AF37;
      border-radius: 999px;
      padding: 7px 13px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
      backdrop-filter: blur(8px);
    }
    .live-room-box.hud-hidden .lr-restore-hud-btn { display: inline-flex; align-items: center; gap: 5px; }
    /* القائمة السفلية المنزلقة (الشات / اليد / التصويت / الملفات / الحضور) */
    .lr-drawer {
      position: absolute;
      inset-inline: 0;
      bottom: 0;
      z-index: 80;
      height: 66dvh;
      max-height: 540px;
      background: #0D1A30;
      border-top: 2px solid rgba(212,175,55,0.65);
      border-radius: 20px 20px 0 0;
      display: flex;
      flex-direction: column;
      transform: translateY(105%);
      transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: 0 -10px 35px rgba(0,0,0,0.65);
    }
    @media (min-width: 880px) {
      .lr-drawer {
        inset-inline-start: auto;
        width: 400px;
        height: 100dvh;
        max-height: 100dvh;
        border-radius: 0;
        border-top: none;
        border-inline-start: 1px solid rgba(255,255,255,0.16);
      }
    }
    .lr-drawer.open { transform: translateY(0); }
    .lr-drawer-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 14px;
      background: #081224;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      border-radius: 18px 18px 0 0;
      flex-shrink: 0;
    }
    .lr-pane {
      flex: 1;
      overflow-y: auto;
      padding: 11px;
      display: none;
      flex-direction: column;
      gap: 8px;
    }
    .lr-pane.active { display: flex; }
    .lr-pinned {
      background: rgba(212,175,55,0.18);
      border: 1px solid rgba(212,175,55,0.55);
      border-radius: 10px;
      padding: 8px 10px;
      font-size: 12px;
      color: #FEF3C7;
    }
    .lr-chat-item {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.09);
      border-radius: 11px;
      padding: 8px 10px;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .lr-chat-item.is-q { border-color: #38BDF8; background: rgba(56,189,248,0.14); }
    .lr-chat-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #94A3B8;
      margin-bottom: 3px;
    }
    .lr-badge-role { font-size: 10px; padding: 1px 6px; border-radius: 999px; font-weight: 800; margin-inline-start: 4px; }
    .lr-badge-role.host { background: #2563EB; color: #fff; }
    .lr-badge-role.admin { background: #D4AF37; color: #0B1F3A; }
    .lr-chat-form {
      display: flex;
      gap: 6px;
      padding: 9px 10px calc(env(safe-area-inset-bottom, 6px) + 9px);
      background: #081224;
      border-top: 1px solid rgba(255,255,255,0.12);
      flex-shrink: 0;
      align-items: center;
    }
    .lr-chat-form input[type="text"] {
      flex: 1;
      background: rgba(255,255,255,0.1);
      border: 1px solid rgba(255,255,255,0.16);
      color: #fff;
      border-radius: 10px;
      padding: 9px 11px;
      font-family: inherit;
      font-size: 13px;
      outline: none;
    }
    .lr-mini-btn {
      background: rgba(255,255,255,0.14);
      color: #fff;
      border: none;
      border-radius: 9px;
      padding: 6px 10px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .lr-mini-btn.gold { background: #D4AF37; color: #0B1F3A; }
    .lr-mini-btn.danger { background: #DC2626; color: #fff; }
    .lr-mini-btn.success { background: #16A34A; color: #fff; }
    .lr-card-dark {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.11);
      border-radius: 12px;
      padding: 10px;
      font-size: 12.5px;
    }
    .lr-input-dark {
      width: 100%;
      box-sizing: border-box;
      background: rgba(255,255,255,0.09);
      border: 1px solid rgba(255,255,255,0.16);
      color: #fff;
      border-radius: 9px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 12.5px;
      margin-bottom: 7px;
    }
    /* حركة التفاعلات الطايرة على الشاشة */
    .lr-float-emoji {
      position: absolute;
      bottom: 92px;
      z-index: 65;
      font-size: 28px;
      pointer-events: none;
      animation: lrFloatUp 2.1s ease-out forwards;
    }
    @keyframes lrFloatUp {
      0% { transform: translateY(0) scale(0.7); opacity: 0.95; }
      60% { opacity: 1; }
      100% { transform: translateY(-230px) scale(1.35); opacity: 0; }
    }
  `;
  document.head.appendChild(st);
}

function toggleAiFabVisibility(hide) {
  const fab = document.getElementById("afaqAiFab");
  const drawer = document.getElementById("afaqAiDrawer");
  if (fab) fab.style.display = hide ? "none" : "";
  if (hide && drawer) drawer.classList.remove("open");
}

function cleanupRoom() {
  activeUnsubs.forEach((fn) => { try { fn(); } catch (_) {} });
  activeUnsubs = [];
  if (attendanceTimer) { clearInterval(attendanceTimer); attendanceTimer = null; }
  currentState = null;
  toggleAiFabVisibility(false);
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
}

export function closeLiveClassroom() {
  cleanupRoom();
  const modal = document.getElementById("liveClassroomModal");
  const shell = document.getElementById("liveClassroomShell");
  if (shell) shell.innerHTML = "";
  if (modal) modal.classList.add("hidden");
}

async function syncOnlineMinutesToBooking(courseId, uid, minutesPresent) {
  if (!courseId || courseId === "test_mode" || !uid) return;
  try {
    const snap = await getDocs(
      query(collection(db, "wallet_requests"), where("courseId", "==", courseId), where("userId", "==", uid))
    );
    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType === "course_booking" && b.status === "approved") {
        const prev = Number(b.onlineAttendanceMins || 0);
        if (minutesPresent > prev) {
          await updateDoc(doc(db, "wallet_requests", d.id), { onlineAttendanceMins: minutesPresent, lastOnlineSeenMs: Date.now() });
        }
      }
    }
  } catch (_) {}
}

export async function launchCourseLiveSession({
  sessionId,
  courseId = "",
  courseTitle = "محاضرة آفاق المباشرة",
  lectureTitle = "المحاضرة المباشرة",
  lectureNumber = 1,
  scheduledDate = "",
  startTime = "",
  endTime = "",
  externalMeetingUrl = "",
  status = "live"
}) {
  const user = auth.currentUser;
  if (!user) { toast("يرجى تسجيل الدخول أولاً"); return null; }
  const id = sessionId || `afaq_${courseId || "gen"}_lec${lectureNumber}_${Date.now()}`;
  const roomKey = `AfaqPlatformRoom_${id.replace(/[^a-zA-Z0-9]/g, "")}`;
  const ref = doc(db, "live_sessions", id);
  const snap = await getDoc(ref);
  const finalStatus = status === "test" ? "test" : status;

  if (!snap.exists()) {
    await setDoc(ref, {
      sessionId: id, courseId, courseTitle, lectureTitle, lectureNumber,
      scheduledDate, startTime, endTime, roomKey, externalMeetingUrl,
      trainerUid: user.uid,
      trainerName: user.displayName || user.email || "مدرب آفاق",
      trainerEmail: user.email || "",
      status: finalStatus, chatLocked: false, currentSlideIndex: 0,
      embedDeckUrl: "", pinnedMessage: null, activePoll: null,
      createdAt: serverTimestamp(),
      startedAt: finalStatus === "live" ? serverTimestamp() : null
    });
  } else if (finalStatus === "live" || finalStatus === "test") {
    await updateDoc(ref, { status: finalStatus, startedAt: serverTimestamp() });
  }
  await openLiveClassroom(id, { mode: "host" });
  return id;
}

export async function openLiveClassroom(sessionId, options = {}) {
  injectClassroomStyles();
  cleanupRoom();

  const user = auth.currentUser;
  if (!user) {
    toast("يرجى تسجيل الدخول لحضور المحاضرة المباشرة");
    document.getElementById("btnAuthHeader")?.click();
    return;
  }

  const modal = document.getElementById("liveClassroomModal");
  const shell = document.getElementById("liveClassroomShell");
  if (!modal || !shell) return;

  const sessionRef = doc(db, "live_sessions", sessionId);
  const [snap, logoUrl] = await Promise.all([getDoc(sessionRef), getOfficialOnlineLogo()]);
  if (!snap.exists()) { toast("لم يتم العثور على هذه المحاضرة"); return; }

  const initialData = snap.data();
  const isTestRoom = initialData.status === "test" || initialData.courseId === "test_mode";
  const isSuperAdmin = (user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  const isAdminMode = isSuperAdmin || options.mode === "admin_monitor" || options.mode === "admin_host";
  const isSilentMonitor = options.mode === "admin_monitor";
  const isHost = initialData.trainerUid === user.uid || isAdminMode;
  const displayName = user.displayName || (user.email ? user.email.split("@")[0] : "عضو آفاق");

  toggleAiFabVisibility(true);
  lastReactionTsSeen = Number(initialData.lastReaction?.ts || Date.now());

  currentState = {
    sessionId,
    session: initialData,
    slides: [],
    messages: [],
    hands: [],
    attendance: [],
    files: [],
    stageMode: "video",
    activeDrawer: null, // null | chat | hands | poll | files | people
    unreadChat: 0,
    lastMsgCount: 0,
    onlyQuestions: false,
    syncSlides: true,
    localSlideIdx: initialData.currentSlideIndex || 0,
    isHost,
    isAdminMode,
    isSilentMonitor,
    isTestRoom
  };

  modal.classList.remove("hidden");

  // رابط Jitsi محسن للموبايل: يلغي شاشة How do you want to join ويدخل مباشرة في المتصفح بملء الشاشة
  const jitsiRoom = encodeURIComponent(initialData.roomKey || `AfaqLive_${sessionId}`);
  const jitsiName = encodeURIComponent(isSilentMonitor ? "مراقبة جودة آفاق" : displayName);
  const jitsiParams = [
    `userInfo.displayName="${jitsiName}"`,
    `config.prejoinPageEnabled=false`,
    `config.disableDeepLinking=true`,
    `config.enableWelcomePage=false`,
    `config.startWithAudioMuted=${isSilentMonitor || !isHost ? "true" : "false"}`,
    `config.startWithVideoMuted=${isSilentMonitor || !isHost ? "true" : "false"}`,
    `interfaceConfig.MOBILE_APP_PROMO=false`,
    `interfaceConfig.SHOW_JITSI_WATERMARK=false`,
    `interfaceConfig.SHOW_WATERMARK_FOR_GUESTS=false`,
    `interfaceConfig.HIDE_INVITE_MORE_HEADER=true`
  ].join("&");
  const jitsiUrl = `https://meet.jit.si/${jitsiRoom}#${jitsiParams}`;

  shell.innerHTML = `
    <div class="lr-full-canvas" id="lrCanvasRoot">
      <!-- الشريط العلوي الزجاجي العائم -->
      <div class="lr-float-top">
        <div class="lr-top-row">
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <span id="lrStatusBadge" class="lr-live-pill ${isTestRoom ? "test" : ""}">${isTestRoom ? "🧪 تجريبي خاص" : "🔴 لايف"}</span>
              ${isAdminMode ? `<span class="lr-admin-pill">${isSilentMonitor ? "👁️ مراقبة" : "🛡️ إدارة"}</span>` : ""}
              <strong style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(initialData.courseTitle || "محاضرة آفاق")}</strong>
            </div>
            <div style="font-size:10.5px;color:#CBD5E1;margin-top:2px">
              ${esc(initialData.trainerName || "مدرب آفاق")} • الحضور: <b id="lrAttendCount">0</b>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0">
            ${isHost && !isTestRoom ? `<button type="button" id="lrStartLiveBtn" class="lr-mini-btn success">▶ لايف</button>` : ""}
            ${isHost && !isTestRoom ? `<button type="button" id="lrEndBtn" class="lr-mini-btn danger">إنهاء</button>` : ""}
            <button type="button" id="lrFullscreenBtn" class="lr-mini-btn" title="ملء الشاشة الكامل">⛶</button>
          </div>
        </div>

        <div class="lr-mode-bar">
          <button type="button" class="lr-mode-chip active" data-stage="video">🎥 البث المباشر (فيديو/شاشة)</button>
          <button type="button" class="lr-mode-chip" data-stage="slides">📊 البرزنتيشن (<span id="lrSlidesCount">0</span>)</button>
          <button type="button" class="lr-mode-chip" data-stage="embed">📄 عرض PDF / شرائح</button>
          <button type="button" class="lr-mode-chip" id="lrToggleHudBtn">👁️ وضع السينما الكامل</button>
          ${initialData.externalMeetingUrl ? `<a href="${esc(initialData.externalMeetingUrl)}" target="_blank" rel="noopener" class="lr-mode-chip" style="text-decoration:none">🔗 رابط خارجي</a>` : ""}
        </div>
      </div>

      <!-- لوجو آفاق الرسمي الإجباري ثابت دائماً على شاشة العرض -->
      <div class="lr-afaq-watermark">
        <img src="${esc(logoUrl)}" alt="Afaq" />
        <span>منصة آفاق | Afaq</span>
      </div>

      <!-- 1. الفيديو المباشر بملء الشاشة -->
      <div class="lr-video-wrap" id="lrVideoWrap">
        <iframe
          id="lrVideoFrame"
          src="${jitsiUrl}"
          allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
          allowfullscreen
        ></iframe>
      </div>

      <!-- 2. شرائح البرزنتيشن المتزامنة بملء الشاشة -->
      <div class="lr-slides-wrap" id="lrSlidesWrap" style="display:none">
        <div id="lrSlideStageInner" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#94A3B8;font-size:13.5px;padding:18px;text-align:center">
          لا توجد شرائح Presentation مرفوعة بعد.
        </div>
        <div class="lr-slide-controls">
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" id="lrPrevSlide" class="lr-mini-btn">السابق</button>
            <span id="lrSlideIndicator" style="font-weight:800;font-size:12px">0 / 0</span>
            <button type="button" id="lrNextSlide" class="lr-mini-btn">التالي</button>
          </div>
          <div>
            ${isHost
              ? `<label class="lr-mini-btn gold" style="cursor:pointer">+ رفع شرائح (بلوجو آفاق)<input type="file" id="lrSlideFileInput" accept="image/*" multiple style="display:none" /></label>`
              : `<button type="button" id="lrSyncToggle" class="lr-mini-btn gold">🔄 متزامن</button>`}
          </div>
        </div>
      </div>

      <!-- 3. عرض PDF / Google Slides بملء الشاشة -->
      <div class="lr-slides-wrap" id="lrEmbedWrap" style="display:none;padding-top:90px;padding-bottom:84px">
        <div id="lrEmbedContent" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#94A3B8;font-size:13px;text-align:center;padding:14px">
          لم يتم إضافة رابط عرض PDF أو Google Slides بعد.
        </div>
      </div>

      <!-- زر استرجاع الأزرار في وضع السينما الكامل -->
      <button type="button" id="lrRestoreHudBtn" class="lr-restore-hud-btn">☰ إظهار أدوات القاعة</button>

      <!-- الشريط السفلي الاحترافي (زي Zoom) -->
      <div class="lr-dock">
        <div class="lr-react-strip">
          <button type="button" class="lr-react-btn" data-react="👍">👍</button>
          <button type="button" class="lr-react-btn" data-react="👏">👏</button>
          <button type="button" class="lr-react-btn" data-react="❤️">❤️</button>
          <button type="button" class="lr-react-btn" data-react="🔥">🔥</button>
        </div>

        <div class="lr-dock-row">
          <button type="button" class="lr-dock-btn" data-open-drawer="chat" id="lrDockChat">
            <span class="ico">💬</span><span>الشات</span>
            <span class="lr-dock-badge" id="lrUnreadBadge" style="display:none">0</span>
          </button>
          <button type="button" class="lr-dock-btn" id="lrRaiseHandBtn">
            <span class="ico">✋</span><span id="lrRaiseHandLbl">رفع اليد</span>
            <span class="lr-dock-badge" id="lrHandsBadge" style="display:none">0</span>
          </button>
          <button type="button" class="lr-dock-btn" data-open-drawer="poll" id="lrDockPoll">
            <span class="ico">📊</span><span>تصويت</span>
            <span class="lr-dock-badge" id="lrPollDot" style="display:none">!</span>
          </button>
          <button type="button" class="lr-dock-btn" data-open-drawer="files">
            <span class="ico">📁</span><span>الملفات</span>
          </button>
          <button type="button" class="lr-dock-btn" data-open-drawer="people">
            <span class="ico">👥</span><span>الحضور</span>
          </button>
          <button type="button" class="lr-dock-btn danger" id="lrLeaveBottomBtn">
            <span class="ico">🚪</span><span>خروج</span>
          </button>
        </div>
      </div>

      <!-- القائمة السفلية المنزلقة (الشات / رفع اليد / التصويت المباشر / الملفات / الحضور) -->
      <div class="lr-drawer" id="lrDrawer">
        <div class="lr-drawer-head">
          <strong id="lrDrawerTitle" style="font-size:14px;color:#FDE68A">💬 شات المحاضرة</strong>
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="lr-mini-btn" data-open-drawer="hands" style="font-size:11px">✋ الطابور (<span id="lrHandsCount">0</span>)</button>
            <button type="button" class="lr-mini-btn danger" id="lrCloseDrawerBtn">✕ إغلاق</button>
          </div>
        </div>

        <!-- 1. الشات -->
        <div class="lr-pane" id="lrPane-chat">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <button type="button" id="lrFilterQBtn" class="lr-mini-btn">❓ الأسئلة فقط</button>
            ${isHost ? `<button type="button" id="lrLockChatBtn" class="lr-mini-btn">🔓 الشات مفتوح</button>` : `<span id="lrChatStatusHint" style="font-size:11px;color:#94A3B8"></span>`}
          </div>
          <div id="lrPinnedBox" class="lr-pinned" style="display:none"></div>
          <div id="lrChatList" style="display:flex;flex-direction:column;gap:7px"></div>
        </div>

        <!-- 2. طابور رفع اليد -->
        <div class="lr-pane" id="lrPane-hands">
          <div style="font-size:12px;color:#CBD5E1">قائمة المتدربين الرافعين أيديهم بالترتيب:</div>
          <div id="lrHandsList" style="display:flex;flex-direction:column;gap:7px"></div>
        </div>

        <!-- 3. استفتاء وتصويت مباشر داخل المحاضرة (Live Poll) -->
        <div class="lr-pane" id="lrPane-poll">
          ${isHost ? `
            <div class="lr-card-dark" style="border-color:rgba(212,175,55,0.45)">
              <div style="font-weight:800;font-size:12.5px;color:#FDE68A;margin-bottom:7px">📊 إطلاق استفتاء سريع للمتدربين الآن</div>
              <input type="text" id="lrPollQ" class="lr-input-dark" placeholder="سؤال الاستفتاء (مثلاً: هل النقطة السابقة واضحة؟)" />
              <input type="text" id="lrPollOpts" class="lr-input-dark" value="نعم واضحة تماماً، أحتاج إعادة سريعة، لدي سؤال" placeholder="الخيارات مفصولة بفاصلة (،)" />
              <button type="button" id="lrLaunchPollBtn" class="lr-mini-btn gold" style="width:100%">🚀 إطلاق التصويت للجميع</button>
            </div>
          ` : ""}
          <div id="lrPollBox"></div>
        </div>

        <!-- 4. الملفات وعرض PDF -->
        <div class="lr-pane" id="lrPane-files">
          ${isHost ? `
            <div class="lr-card-dark">
              <div style="font-weight:800;font-size:12px;color:#FDE68A;margin-bottom:7px">➕ إضافة ملف / رابط PDF أو Google Slides</div>
              <input type="text" id="lrFileTitle" class="lr-input-dark" placeholder="عنوان الملف" />
              <input type="url" id="lrFileUrl" class="lr-input-dark" placeholder="رابط Google Drive / PDF / Google Slides" />
              <div style="display:flex;gap:6px">
                <button type="button" id="lrAddFileBtn" class="lr-mini-btn gold" style="flex:1">حفظ بالملفات</button>
                <button type="button" id="lrSetEmbedBtn" class="lr-mini-btn" style="flex:1">عرضه بملء الشاشة</button>
              </div>
            </div>
          ` : ""}
          <div id="lrFilesList" style="display:flex;flex-direction:column;gap:7px"></div>
        </div>

        <!-- 5. الحضور التلقائي -->
        <div class="lr-pane" id="lrPane-people">
          <div style="font-size:12px;color:#94A3B8">يتم تسجيل حضور المتدربين ومزامنة الدقايق تلقائياً لاعتماد شهادة آفاق.</div>
          <div id="lrPeopleList" style="display:flex;flex-direction:column;gap:6px"></div>
        </div>

        <!-- نموذج كتابة رسالة في الشات (يظهر عند فتح الشات) -->
        <form class="lr-chat-form" id="lrChatForm" style="display:none">
          <label style="display:flex;align-items:center;gap:3px;font-size:11px;color:#CBD5E1;cursor:pointer;flex-shrink:0" title="تمييز كسؤال">
            <input type="checkbox" id="lrIsQuestion" />
            <span>❓</span>
          </label>
          <input type="text" id="lrChatInput" placeholder="اكتب رسالة أو سؤالاً في المحاضرة..." autocomplete="off" />
          <button type="submit" class="lr-mini-btn gold">إرسال</button>
        </form>
      </div>
    </div>
  `;

  // === تسجيل الحضور التلقائي ===
  if (!isSilentMonitor && !isTestRoom) {
    const attRef = doc(db, "live_sessions", sessionId, "attendance", user.uid);
    let mins = 1;
    try {
      const oldAtt = await getDoc(attRef);
      if (oldAtt.exists()) mins = Number(oldAtt.data().minutesPresent || 1);
      await setDoc(attRef, {
        uid: user.uid, name: displayName, email: user.email || "",
        role: isAdminMode ? "admin" : (isHost ? "host" : "student"),
        joinedAt: oldAtt.exists() ? oldAtt.data().joinedAt : serverTimestamp(),
        lastSeenAt: serverTimestamp(), minutesPresent: mins, present: true
      }, { merge: true });
      if (!isHost) syncOnlineMinutesToBooking(initialData.courseId, user.uid, mins);
    } catch (_) {}

    attendanceTimer = setInterval(async () => {
      mins += 1;
      try {
        await updateDoc(attRef, { minutesPresent: mins, lastSeenAt: serverTimestamp(), present: true });
        if (!isHost) syncOnlineMinutesToBooking(initialData.courseId, user.uid, mins);
      } catch (_) {}
    }, 60000);
  }

  // === وظائف واجهة ملء الشاشة ===
  const drawerEl = shell.querySelector("#lrDrawer");
  const drawerTitleEl = shell.querySelector("#lrDrawerTitle");
  const chatFormEl = shell.querySelector("#lrChatForm");
  const DRAWER_TITLES = {
    chat: "💬 شات المحاضرة المباشر",
    hands: "✋ طابور رفع اليد",
    poll: "📊 التصويت والاستفتاء المباشر",
    files: "📁 ملفات وعروض المحاضرة",
    people: "👥 كشف الحضور التلقائي"
  };

  function openDrawer(paneKey) {
    if (currentState.activeDrawer === paneKey) {
      closeDrawer();
      return;
    }
    currentState.activeDrawer = paneKey;
    drawerEl.classList.add("open");
    drawerTitleEl.textContent = DRAWER_TITLES[paneKey] || "";
    shell.querySelectorAll(".lr-pane").forEach((p) => p.classList.toggle("active", p.id === `lrPane-${paneKey}`));
    shell.querySelectorAll("[data-open-drawer]").forEach((b) => b.classList.toggle("active", b.dataset.openDrawer === paneKey));
    chatFormEl.style.display = paneKey === "chat" ? "flex" : "none";
    if (paneKey === "chat") {
      currentState.unreadChat = 0;
      const b = shell.querySelector("#lrUnreadBadge");
      if (b) b.style.display = "none";
    }
  }

  function closeDrawer() {
    currentState.activeDrawer = null;
    drawerEl.classList.remove("open");
    shell.querySelectorAll("[data-open-drawer]").forEach((b) => b.classList.remove("active"));
  }

  function switchStage(mode) {
    currentState.stageMode = mode;
    shell.querySelectorAll(".lr-mode-chip[data-stage]").forEach((b) => b.classList.toggle("active", b.dataset.stage === mode));
    shell.querySelector("#lrVideoWrap").style.display = mode === "video" ? "flex" : "none";
    shell.querySelector("#lrSlidesWrap").style.display = mode === "slides" ? "flex" : "none";
    shell.querySelector("#lrEmbedWrap").style.display = mode === "embed" ? "flex" : "none";
  }

  function spawnFloatingEmoji(emoji) {
    const root = shell.querySelector("#lrCanvasRoot");
    if (!root) return;
    const sp = document.createElement("span");
    sp.className = "lr-float-emoji";
    sp.textContent = emoji;
    sp.style.left = `${18 + Math.round(Math.random() * 64)}%`;
    root.appendChild(sp);
    setTimeout(() => sp.remove(), 2200);
  }

  function renderSlides() {
    const slides = currentState.slides;
    const countEl = shell.querySelector("#lrSlidesCount");
    const indEl = shell.querySelector("#lrSlideIndicator");
    const inner = shell.querySelector("#lrSlideStageInner");
    if (countEl) countEl.textContent = String(slides.length);

    if (!slides.length) {
      if (indEl) indEl.textContent = "0 / 0";
      if (inner) inner.innerHTML = `لا توجد شرائح Presentation بعد.<br/>${isHost ? "اضغط «+ رفع شرائح» وسيُدمج لوجو آفاق تلقائياً على كل شريحة." : "بانتظار رفع المدرب لشرائح العرض."}`;
      return;
    }

    const idx = Math.max(0, Math.min(slides.length - 1, currentState.syncSlides && !isHost ? (currentState.session.currentSlideIndex || 0) : currentState.localSlideIdx));
    currentState.localSlideIdx = idx;
    const slide = slides[idx];
    if (indEl) indEl.textContent = `${idx + 1} / ${slides.length}`;
    if (inner) {
      inner.innerHTML = `<img src="${slide.imageData}" alt="شريحة" class="lr-slide-img" id="lrActiveSlideImg" />`;
      inner.querySelector("#lrActiveSlideImg")?.addEventListener("click", () => shell.classList.toggle("hud-hidden"));
    }
  }

  function renderEmbed() {
    const url = currentState.session.embedDeckUrl || "";
    const box = shell.querySelector("#lrEmbedContent");
    if (!box) return;
    if (!url) {
      box.innerHTML = `لم يتم إضافة رابط PDF أو Google Slides بعد.${isHost ? "<br/>أضفه من زر «📁 الملفات» بالأسفل واضغط «عرضه بملء الشاشة»." : ""}`;
      return;
    }
    const embedSrc = url.includes("drive.google.com") && url.includes("/view") ? url.replace("/view", "/preview") : url;
    box.innerHTML = `<iframe src="${esc(embedSrc)}" class="lr-embed-iframe" allowfullscreen></iframe>`;
  }

  function renderPoll() {
    const poll = currentState.session.activePoll;
    const box = shell.querySelector("#lrPollBox");
    const dot = shell.querySelector("#lrPollDot");
    if (dot) dot.style.display = poll && poll.active ? "inline-block" : "none";
    if (!box) return;
    if (!poll || !poll.question) {
      box.innerHTML = `<div style="color:#64748B;font-size:12.5px;text-align:center;padding:18px 0">لا يوجد تصويت نشط حالياً.</div>`;
      return;
    }
    const votes = poll.votes || {};
    const myVote = votes[user.uid];
    const total = Object.keys(votes).length;
    box.innerHTML = `
      <div class="lr-card-dark" style="border-color:#D4AF37">
        <div style="font-weight:800;font-size:13.5px;color:#FDE68A;margin-bottom:8px">📊 ${esc(poll.question)}</div>
        ${(poll.options || []).map((opt, idx) => {
          const count = Object.values(votes).filter((v) => v === idx).length;
          const pct = total ? Math.round((count / total) * 100) : 0;
          return `
            <button type="button" class="lr-mini-btn" data-vote-idx="${idx}" style="width:100%;text-align:start;margin-bottom:6px;padding:8px 10px;background:${myVote === idx ? "rgba(212,175,55,0.28)" : "rgba(255,255,255,0.08)"};border:1px solid ${myVote === idx ? "#D4AF37" : "rgba(255,255,255,0.12)"}">
              <div style="display:flex;justify-content:space-between;font-size:12px">
                <span>${myVote === idx ? "✅ " : ""}${esc(opt)}</span>
                <span>${pct}% (${count})</span>
              </div>
              <div style="height:4px;background:rgba(255,255,255,0.12);border-radius:99px;margin-top:5px;overflow:hidden">
                <div style="height:100%;width:${pct}%;background:#D4AF37"></div>
              </div>
            </button>
          `;
        }).join("")}
        <div style="font-size:11px;color:#94A3B8;margin-top:4px">إجمالي المصوّتين: ${total}</div>
      </div>
    `;
    box.querySelectorAll("[data-vote-idx]").forEach((b) => {
      b.addEventListener("click", async () => {
        await updateDoc(sessionRef, { [`activePoll.votes.${user.uid}`]: Number(b.dataset.voteIdx) });
        toast("تم تسجيل تصويتك ✅");
      });
    });
  }

  function renderChat() {
    const list = shell.querySelector("#lrChatList");
    const pinnedBox = shell.querySelector("#lrPinnedBox");
    if (!list) return;

    const pin = currentState.session.pinnedMessage;
    if (pinnedBox) {
      if (pin && pin.text) {
        pinnedBox.style.display = "block";
        pinnedBox.innerHTML = `📌 <strong>مثبّت (${esc(pin.author || "الإدارة")}):</strong> ${esc(pin.text)}`;
      } else pinnedBox.style.display = "none";
    }

    const filtered = currentState.onlyQuestions ? currentState.messages.filter((m) => m.isQuestion) : currentState.messages;
    if (!filtered.length) {
      list.innerHTML = `<div style="text-align:center;color:#64748B;font-size:12px;padding:18px 0">لا توجد رسائل بعد — ابدأ التفاعل!</div>`;
      return;
    }

    list.innerHTML = filtered.map((m) => {
      const roleTag = m.roleBadge === "admin"
        ? `<span class="lr-badge-role admin">إدارة آفاق</span>`
        : m.roleBadge === "host" ? `<span class="lr-badge-role host">المحاضر</span>` : "";
      return `
        <div class="lr-chat-item ${m.isQuestion ? "is-q" : ""}">
          <div class="lr-chat-meta">
            <span><strong style="color:#F8FAFC">${esc(m.name)}</strong>${roleTag} ${m.isQuestion ? "❓" : ""}</span>
            ${isHost ? `<button type="button" class="lr-mini-btn" style="padding:2px 6px;font-size:10px" data-pin-id="${esc(m.id)}">📌</button>` : ""}
          </div>
          <div>${esc(m.text)}</div>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-pin-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const msg = currentState.messages.find((x) => x.id === btn.dataset.pinId);
        if (!msg) return;
        await updateDoc(sessionRef, { pinnedMessage: { text: msg.text, author: msg.name } });
        toast("تم تثبيت الرسالة 📌");
      });
    });

    const pane = shell.querySelector("#lrPane-chat");
    if (pane) pane.scrollTop = pane.scrollHeight;
  }

  function renderHands() {
    const hands = currentState.hands;
    const cnt = shell.querySelector("#lrHandsCount");
    const badge = shell.querySelector("#lrHandsBadge");
    const box = shell.querySelector("#lrHandsList");
    const btn = shell.querySelector("#lrRaiseHandBtn");
    const lbl = shell.querySelector("#lrRaiseHandLbl");
    if (cnt) cnt.textContent = String(hands.length);
    if (badge) {
      badge.textContent = String(hands.length);
      badge.style.display = hands.length ? "inline-block" : "none";
    }

    const myHand = hands.find((h) => h.uid === user.uid);
    if (btn && lbl) {
      btn.classList.toggle("hand-on", !!myHand);
      lbl.textContent = myHand ? (myHand.status === "speaking" ? "دورك 🎤" : "إنزال") : "رفع اليد";
    }

    if (!box) return;
    if (!hands.length) {
      box.innerHTML = `<div style="color:#64748B;font-size:12px;text-align:center;padding:16px 0">لا يوجد متدربون رافعون أيديهم حالياً.</div>`;
      return;
    }
    box.innerHTML = hands.map((h, i) => `
      <div class="lr-card-dark" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div>
          <strong>${i + 1}. ${esc(h.name)}</strong>
          <div style="font-size:11px;color:${h.status === "speaking" ? "#4ADE80" : "#FDE68A"}">${h.status === "speaking" ? "🎤 سُمح له بالتحدث" : "✋ في انتظار الإذن"}</div>
        </div>
        ${isHost ? `<div style="display:flex;gap:4px"><button type="button" class="lr-mini-btn success" data-hand-speak="${esc(h.uid)}">🎤 إذن</button><button type="button" class="lr-mini-btn danger" data-hand-drop="${esc(h.uid)}">إنزال</button></div>` : ""}
      </div>
    `).join("");

    box.querySelectorAll("[data-hand-speak]").forEach((b) => b.addEventListener("click", () => updateDoc(doc(db, "live_sessions", sessionId, "hands", b.dataset.handSpeak), { status: "speaking" })));
    box.querySelectorAll("[data-hand-drop]").forEach((b) => b.addEventListener("click", () => deleteDoc(doc(db, "live_sessions", sessionId, "hands", b.dataset.handDrop))));
  }

  function renderFiles() {
    const box = shell.querySelector("#lrFilesList");
    if (!box) return;
    if (!currentState.files.length) {
      box.innerHTML = `<div style="color:#64748B;font-size:12px;text-align:center;padding:16px 0">لا توجد ملفات مرفقة بعد.</div>`;
      return;
    }
    box.innerHTML = currentState.files.map((f) => `
      <div class="lr-card-dark" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="min-width:0">
          <div style="font-weight:800;font-size:12.5px">📄 ${esc(f.title)}</div>
          <div style="font-size:11px;color:#94A3B8">أضافه: ${esc(f.addedBy || "المحاضر")}</div>
        </div>
        <a href="${esc(f.url)}" target="_blank" rel="noopener" class="lr-mini-btn gold" style="text-decoration:none;flex-shrink:0">فتح</a>
      </div>
    `).join("");
  }

  function renderPeople() {
    const people = currentState.attendance;
    const cnt = shell.querySelector("#lrAttendCount");
    const box = shell.querySelector("#lrPeopleList");
    if (cnt) cnt.textContent = String(people.length);
    if (!box) return;
    if (!people.length) {
      box.innerHTML = `<div style="color:#64748B;font-size:12px;text-align:center;padding:16px 0">لا يوجد حضور مسجل بعد.</div>`;
      return;
    }
    box.innerHTML = people.map((p) => `
      <div class="lr-card-dark" style="display:flex;justify-content:space-between;align-items:center">
        <div><strong>${esc(p.name)}</strong><div style="font-size:11px;color:#94A3B8">${p.role === "host" ? "المحاضر" : p.role === "admin" ? "إدارة آفاق" : "متدرب"}</div></div>
        <span style="font-size:11.5px;font-weight:800;color:#4ADE80">✅ ${Number(p.minutesPresent || 1)} دقيقة</span>
      </div>
    `).join("");
  }

  // === الأحداث ===
  shell.querySelector("#lrLeaveBottomBtn")?.addEventListener("click", closeLiveClassroom);
  shell.querySelector("#lrCloseDrawerBtn")?.addEventListener("click", closeDrawer);
  shell.querySelectorAll("[data-open-drawer]").forEach((b) => b.addEventListener("click", () => openDrawer(b.dataset.openDrawer)));
  shell.querySelectorAll(".lr-mode-chip[data-stage]").forEach((b) => b.addEventListener("click", () => switchStage(b.dataset.stage)));

  shell.querySelector("#lrToggleHudBtn")?.addEventListener("click", () => {
    closeDrawer();
    shell.classList.add("hud-hidden");
  });
  shell.querySelector("#lrRestoreHudBtn")?.addEventListener("click", () => shell.classList.remove("hud-hidden"));

  shell.querySelector("#lrFullscreenBtn")?.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      modal.requestFullscreen?.().catch(() => {
        shell.classList.toggle("hud-hidden");
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  // تفاعلات لايف طايرة للجميع
  shell.querySelectorAll("[data-react]").forEach((b) => {
    b.addEventListener("click", () => {
      const emoji = b.dataset.react;
      spawnFloatingEmoji(emoji);
      updateDoc(sessionRef, { lastReaction: { emoji, ts: Date.now(), by: user.uid } }).catch(() => {});
    });
  });

  // إطلاق استفتاء مباشر
  shell.querySelector("#lrLaunchPollBtn")?.addEventListener("click", async () => {
    const q = shell.querySelector("#lrPollQ")?.value.trim();
    const opts = (shell.querySelector("#lrPollOpts")?.value || "").split(/[،,]/).map((x) => x.trim()).filter(Boolean);
    if (!q || opts.length < 2) return toast("اكتب السؤال وخيارين على الأقل مفصولين بفاصلة");
    await updateDoc(sessionRef, { activePoll: { question: q, options: opts, votes: {}, active: true, createdAtMs: Date.now() } });
    shell.querySelector("#lrPollQ").value = "";
    toast("تم إطلاق التصويت للجميع 📊");
  });

  async function changeSlide(delta) {
    if (!currentState.slides.length) return;
    const next = Math.max(0, Math.min(currentState.slides.length - 1, currentState.localSlideIdx + delta));
    currentState.localSlideIdx = next;
    renderSlides();
    if (isHost) await updateDoc(sessionRef, { currentSlideIndex: next });
  }
  shell.querySelector("#lrPrevSlide")?.addEventListener("click", () => changeSlide(-1));
  shell.querySelector("#lrNextSlide")?.addEventListener("click", () => changeSlide(1));
  shell.querySelector("#lrSyncToggle")?.addEventListener("click", (e) => {
    currentState.syncSlides = !currentState.syncSlides;
    e.currentTarget.textContent = currentState.syncSlides ? "🔄 متزامن" : "🔓 تصفح حر";
    renderSlides();
  });

  shell.querySelector("#lrSlideFileInput")?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    toast(`جاري دمج لوجو آفاق الإجباري ورفع ${files.length} شريحة...`);
    let baseOrder = currentState.slides.length;
    for (const file of files) {
      try {
        const imageData = await compressSlideWithMandatoryAfaqLogo(file);
        await addDoc(collection(db, "live_sessions", sessionId, "slides"), {
          order: ++baseOrder, title: file.name, imageData, hasMandatoryAfaqLogo: true, createdAt: serverTimestamp()
        });
      } catch (_) {}
    }
    e.target.value = "";
    toast("تم رفع الشرائح بلوجو آفاق الرسمي ✅");
    switchStage("slides");
  });

  shell.querySelector("#lrAddFileBtn")?.addEventListener("click", async () => {
    const title = shell.querySelector("#lrFileTitle")?.value.trim();
    const url = shell.querySelector("#lrFileUrl")?.value.trim();
    if (!title || !url) return toast("أدخل عنوان الملف والرابط أولاً");
    await addDoc(collection(db, "live_sessions", sessionId, "files"), { title, url, addedBy: displayName, createdAt: serverTimestamp() });
    shell.querySelector("#lrFileTitle").value = "";
    shell.querySelector("#lrFileUrl").value = "";
    toast("تمت إضافة الملف ✅");
  });

  shell.querySelector("#lrSetEmbedBtn")?.addEventListener("click", async () => {
    const url = shell.querySelector("#lrFileUrl")?.value.trim();
    if (!url) return toast("ضع رابط الـ PDF أو Google Slides أولاً");
    await updateDoc(sessionRef, { embedDeckUrl: url });
    closeDrawer();
    switchStage("embed");
    toast("تم العرض بملء الشاشة للجميع ✅");
  });

  shell.querySelector("#lrFilterQBtn")?.addEventListener("click", (e) => {
    currentState.onlyQuestions = !currentState.onlyQuestions;
    e.currentTarget.classList.toggle("gold", currentState.onlyQuestions);
    renderChat();
  });

  shell.querySelector("#lrLockChatBtn")?.addEventListener("click", async () => {
    const nextLock = !currentState.session.chatLocked;
    await updateDoc(sessionRef, { chatLocked: nextLock });
    toast(nextLock ? "تم قفل الشات للطلاب 🔒" : "تم فتح الشات للجميع 🔓");
  });

  shell.querySelector("#lrChatForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = shell.querySelector("#lrChatInput");
    const isQ = shell.querySelector("#lrIsQuestion")?.checked || false;
    const text = inp.value.trim();
    if (!text) return;
    if (currentState.session.chatLocked && !isHost) return toast("الشات مغلق مؤقتاً");
    inp.value = "";
    if (shell.querySelector("#lrIsQuestion")) shell.querySelector("#lrIsQuestion").checked = false;
    await addDoc(collection(db, "live_sessions", sessionId, "messages"), {
      uid: user.uid, name: displayName,
      roleBadge: isAdminMode ? "admin" : (isHost ? "host" : "student"),
      text, isQuestion: isQ, createdAt: serverTimestamp()
    });
  });

  shell.querySelector("#lrRaiseHandBtn")?.addEventListener("click", async () => {
    if (isHost) { openDrawer("hands"); return; }
    const myRef = doc(db, "live_sessions", sessionId, "hands", user.uid);
    const exists = currentState.hands.some((h) => h.uid === user.uid);
    if (exists) { await deleteDoc(myRef); toast("تم إنزال اليد"); }
    else { await setDoc(myRef, { uid: user.uid, name: displayName, status: "raised", raisedAt: serverTimestamp() }); toast("تم رفع اليد ✋"); }
  });

  shell.querySelector("#lrStartLiveBtn")?.addEventListener("click", async () => {
    if (isTestRoom) return;
    await updateDoc(sessionRef, { status: "live", startedAt: serverTimestamp() });
    toast("المحاضرة الآن في وضع البث المباشر 🔴");
  });

  shell.querySelector("#lrEndBtn")?.addEventListener("click", async () => {
    if (!confirm("هل تريد إنهاء البث المباشر لهذه المحاضرة للجميع؟")) return;
    await updateDoc(sessionRef, { status: "ended", endedAt: serverTimestamp() });
    toast("تم إنهاء المحاضرة ✅");
    closeLiveClassroom();
  });

  // === الاستماع اللحظي من Firestore ===
  activeUnsubs.push(
    onSnapshot(sessionRef, (s) => {
      if (!s.exists() || !currentState) return;
      currentState.session = s.data();
      const badge = shell.querySelector("#lrStatusBadge");
      if (badge) {
        const st = currentState.session.status || "live";
        badge.className = "lr-live-pill " + (st === "live" ? "" : st);
        badge.textContent = st === "test" ? "🧪 تجريبي خاص" : st === "live" ? "🔴 لايف" : st === "ended" ? "✅ منتهية" : "🕒 مجدولة";
      }
      const lockBtn = shell.querySelector("#lrLockChatBtn");
      if (lockBtn) lockBtn.textContent = currentState.session.chatLocked ? "🔒 الشات مغلق" : "🔓 الشات مفتوح";
      const hint = shell.querySelector("#lrChatStatusHint");
      if (hint) hint.textContent = currentState.session.chatLocked ? "🔒 الشات مغلق مؤقتاً" : "";

      const rx = currentState.session.lastReaction;
      if (rx && rx.ts > lastReactionTsSeen && rx.by !== user.uid) {
        lastReactionTsSeen = rx.ts;
        spawnFloatingEmoji(rx.emoji || "👏");
      }

      renderSlides();
      renderEmbed();
      renderChat();
      renderPoll();
    })
  );

  activeUnsubs.push(onSnapshot(query(collection(db, "live_sessions", sessionId, "slides"), orderBy("order", "asc")), (snap) => {
    if (!currentState) return;
    currentState.slides = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderSlides();
  }));

  activeUnsubs.push(onSnapshot(query(collection(db, "live_sessions", sessionId, "messages"), orderBy("createdAt", "asc")), (snap) => {
    if (!currentState) return;
    const prev = currentState.lastMsgCount;
    currentState.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    currentState.lastMsgCount = currentState.messages.length;
    if (currentState.activeDrawer !== "chat" && currentState.messages.length > prev && prev > 0) {
      currentState.unreadChat += (currentState.messages.length - prev);
      const b = shell.querySelector("#lrUnreadBadge");
      if (b) { b.textContent = String(currentState.unreadChat); b.style.display = "inline-block"; }
    }
    renderChat();
  }));

  activeUnsubs.push(onSnapshot(query(collection(db, "live_sessions", sessionId, "hands"), orderBy("raisedAt", "asc")), (snap) => {
    if (!currentState) return;
    currentState.hands = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderHands();
  }));

  activeUnsubs.push(onSnapshot(collection(db, "live_sessions", sessionId, "files"), (snap) => {
    if (!currentState) return;
    currentState.files = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderFiles();
  }));

  activeUnsubs.push(onSnapshot(collection(db, "live_sessions", sessionId, "attendance"), (snap) => {
    if (!currentState) return;
    currentState.attendance = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderPeople();
  }));
}

window.AfaqLiveRoom = {
  openLiveClassroom,
  launchCourseLiveSession,
  closeLiveClassroom
};
