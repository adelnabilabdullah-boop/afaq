/* ===== Afaq Live Classroom (Mandatory Afaq Logo on Slides & Stage + Zoom-style Video + Synced Presentation + Auto Attendance Sync) ===== */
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

// ضغط شريحة البرزنتيشن + طباعة لوجو وشريط «منصة آفاق | Afaq» إجبارياً داخل الصورة نفسها
async function compressSlideWithMandatoryAfaqLogo(file, maxW = 1120, quality = 0.76) {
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

        // رسم شارة ولوجو منصة آفاق الإجباري في أعلى يمين الشريحة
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

        // علامة مائية خفيفة في منتصف الشريحة لحماية الحقوق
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
  if (document.getElementById("afaq-live-room-css")) return;
  const st = document.createElement("style");
  st.id = "afaq-live-room-css";
  st.textContent = `
    #liveClassroomModal {
      padding: 0 !important;
      align-items: stretch !important;
      justify-content: center !important;
      background: #07101E !important;
    }
    .live-room-box {
      width: 100% !important;
      max-width: 1120px !important;
      height: 100dvh !important;
      max-height: 100dvh !important;
      border-radius: 0 !important;
      background: #0B1526 !important;
      color: #F8FAFC !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      padding: 0 !important;
    }
    .lr-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      background: #0F1D35;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      flex-shrink: 0;
    }
    .lr-live-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #DC2626;
      color: #fff;
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
    }
    .lr-live-badge.ended { background: #475569; }
    .lr-live-badge.scheduled { background: #D97706; }
    .lr-live-badge.test { background: #7C3AED; }
    .lr-admin-pill {
      background: rgba(212,175,55,0.2);
      border: 1px solid #D4AF37;
      color: #FDE68A;
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
    }
    .lr-view-switch {
      display: flex;
      gap: 5px;
      padding: 7px 10px;
      background: #091322;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      overflow-x: auto;
      scrollbar-width: none;
      flex-shrink: 0;
    }
    .lr-view-switch::-webkit-scrollbar { display: none; }
    .lr-mode-btn {
      flex: 0 0 auto;
      background: rgba(255,255,255,0.08);
      color: #CBD5E1;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 999px;
      padding: 5px 11px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .lr-mode-btn.active {
      background: #D4AF37;
      color: #0B1F3A;
      border-color: #D4AF37;
    }
    .lr-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }
    @media (min-width: 860px) {
      .lr-body { flex-direction: row; }
      .lr-stage { flex: 1.55; }
      .lr-side { flex: 1; max-width: 390px; border-inline-start: 1px solid rgba(255,255,255,0.1); }
    }
    .lr-stage {
      background: #050C18;
      display: flex;
      flex-direction: column;
      min-height: 240px;
      max-height: 46vh;
      position: relative;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    @media (min-width: 860px) {
      .lr-stage { max-height: none; border-bottom: none; }
    }
    .lr-stage.full-stage { max-height: none; flex: 1; }
    /* لوجو آفاق الإجباري الثابت فوق العرض والفيديو والـ PDF */
    .lr-afaq-watermark {
      position: absolute;
      top: 10px;
      inset-inline-start: 10px;
      z-index: 40;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: rgba(11, 31, 58, 0.86);
      border: 1.5px solid rgba(212, 175, 55, 0.85);
      border-radius: 999px;
      padding: 4px 11px 4px 5px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(5px);
    }
    .lr-afaq-watermark img {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      object-fit: cover;
      background: #fff;
    }
    .lr-afaq-watermark span {
      font-size: 11px;
      font-weight: 800;
      color: #FDE68A;
      letter-spacing: 0.2px;
    }
    .lr-video-wrap, .lr-slides-wrap {
      width: 100%;
      height: 100%;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .lr-video-wrap iframe {
      width: 100%;
      height: 100%;
      border: none;
      background: #000;
    }
    .lr-slide-img {
      max-width: 100%;
      max-height: calc(100% - 46px);
      object-fit: contain;
      border-radius: 8px;
      cursor: zoom-in;
    }
    .lr-slide-controls {
      position: absolute;
      bottom: 8px;
      inset-inline: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: rgba(11, 21, 38, 0.88);
      border: 1px solid rgba(255,255,255,0.14);
      padding: 5px 10px;
      border-radius: 11px;
      backdrop-filter: blur(6px);
      font-size: 12px;
    }
    .lr-mini-btn {
      background: rgba(255,255,255,0.12);
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 5px 10px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .lr-mini-btn.gold { background: #D4AF37; color: #0B1F3A; }
    .lr-mini-btn.danger { background: #DC2626; color: #fff; }
    .lr-mini-btn.success { background: #16A34A; color: #fff; }
    .lr-side {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: #0E1B30;
    }
    .lr-tabs {
      display: flex;
      background: #091322;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      flex-shrink: 0;
    }
    .lr-tab {
      flex: 1;
      background: transparent;
      border: none;
      color: #94A3B8;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      padding: 10px 4px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
    }
    .lr-tab.active {
      color: #FDE68A;
      border-bottom-color: #D4AF37;
      background: rgba(212,175,55,0.08);
    }
    .lr-pane {
      flex: 1;
      overflow-y: auto;
      padding: 10px;
      display: none;
      flex-direction: column;
      gap: 8px;
    }
    .lr-pane.active { display: flex; }
    .lr-pinned {
      background: rgba(212,175,55,0.16);
      border: 1px solid rgba(212,175,55,0.5);
      border-radius: 10px;
      padding: 8px 10px;
      font-size: 12px;
      color: #FEF3C7;
      margin-bottom: 4px;
    }
    .lr-chat-item {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 11px;
      padding: 8px 10px;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .lr-chat-item.is-q {
      border-color: #38BDF8;
      background: rgba(56,189,248,0.12);
    }
    .lr-chat-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #94A3B8;
      margin-bottom: 3px;
    }
    .lr-badge-role {
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 999px;
      font-weight: 800;
      margin-inline-start: 4px;
    }
    .lr-badge-role.host { background: #2563EB; color: #fff; }
    .lr-badge-role.admin { background: #D4AF37; color: #0B1F3A; }
    .lr-chat-form {
      display: flex;
      gap: 6px;
      padding: 8px 10px;
      background: #091322;
      border-top: 1px solid rgba(255,255,255,0.1);
      flex-shrink: 0;
      align-items: center;
    }
    .lr-chat-form input[type="text"] {
      flex: 1;
      background: rgba(255,255,255,0.09);
      border: 1px solid rgba(255,255,255,0.15);
      color: #fff;
      border-radius: 10px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 12.5px;
      outline: none;
    }
    .lr-bottom-controls {
      display: flex;
      justify-content: space-around;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      background: #07101E;
      border-top: 1px solid rgba(255,255,255,0.12);
      flex-shrink: 0;
      flex-wrap: wrap;
    }
    .lr-ctrl-btn {
      background: rgba(255,255,255,0.1);
      color: #fff;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 10px;
      padding: 7px 11px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .lr-ctrl-btn.active { background: #F59E0B; color: #0B1F3A; border-color: #F59E0B; }
    .lr-ctrl-btn.danger { background: #DC2626; border-color: #DC2626; }
    .lr-card-dark {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 11px;
      padding: 9px 10px;
      font-size: 12.5px;
    }
    .lr-input-dark {
      width: 100%;
      box-sizing: border-box;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.16);
      color: #fff;
      border-radius: 9px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 12.5px;
      margin-bottom: 7px;
    }
  `;
  document.head.appendChild(st);
}

function cleanupRoom() {
  activeUnsubs.forEach((fn) => {
    try { fn(); } catch (_) {}
  });
  activeUnsubs = [];
  if (attendanceTimer) {
    clearInterval(attendanceTimer);
    attendanceTimer = null;
  }
  currentState = null;
}

export function closeLiveClassroom() {
  cleanupRoom();
  const modal = document.getElementById("liveClassroomModal");
  const shell = document.getElementById("liveClassroomShell");
  if (shell) shell.innerHTML = "";
  if (modal) modal.classList.add("hidden");
}

// مزامنة دقايق حضور الأونلاين مع سجل الحجز في wallet_requests ليراها المدير قبل اعتماد الشهادة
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
          await updateDoc(doc(db, "wallet_requests", d.id), {
            onlineAttendanceMins: minutesPresent,
            lastOnlineSeenMs: Date.now()
          });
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
  if (!user) {
    toast("يرجى تسجيل الدخول أولاً");
    return null;
  }
  const id = sessionId || `afaq_${courseId || "gen"}_lec${lectureNumber}_${Date.now()}`;
  const roomKey = `AfaqPlatformRoom_${id.replace(/[^a-zA-Z0-9]/g, "")}`;
  const ref = doc(db, "live_sessions", id);
  const snap = await getDoc(ref);
  const finalStatus = status === "test" ? "test" : status;

  if (!snap.exists()) {
    await setDoc(ref, {
      sessionId: id,
      courseId,
      courseTitle,
      lectureTitle,
      lectureNumber,
      scheduledDate,
      startTime,
      endTime,
      roomKey,
      externalMeetingUrl,
      trainerUid: user.uid,
      trainerName: user.displayName || user.email || "مدرب آفاق",
      trainerEmail: user.email || "",
      status: finalStatus,
      chatLocked: false,
      currentSlideIndex: 0,
      embedDeckUrl: "",
      pinnedMessage: null,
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
  if (!snap.exists()) {
    toast("لم يتم العثور على هذه المحاضرة");
    return;
  }

  const initialData = snap.data();
  const isTestRoom = initialData.status === "test" || initialData.courseId === "test_mode";
  const isSuperAdmin = (user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  const isAdminMode = isSuperAdmin || options.mode === "admin_monitor" || options.mode === "admin_host";
  const isSilentMonitor = options.mode === "admin_monitor";
  const isHost = initialData.trainerUid === user.uid || isAdminMode;
  const displayName = user.displayName || (user.email ? user.email.split("@")[0] : "عضو آفاق");

  currentState = {
    sessionId,
    session: initialData,
    slides: [],
    messages: [],
    hands: [],
    attendance: [],
    files: [],
    stageMode: "video",
    onlyQuestions: false,
    syncSlides: true,
    localSlideIdx: initialData.currentSlideIndex || 0,
    isHost,
    isAdminMode,
    isSilentMonitor,
    isTestRoom
  };

  modal.classList.remove("hidden");

  const jitsiRoom = encodeURIComponent(initialData.roomKey || `AfaqLive_${sessionId}`);
  const jitsiName = encodeURIComponent(isSilentMonitor ? "مراقبة جودة آفاق" : displayName);
  const jitsiUrl = `https://meet.jit.si/${jitsiRoom}#userInfo.displayName="${jitsiName}"&config.prejoinPageEnabled=false&config.startWithAudioMuted=${isSilentMonitor || !isHost ? "true" : "false"}&config.startWithVideoMuted=${isSilentMonitor || !isHost ? "true" : "false"}`;

  shell.innerHTML = `
    <div class="lr-topbar">
      <div style="min-width:0">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span id="lrStatusBadge" class="lr-live-badge ${isTestRoom ? "test" : ""}">${isTestRoom ? "🧪 وضع تجريبي خاص" : "🔴 لايف الآن"}</span>
          ${isAdminMode ? `<span class="lr-admin-pill">${isSilentMonitor ? "👁️ مراقبة إدارة آفاق" : "🛡️ صلاحية إدارة آفاق"}</span>` : ""}
          <strong style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(initialData.courseTitle || "محاضرة آفاق")}</strong>
        </div>
        <div style="font-size:11px;color:#94A3B8;margin-top:2px">
          ${esc(initialData.lectureTitle || "")} • المحاضر: ${esc(initialData.trainerName || "مدرب آفاق")} • الحضور: <span id="lrAttendCount">0</span>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
        ${isHost && !isTestRoom ? `<button type="button" id="lrEndBtn" class="lr-mini-btn danger">إنهاء البث</button>` : ""}
        <button type="button" id="lrLeaveBtn" class="lr-mini-btn">خروج ✕</button>
      </div>
    </div>

    <div class="lr-view-switch">
      <button type="button" class="lr-mode-btn active" data-stage="video">🎥 البث المباشر (فيديو/شاشة)</button>
      <button type="button" class="lr-mode-btn" data-stage="slides">📊 عرض البرزنتيشن (<span id="lrSlidesCount">0</span>)</button>
      <button type="button" class="lr-mode-btn" data-stage="embed">📄 عرض PDF / شرائح</button>
      <button type="button" class="lr-mode-btn" id="lrExpandStageBtn">⛶ تكبير الشاشة</button>
      ${initialData.externalMeetingUrl ? `<a href="${esc(initialData.externalMeetingUrl)}" target="_blank" rel="noopener" class="lr-mode-btn" style="text-decoration:none">🔗 فتح رابط خارجي</a>` : ""}
    </div>

    <div class="lr-body">
      <div class="lr-stage" id="lrStageBox">
        <!-- لوجو آفاق الرسمي الإجباري ثابت دائماً على شاشة العرض -->
        <div class="lr-afaq-watermark" title="الهوية الرسمية لمنصة آفاق">
          <img src="${esc(logoUrl)}" alt="Afaq" />
          <span>منصة آفاق | Afaq</span>
        </div>

        <div class="lr-video-wrap" id="lrVideoWrap">
          <iframe
            id="lrVideoFrame"
            src="${jitsiUrl}"
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
            allowfullscreen
          ></iframe>
        </div>

        <div class="lr-slides-wrap" id="lrSlidesWrap" style="display:none;padding:10px">
          <div id="lrSlideStageInner" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#94A3B8;font-size:13px">
            لا توجد شرائح Presentation مرفوعة بعد.
          </div>
          <div class="lr-slide-controls">
            <div style="display:flex;gap:5px;align-items:center">
              <button type="button" id="lrPrevSlide" class="lr-mini-btn">السابق</button>
              <span id="lrSlideIndicator" style="font-weight:800;font-size:11.5px">0 / 0</span>
              <button type="button" id="lrNextSlide" class="lr-mini-btn">التالي</button>
            </div>
            <div style="display:flex;gap:5px;align-items:center">
              ${isHost
                ? `<label class="lr-mini-btn gold" style="cursor:pointer" title="يُدمج لوجو آفاق تلقائياً على كل شريحة">+ رفع شرائح (بلوجو آفاق)<input type="file" id="lrSlideFileInput" accept="image/*" multiple style="display:none" /></label>`
                : `<button type="button" id="lrSyncToggle" class="lr-mini-btn gold">🔄 متزامن مع المحاضر</button>`
              }
            </div>
          </div>
        </div>

        <div class="lr-slides-wrap" id="lrEmbedWrap" style="display:none;padding:8px">
          <div id="lrEmbedContent" style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#94A3B8;font-size:12.5px;text-align:center">
            لم يتم إضافة رابط عرض PDF أو Google Slides بعد.
          </div>
        </div>
      </div>

      <div class="lr-side">
        <div class="lr-tabs">
          <button type="button" class="lr-tab active" data-pane="chat">💬 الشات</button>
          <button type="button" class="lr-tab" data-pane="hands">✋ اليد (<span id="lrHandsCount">0</span>)</button>
          <button type="button" class="lr-tab" data-pane="files">📁 الملفات</button>
          <button type="button" class="lr-tab" data-pane="people">👥 الحضور</button>
        </div>

        <div class="lr-pane active" id="lrPane-chat">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <button type="button" id="lrFilterQBtn" class="lr-mini-btn">❓ الأسئلة فقط</button>
            ${isHost ? `<button type="button" id="lrLockChatBtn" class="lr-mini-btn">🔓 الشات مفتوح</button>` : `<span id="lrChatStatusHint" style="font-size:11px;color:#94A3B8"></span>`}
          </div>
          <div id="lrPinnedBox" class="lr-pinned" style="display:none"></div>
          <div id="lrChatList" style="display:flex;flex-direction:column;gap:7px"></div>
        </div>

        <div class="lr-pane" id="lrPane-hands">
          <div style="font-size:12px;color:#CBD5E1;margin-bottom:4px">قائمة المتدربين الرافعين أيديهم بالترتيب:</div>
          <div id="lrHandsList" style="display:flex;flex-direction:column;gap:7px"></div>
        </div>

        <div class="lr-pane" id="lrPane-files">
          ${isHost ? `
            <div class="lr-card-dark">
              <div style="font-weight:800;font-size:12px;color:#FDE68A;margin-bottom:7px">➕ إضافة ملف محاضرة / رابط عرض PDF أو تسجيل</div>
              <input type="text" id="lrFileTitle" class="lr-input-dark" placeholder="عنوان الملف" />
              <input type="url" id="lrFileUrl" class="lr-input-dark" placeholder="رابط Google Drive / PDF / Google Slides" />
              <div style="display:flex;gap:6px">
                <button type="button" id="lrAddFileBtn" class="lr-mini-btn gold" style="flex:1">حفظ بالملفات</button>
                <button type="button" id="lrSetEmbedBtn" class="lr-mini-btn" style="flex:1">عرضه على المسرح</button>
              </div>
            </div>
          ` : ""}
          <div id="lrFilesList" style="display:flex;flex-direction:column;gap:7px"></div>
        </div>

        <div class="lr-pane" id="lrPane-people">
          <div style="font-size:12px;color:#94A3B8">يتم تسجيل حضور المتدربين تلقائياً ومزامنة الدقايق مع ملف الشهادة لإدارة آفاق.</div>
          <div id="lrPeopleList" style="display:flex;flex-direction:column;gap:6px"></div>
        </div>

        <form class="lr-chat-form" id="lrChatForm">
          <label style="display:flex;align-items:center;gap:3px;font-size:11px;color:#CBD5E1;cursor:pointer;flex-shrink:0" title="تمييز كسؤال للمحاضر">
            <input type="checkbox" id="lrIsQuestion" />
            <span>❓</span>
          </label>
          <input type="text" id="lrChatInput" placeholder="اكتب رسالة أو سؤالاً في المحاضرة..." autocomplete="off" />
          <button type="submit" class="lr-mini-btn gold">إرسال</button>
        </form>
      </div>
    </div>

    <div class="lr-bottom-controls">
      <button type="button" id="lrRaiseHandBtn" class="lr-ctrl-btn">✋ رفع اليد</button>
      <button type="button" id="lrQuickSlidesBtn" class="lr-ctrl-btn">📊 الشرائح (بلوجو آفاق)</button>
      ${isHost && !isTestRoom ? `<button type="button" id="lrStartLiveBtn" class="lr-ctrl-btn success" style="background:#16A34A;border-color:#16A34A">▶ تفعيل حالة لايف</button>` : ""}
      <button type="button" id="lrLeaveBottomBtn" class="lr-ctrl-btn danger">مغادرة القاعة</button>
    </div>
  `;

  if (!isSilentMonitor && !isTestRoom) {
    const attRef = doc(db, "live_sessions", sessionId, "attendance", user.uid);
    let mins = 1;
    try {
      const oldAtt = await getDoc(attRef);
      if (oldAtt.exists()) mins = Number(oldAtt.data().minutesPresent || 1);
      await setDoc(attRef, {
        uid: user.uid,
        name: displayName,
        email: user.email || "",
        role: isAdminMode ? "admin" : (isHost ? "host" : "student"),
        joinedAt: oldAtt.exists() ? oldAtt.data().joinedAt : serverTimestamp(),
        lastSeenAt: serverTimestamp(),
        minutesPresent: mins,
        present: true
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

  function switchStage(mode) {
    currentState.stageMode = mode;
    shell.querySelectorAll(".lr-mode-btn[data-stage]").forEach((b) => {
      b.classList.toggle("active", b.dataset.stage === mode);
    });
    shell.querySelector("#lrVideoWrap").style.display = mode === "video" ? "flex" : "none";
    shell.querySelector("#lrSlidesWrap").style.display = mode === "slides" ? "flex" : "none";
    shell.querySelector("#lrEmbedWrap").style.display = mode === "embed" ? "flex" : "none";
  }

  function renderSlides() {
    const slides = currentState.slides;
    const countEl = shell.querySelector("#lrSlidesCount");
    const indEl = shell.querySelector("#lrSlideIndicator");
    const inner = shell.querySelector("#lrSlideStageInner");
    if (countEl) countEl.textContent = String(slides.length);

    if (!slides.length) {
      if (indEl) indEl.textContent = "0 / 0";
      if (inner) inner.innerHTML = `<div style="text-align:center;color:#94A3B8;font-size:13px">لا توجد شرائح Presentation بعد.<br/>${isHost ? "اضغط «+ رفع شرائح» وسيتم دمج لوجو آفاق إجبارياً على كل شريحة." : "بانتظار رفع المدرب لشرائح المحاضرة."}</div>`;
      return;
    }

    const idx = Math.max(0, Math.min(slides.length - 1, currentState.syncSlides && !isHost ? (currentState.session.currentSlideIndex || 0) : currentState.localSlideIdx));
    currentState.localSlideIdx = idx;
    const slide = slides[idx];
    if (indEl) indEl.textContent = `${idx + 1} / ${slides.length}`;
    if (inner) {
      inner.innerHTML = `<img src="${slide.imageData}" alt="${esc(slide.title || "شريحة")}" class="lr-slide-img" id="lrActiveSlideImg" />`;
      inner.querySelector("#lrActiveSlideImg")?.addEventListener("click", () => {
        const lb = document.getElementById("afaqLightboxModal");
        const lbTitle = document.getElementById("afaqLightboxTitle");
        const lbBody = document.getElementById("afaqLightboxBody");
        if (lb && lbBody) {
          if (lbTitle) lbTitle.textContent = `شريحة ${idx + 1} من ${slides.length} — منصة آفاق`;
          lbBody.innerHTML = `<img src="${slide.imageData}" style="max-width:100%;max-height:76vh;border-radius:10px" />`;
          lb.classList.remove("hidden");
        }
      });
    }
  }

  function renderEmbed() {
    const url = currentState.session.embedDeckUrl || "";
    const box = shell.querySelector("#lrEmbedContent");
    if (!box) return;
    if (!url) {
      box.innerHTML = `لم يتم إضافة رابط عرض PDF أو Google Slides بعد.${isHost ? "<br/>يمكنك إضافته من تبويب «الملفات» والضغط على «عرضه على المسرح»." : ""}`;
      return;
    }
    const embedSrc = url.includes("drive.google.com") && url.includes("/view") ? url.replace("/view", "/preview") : url;
    box.innerHTML = `<iframe src="${esc(embedSrc)}" style="width:100%;height:100%;border:none;border-radius:8px;background:#fff" allowfullscreen></iframe>`;
  }

  function renderChat() {
    const list = shell.querySelector("#lrChatList");
    const pinnedBox = shell.querySelector("#lrPinnedBox");
    if (!list) return;

    const pin = currentState.session.pinnedMessage;
    if (pinnedBox) {
      if (pin && pin.text) {
        pinnedBox.style.display = "block";
        pinnedBox.innerHTML = `📌 <strong>رسالة مثبتة (${esc(pin.author || "الإدارة")}):</strong> ${esc(pin.text)}`;
      } else {
        pinnedBox.style.display = "none";
      }
    }

    const filtered = currentState.onlyQuestions ? currentState.messages.filter((m) => m.isQuestion) : currentState.messages;
    if (!filtered.length) {
      list.innerHTML = `<div style="text-align:center;color:#64748B;font-size:12px;padding:18px 0">لا توجد رسائل بعد — ابدأ التفاعل في المحاضرة!</div>`;
      return;
    }

    list.innerHTML = filtered.map((m) => {
      const roleTag = m.roleBadge === "admin"
        ? `<span class="lr-badge-role admin">إدارة آفاق</span>`
        : m.roleBadge === "host"
          ? `<span class="lr-badge-role host">المحاضر</span>`
          : "";
      return `
        <div class="lr-chat-item ${m.isQuestion ? "is-q" : ""}">
          <div class="lr-chat-meta">
            <span><strong style="color:#F8FAFC">${esc(m.name)}</strong>${roleTag} ${m.isQuestion ? "❓" : ""}</span>
            ${isHost ? `<button type="button" class="lr-mini-btn" style="padding:2px 6px;font-size:10px" data-pin-id="${esc(m.id)}">📌 تثبيت</button>` : ""}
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
        toast("تم تثبيت الرسالة أعلى شات المحاضرة");
      });
    });

    const pane = shell.querySelector("#lrPane-chat");
    if (pane) pane.scrollTop = pane.scrollHeight;
  }

  function renderHands() {
    const hands = currentState.hands;
    const cnt = shell.querySelector("#lrHandsCount");
    const box = shell.querySelector("#lrHandsList");
    const btn = shell.querySelector("#lrRaiseHandBtn");
    if (cnt) cnt.textContent = String(hands.length);

    const myHand = hands.find((h) => h.uid === user.uid);
    if (btn) {
      btn.classList.toggle("active", !!myHand);
      btn.textContent = myHand ? (myHand.status === "speaking" ? "🎤 دورك للتحدث" : "✋ إنزال اليد") : "✋ رفع اليد";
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
        ${isHost ? `
          <div style="display:flex;gap:4px">
            <button type="button" class="lr-mini-btn success" data-hand-speak="${esc(h.uid)}">🎤 إذن</button>
            <button type="button" class="lr-mini-btn danger" data-hand-drop="${esc(h.uid)}">إنزال</button>
          </div>
        ` : ""}
      </div>
    `).join("");

    box.querySelectorAll("[data-hand-speak]").forEach((b) => {
      b.addEventListener("click", async () => {
        await updateDoc(doc(db, "live_sessions", sessionId, "hands", b.dataset.handSpeak), { status: "speaking" });
      });
    });
    box.querySelectorAll("[data-hand-drop]").forEach((b) => {
      b.addEventListener("click", async () => {
        await deleteDoc(doc(db, "live_sessions", sessionId, "hands", b.dataset.handDrop));
      });
    });
  }

  function renderFiles() {
    const box = shell.querySelector("#lrFilesList");
    if (!box) return;
    if (!currentState.files.length) {
      box.innerHTML = `<div style="color:#64748B;font-size:12px;text-align:center;padding:16px 0">لا توجد ملفات مرفقة في هذه المحاضرة بعد.</div>`;
      return;
    }
    box.innerHTML = currentState.files.map((f) => `
      <div class="lr-card-dark" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="min-width:0">
          <div style="font-weight:800;font-size:12.5px">📄 ${esc(f.title)}</div>
          <div style="font-size:11px;color:#94A3B8">أضافه: ${esc(f.addedBy || "المحاضر")}</div>
        </div>
        <a href="${esc(f.url)}" target="_blank" rel="noopener" class="lr-mini-btn gold" style="text-decoration:none;flex-shrink:0">فتح / تحميل</a>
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
        <div>
          <strong>${esc(p.name)}</strong>
          <div style="font-size:11px;color:#94A3B8">${p.role === "host" ? "المحاضر" : p.role === "admin" ? "إدارة آفاق" : "متدرب"}</div>
        </div>
        <span style="font-size:11.5px;font-weight:800;color:#4ADE80">✅ ${Number(p.minutesPresent || 1)} دقيقة</span>
      </div>
    `).join("");
  }

  shell.querySelector("#lrLeaveBtn")?.addEventListener("click", closeLiveClassroom);
  shell.querySelector("#lrLeaveBottomBtn")?.addEventListener("click", closeLiveClassroom);
  shell.querySelectorAll(".lr-mode-btn[data-stage]").forEach((b) => b.addEventListener("click", () => switchStage(b.dataset.stage)));
  shell.querySelector("#lrQuickSlidesBtn")?.addEventListener("click", () => switchStage(currentState.stageMode === "slides" ? "video" : "slides"));
  shell.querySelector("#lrExpandStageBtn")?.addEventListener("click", () => shell.querySelector("#lrStageBox")?.classList.toggle("full-stage"));

  shell.querySelectorAll(".lr-tab").forEach((t) => {
    t.addEventListener("click", () => {
      shell.querySelectorAll(".lr-tab").forEach((x) => x.classList.remove("active"));
      shell.querySelectorAll(".lr-pane").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      shell.querySelector(`#lrPane-${t.dataset.pane}`)?.classList.add("active");
    });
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
    e.currentTarget.textContent = currentState.syncSlides ? "🔄 متزامن مع المحاضر" : "🔓 تصفح حر للشرائح";
    renderSlides();
  });

  // رفع شرائح البرزنتيشن بدمج لوجو آفاق الإجباري داخل كل شريحة
  shell.querySelector("#lrSlideFileInput")?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    toast(`جاري دمج لوجو آفاق الإجباري ورفع ${files.length} شريحة...`);
    let baseOrder = currentState.slides.length;
    for (const file of files) {
      try {
        const imageData = await compressSlideWithMandatoryAfaqLogo(file);
        await addDoc(collection(db, "live_sessions", sessionId, "slides"), {
          order: ++baseOrder,
          title: file.name,
          imageData,
          hasMandatoryAfaqLogo: true,
          createdAt: serverTimestamp()
        });
      } catch (_) {}
    }
    e.target.value = "";
    toast("تم رفع الشرائح بدمج لوجو آفاق الرسمي بنجاح ✅");
    switchStage("slides");
  });

  shell.querySelector("#lrAddFileBtn")?.addEventListener("click", async () => {
    const title = shell.querySelector("#lrFileTitle")?.value.trim();
    const url = shell.querySelector("#lrFileUrl")?.value.trim();
    if (!title || !url) return toast("أدخل عنوان الملف والرابط أولاً");
    await addDoc(collection(db, "live_sessions", sessionId, "files"), {
      title,
      url,
      addedBy: displayName,
      createdAt: serverTimestamp()
    });
    shell.querySelector("#lrFileTitle").value = "";
    shell.querySelector("#lrFileUrl").value = "";
    toast("تمت إضافة الملف للمحاضرة ✅");
  });

  shell.querySelector("#lrSetEmbedBtn")?.addEventListener("click", async () => {
    const url = shell.querySelector("#lrFileUrl")?.value.trim();
    if (!url) return toast("ضع رابط الـ PDF أو Google Slides أولاً");
    await updateDoc(sessionRef, { embedDeckUrl: url });
    switchStage("embed");
    toast("تم عرض الملف على المسرح بلوجو آفاق ✅");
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
    if (currentState.session.chatLocked && !isHost) return toast("الشات مغلق مؤقتاً بواسطة المحاضر");
    inp.value = "";
    if (shell.querySelector("#lrIsQuestion")) shell.querySelector("#lrIsQuestion").checked = false;
    await addDoc(collection(db, "live_sessions", sessionId, "messages"), {
      uid: user.uid,
      name: displayName,
      roleBadge: isAdminMode ? "admin" : (isHost ? "host" : "student"),
      text,
      isQuestion: isQ,
      createdAt: serverTimestamp()
    });
  });

  shell.querySelector("#lrRaiseHandBtn")?.addEventListener("click", async () => {
    const myRef = doc(db, "live_sessions", sessionId, "hands", user.uid);
    const exists = currentState.hands.some((h) => h.uid === user.uid);
    if (exists) {
      await deleteDoc(myRef);
      toast("تم إنزال اليد");
    } else {
      await setDoc(myRef, { uid: user.uid, name: displayName, status: "raised", raisedAt: serverTimestamp() });
      toast("تم رفع اليد ✋ سيظهر اسمك للمحاضر بالترتيب");
    }
  });

  shell.querySelector("#lrStartLiveBtn")?.addEventListener("click", async () => {
    if (isTestRoom) return;
    await updateDoc(sessionRef, { status: "live", startedAt: serverTimestamp() });
    toast("المحاضرة الآن في وضع البث المباشر 🔴");
  });

  shell.querySelector("#lrEndBtn")?.addEventListener("click", async () => {
    if (!confirm("هل تريد إنهاء البث المباشر لهذه المحاضرة للجميع؟")) return;
    await updateDoc(sessionRef, { status: "ended", endedAt: serverTimestamp() });
    toast("تم إنهاء المحاضرة وتسجيل الحضور ✅");
    closeLiveClassroom();
  });

  activeUnsubs.push(
    onSnapshot(sessionRef, (s) => {
      if (!s.exists() || !currentState) return;
      currentState.session = s.data();
      const badge = shell.querySelector("#lrStatusBadge");
      if (badge) {
        const st = currentState.session.status || "live";
        badge.className = "lr-live-badge " + (st === "live" ? "" : st);
        badge.textContent = st === "test" ? "🧪 وضع تجريبي خاص" : st === "live" ? "🔴 لايف الآن" : st === "ended" ? "✅ منتهية" : "🕒 مجدولة";
      }
      const lockBtn = shell.querySelector("#lrLockChatBtn");
      if (lockBtn) lockBtn.textContent = currentState.session.chatLocked ? "🔒 الشات مغلق" : "🔓 الشات مفتوح";
      const hint = shell.querySelector("#lrChatStatusHint");
      if (hint) hint.textContent = currentState.session.chatLocked ? "🔒 الشات مغلق مؤقتاً" : "";
      renderSlides();
      renderEmbed();
      renderChat();
    })
  );

  activeUnsubs.push(
    onSnapshot(query(collection(db, "live_sessions", sessionId, "slides"), orderBy("order", "asc")), (snap) => {
      if (!currentState) return;
      currentState.slides = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderSlides();
    })
  );

  activeUnsubs.push(
    onSnapshot(query(collection(db, "live_sessions", sessionId, "messages"), orderBy("createdAt", "asc")), (snap) => {
      if (!currentState) return;
      currentState.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderChat();
    })
  );

  activeUnsubs.push(
    onSnapshot(query(collection(db, "live_sessions", sessionId, "hands"), orderBy("raisedAt", "asc")), (snap) => {
      if (!currentState) return;
      currentState.hands = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderHands();
    })
  );

  activeUnsubs.push(
    onSnapshot(collection(db, "live_sessions", sessionId, "files"), (snap) => {
      if (!currentState) return;
      currentState.files = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderFiles();
    })
  );

  activeUnsubs.push(
    onSnapshot(collection(db, "live_sessions", sessionId, "attendance"), (snap) => {
      if (!currentState) return;
      currentState.attendance = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderPeople();
    })
  );
}

window.AfaqLiveRoom = {
  openLiveClassroom,
  launchCourseLiveSession,
  closeLiveClassroom
};
