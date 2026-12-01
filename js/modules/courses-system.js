// ===== نظام الكورسات المتكامل: الحجز الرباعي، الشات الجماعي، الحضور، الإلغاء/التأجيل، والشهادة A4 (v15) =====
import { db } from "../config/firebase.js?v=15";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  getDocs,
  collection,
  query,
  where,
  arrayUnion,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const DEFAULT_HARDCOPY_PRICE = 300;
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

function getHardcopyPrice(ctx) {
  return Math.max(0, Number(ctx.s?.transferSettings?.hardcopyCertPriceEGP ?? DEFAULT_HARDCOPY_PRICE));
}

function parseDateStartMs(dateStr) {
  if (!dateStr) return 0;
  const d = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

// ===== 1. حقن النوافذ الخاصة بالكورسات والشهادة الورقية =====
export function injectCourseModals() {
  if (document.getElementById("attendanceModal")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="attendanceModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="attendanceModalTitle">إدارة الكورس والحضور</h3>
          <button class="close-modal" data-close-crs="attendanceModal">✕</button>
        </div>
        <div class="ats-modal-body" id="attendanceModalBody"></div>
      </div>
    </div>

    <div id="courseChangeReqModal" class="modal hidden">
      <div class="modal-box confirm-modal-box">
        <div class="modal-header">
          <h3 id="courseChangeReqTitle">طلب تعديل الكورس</h3>
          <button class="close-modal" data-close-crs="courseChangeReqModal">✕</button>
        </div>
        <div class="modal-body" id="courseChangeReqBody"></div>
      </div>
    </div>

    <div id="certA4Modal" class="modal hidden">
      <div class="modal-box ats-modal-box" style="max-width:680px">
        <div class="modal-header">
          <h3>🏅 شهادة آفاق المعتمدة (A4)</h3>
          <button class="close-modal" data-close-crs="certA4Modal">✕</button>
        </div>
        <div class="ats-modal-body" id="certA4ModalBody"></div>
      </div>
    </div>

    <div id="hardcopyCertModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3>📦 طلب الشهادة ورقياً (بالختم والعلامة المائية)</h3>
          <button class="close-modal" data-close-crs="hardcopyCertModal">✕</button>
        </div>
        <div class="ats-modal-body" id="hardcopyCertModalBody"></div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);

  wrap.querySelectorAll("[data-close-crs]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeCrs)?.classList.add("hidden");
    });
  });
}

// ===== 2. الشات الجماعي للكورس (انضمام تلقائي + قاعدة الـ 3 أيام + قفل/فتح) =====
export async function ensureCourseGroupAndJoin(course, userId, userName, isHost = false) {
  if (!course?.id || !userId) return null;
  const chatId = `course_${course.id}`;
  const ref = doc(db, "chats", chatId);
  const titleAr = typeof course.title === "string"
    ? course.title
    : (course.title?.ar || course.title?.en || course.courseTitle || "كورس آفاق");
  const hostUid = course.trainerId || (isHost ? userId : "ADMIN");

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const participants = Array.from(new Set([userId, hostUid, "ADMIN"].filter(Boolean)));
      const participantNames = {
        [userId]: userName || "مستخدم آفاق",
        [hostUid]: course.providerName || "المدرب / المركز",
        ADMIN: "إدارة آفاق | Afaq"
      };
      await setDoc(ref, {
        isCourseGroup: true,
        courseId: course.id,
        courseTitle: titleAr,
        courseStartDate: course.startDate || course.courseStartDate || "2027-01-15",
        hostUid,
        chatManualMode: "auto", // auto (يفتح قبل 3 أيام) | open | locked
        participants,
        participantNames,
        lastMessage: "تم إنشاء جروب الكورس التدريبي 🎓",
        updatedAt: serverTimestamp(),
        updatedAtMs: Date.now()
      });
    } else {
      const cur = snap.data() || {};
      const names = { ...(cur.participantNames || {}), [userId]: userName || cur.participantNames?.[userId] || "متدرب" };
      await updateDoc(ref, {
        participants: arrayUnion(userId),
        participantNames: names,
        updatedAtMs: Date.now()
      });
    }
    return chatId;
  } catch (err) {
    console.error("Course group join error:", err);
    return null;
  }
}

export function getCourseGroupWriteState(chat, currentUid, isAdmin) {
  if (!chat?.isCourseGroup) {
    return { canSend: true, canControl: false, statusText: "", isOpenForStudents: true };
  }
  const isHost = Boolean(currentUid && chat.hostUid === currentUid);
  const canControl = Boolean(isAdmin || isHost);
  const mode = chat.chatManualMode || "auto";
  const startMs = parseDateStartMs(chat.courseStartDate);
  const unlockMs = startMs ? startMs - THREE_DAYS_MS : 0;
  const isAutoOpen = !unlockMs || Date.now() >= unlockMs;

  let isOpenForStudents = false;
  let statusText = "";

  if (mode === "open") {
    isOpenForStudents = true;
    statusText = "🔓 الشات الجماعي مفتوح حالياً لجميع المتدربين (بقرار المدرب/المركز).";
  } else if (mode === "locked") {
    isOpenForStudents = false;
    statusText = "🔒 الشات الجماعي مقفول حالياً — يُسمح بالرسائل للمدرب/المركز والإدارة فقط.";
  } else {
    isOpenForStudents = isAutoOpen;
    if (isAutoOpen) {
      statusText = "🔓 الشات الجماعي مفتوح الآن للجميع (متبقي 3 أيام أو أقل على موعد الكورس).";
    } else {
      const daysLeft = Math.ceil((unlockMs - Date.now()) / (24 * 60 * 60 * 1000));
      statusText = `⏳ الشات للقراءة فقط حالياً — يُفتح للمتدربين تلقائياً قبل الكورس بـ 3 أيام (متبقي ${daysLeft} يوم). يرسل المدرب والمركز فقط الآن.`;
    }
  }

  return {
    canSend: canControl || isOpenForStudents,
    canControl,
    isOpenForStudents,
    mode,
    statusText
  };
}

export async function toggleCourseGroupLock(chat, newMode, ctx) {
  const { core } = ctx;
  try {
    await updateDoc(doc(db, "chats", chat.id), {
      chatManualMode: newMode,
      updatedAtMs: Date.now()
    });
    const msg = newMode === "open"
      ? "تم فتح الشات الجماعي لجميع المتدربين 🔓"
      : newMode === "locked"
        ? "تم قفل الشات الجماعي (المدرب والإدارة فقط) 🔒"
        : "تم تفعيل الوضع التلقائي (يفتح قبل الكورس بـ 3 أيام) ⏳";
    core().showToast(msg);
  } catch (err) {
    core().showToast(err.message);
  }
}

// ===== 3. نافذة حجز الكورس بالاسم الرباعي (عربي + إنجليزي) =====
export function openCourseBookingModalV2(course, ctx) {
  const { core, formatCourseProviderLine, formatCourseModeLine, loadAllData } = ctx;
  const { state, t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const titleEn = getLocalizedText(course.title, "en") || titleAr;
  const price = Number(course.priceEGP || 0);
  const bal = Number(state.userData?.balanceEGP || 0);
  const hasBalance = bal >= price;
  const fee15 = Math.round(price * 0.15);
  const provLine = formatCourseProviderLine(course);
  const modeLine = formatCourseModeLine(course);

  const pf = state.userData?.portfolio || {};
  const defaultAr = pf.fullName?.ar || state.userData?.name || "";
  const defaultEn = pf.fullName?.en || "";

  document.getElementById("courseBookingTitle").textContent = t("bookCourseModalTitle");
  document.getElementById("courseBookingBody").innerHTML = `
    <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:12px;padding:13px;margin-bottom:12px">
      <div style="font-size:15.5px;font-weight:800;color:var(--navy);margin-bottom:5px">${escapeHtml(getLocalizedText(course.title))}</div>
      <div class="muted-xs">📅 ${t("courseStarts")} <b>${escapeHtml(course.startDate || "2027-01-15")}</b>${course.duration ? ` • ⏱ ${escapeHtml(getLocalizedText(course.duration))}` : ""}</div>
      <div class="muted-xs" style="margin-top:4px;font-weight:800;color:var(--navy)">👨‍🏫 ${escapeHtml(provLine)}</div>
      <div class="muted-xs" style="margin-top:3px;font-weight:700;color:#1D4ED8">${escapeHtml(modeLine)}</div>
      <div class="muted-xs" style="margin-top:5px">💰 ${t("afaqPriceLabel")} <b>${price} ${t("egp")}</b> • ${t("walletBalance")}: <b style="color:${hasBalance ? "#15803D" : "#DC2626"}">${bal} ${t("egp")}</b></div>
    </div>

    ${!hasBalance ? `
      <div class="expiry-banner warn" style="margin-bottom:10px">
        ⚠️ <b>ليس لديك رصيد كافٍ في المحفظة</b> (مطلوب ${price} ج.م، رصيدك ${bal} ج.م).<br/>
        سيتم تسجيل <b>حجز مبدئي لحين الشحن</b>؛ اشحن محفظتك ثم أكّد الحجز من «طلباتي» لتنضم فوراً للشات الجماعي للكورس.
      </div>
    ` : ""}

    <form id="courseBookQuadForm">
      <div class="form-group">
        <label class="form-label">الاسم الرباعي بالعربية (إلزامي) *</label>
        <input type="text" id="inpBookQuadAr" class="input" required placeholder="مثال: عادل نبيل عبدالله محمد" value="${escapeHtml(defaultAr)}" />
      </div>
      <div class="form-group">
        <label class="form-label">Full Quadruple Name in English (للشهادة المعتمدة) *</label>
        <input type="text" id="inpBookQuadEn" class="input" dir="ltr" required placeholder="e.g., Adel Nabil Abdalla Mohamed" value="${escapeHtml(defaultEn)}" />
      </div>
      <div class="note-box" style="margin-bottom:12px">
        • جميع شهادات آفاق تصدر <b>باللغة الإنجليزية</b> بالاسم الرباعي المسجّل أعلاه.<br/>
        • فور تأكيد الدفع تنضم تلقائياً إلى <b>الشات الجماعي للكورس</b> (تُفتح الكتابة للمتدربين قبل الموعد بـ 3 أيام).<br/>
        • إلغاء المتدرب قبل الكورس بيوم يخصم 15% (${fee15} ج.م)، وإلغاء الإدارة أو المدرب يرد المبلغ كاملاً (100%) لمحفظتك.
      </div>
      <div class="actions-row" style="margin-top:0">
        ${hasBalance
          ? `<button type="submit" id="btnBookConfirmPay" class="btn-primary full-width">تأكيد الحجز والدفع (${price} ج.م) والانضمام للجروب ✓</button>`
          : `<button type="submit" id="btnBookProvisional" class="btn-gold full-width">تسجيل حجز مبدئي لحين شحن المحفظة ⏳</button>`}
      </div>
    </form>
  `;
  document.getElementById("courseBookingModal").classList.remove("hidden");

  document.getElementById("courseBookQuadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const quadAr = document.getElementById("inpBookQuadAr").value.trim();
    const quadEn = document.getElementById("inpBookQuadEn").value.trim();

    if (quadAr.split(/\s+/).filter(Boolean).length < 3 || quadEn.split(/\s+/).filter(Boolean).length < 3) {
      showToast("يرجى كتابة الاسم الكامل (ثلاثي أو رباعي) بالعربي وبالإنجليزي بشكل صحيح للشهادة.");
      return;
    }

    const payNow = hasBalance;
    try {
      if (payNow) {
        const newBal = bal - price;
        await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
        state.userData.balanceEGP = newBal;
      }

      await addDoc(collection(db, "wallet_requests"), {
        requestType: "course_booking",
        userId: state.user.uid,
        userEmail: state.user.email,
        userName: quadAr,
        studentNameAr: quadAr,
        studentNameEn: quadEn,
        phone: state.userData?.portfolio?.phone || "",
        courseId: course.id,
        trainerId: course.trainerId || "",
        providerType: course.providerType || "afaq",
        providerName: course.providerName || "Afaq Training",
        providerDisplay: provLine,
        courseTitle: titleAr,
        courseTitleEn: titleEn,
        courseDuration: getLocalizedText(course.duration, "en") || getLocalizedText(course.duration) || "",
        deliveryMode: course.deliveryMode || "online",
        courseStartDate: course.startDate || "2027-01-15",
        amountEGP: price,
        paidFromWallet: payNow,
        attendanceStatus: "pending",
        certificateCode: "",
        status: payNow ? "approved" : "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });

      if (payNow) {
        await ensureCourseGroupAndJoin(course, state.user.uid, quadAr, false);
      }

      sendNotification({
        userId: state.user.uid,
        type: "course_booked",
        titleAr: payNow ? "تم تأكيد حجز الكورس وانضمامك للجروب ✓" : "تم تسجيل حجز مبدئي لحين الشحن ⏳",
        titleEn: payNow ? "Course Confirmed & Added to Group ✓" : "Provisional Booking Logged ⏳",
        bodyAr: payNow
          ? `تم تأكيد حجزك في (${titleAr}) وانضمامك للشات الجماعي للكورس.`
          : `ليس لديك رصيد كافٍ؛ تم تسجيل حجز مبدئي في (${titleAr}) — اشحن المحفظة وأكّد الحجز من «طلباتي».`,
        bodyEn: `${titleEn} — ${payNow ? "Confirmed" : "Pending wallet top-up"}`,
        route: payNow ? { tab: "chat" } : { tab: "account", subTab: "wallet" }
      });

      sendNotification({
        userId: "ADMIN",
        type: "course_booked",
        titleAr: "حجز كورس جديد",
        titleEn: "New Course Booking",
        bodyAr: `${quadAr} حجز كورس (${titleAr}) — ${payNow ? "مدفوع ومؤكد ✓" : "مبدئي لحين الشحن ⏳"}`,
        bodyEn: `${quadEn} booked (${titleEn})`
      });

      document.getElementById("courseBookingModal").classList.add("hidden");
      showToast(
        payNow
          ? "تم تأكيد الحجز وانضمامك للشات الجماعي للكورس بنجاح ✓"
          : "ليس لديك رصيد كافٍ — تم تسجيل حجز مبدئي لحين شحن المحفظة ⏳"
      );
      core().refreshAccountUI();
      await loadAllData();
      if (!payNow) {
        ctx.openAccountWithTab("wallet");
      }
    } catch (err) {
      showToast(err.message);
    }
  });
}

// ===== تأكيد ودفع حجز مبدئي لاحقاً من تبويب "طلباتي" =====
export async function confirmPendingCourseBooking(booking, ctx) {
  const { core, getEffectiveCourses, loadAllData } = ctx;
  const { state, t, showToast, sendNotification } = core();
  const price = Number(booking.amountEGP || 0);
  const bal = Number(state.userData?.balanceEGP || 0);

  if (bal < price) {
    showToast(`رصيد محفظتك (${bal} ج.م) غير كافٍ لتأكيد الحجز (${price} ج.م). اشحن المحفظة أولاً.`);
    ctx.openAccountWithTab("wallet");
    return;
  }

  const ok = await core().showConfirm({
    title: "تأكيد ودفع حجز الكورس",
    bodyHtml: `سيتم خصم <b>${price} ${t("egp")}</b> من محفظتك لتأكيد حجزك في (<b>${core().escapeHtml(booking.courseTitle)}</b>) والانضمام فوراً إلى الشات الجماعي للكورس.`
  });
  if (!ok) return;

  try {
    const newBal = bal - price;
    await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
    state.userData.balanceEGP = newBal;

    await updateDoc(doc(db, "wallet_requests", booking.id), {
      paidFromWallet: true,
      status: "approved",
      confirmedAtMs: Date.now()
    });

    const crs = getEffectiveCourses().find((c) => c.id === booking.courseId) || {
      id: booking.courseId,
      title: { ar: booking.courseTitle, en: booking.courseTitleEn || booking.courseTitle },
      startDate: booking.courseStartDate,
      trainerId: booking.trainerId,
      providerName: booking.providerName
    };
    await ensureCourseGroupAndJoin(crs, state.user.uid, booking.studentNameAr || booking.userName, false);

    sendNotification({
      userId: state.user.uid,
      type: "course_booked",
      titleAr: "تم تأكيد حجز الكورس وانضمامك للجروب ✓",
      titleEn: "Course Confirmed ✓",
      bodyAr: `تم الدفع وتأكيد مقعدك في (${booking.courseTitle}) — يمكنك متابعة الجروب من تبويب الدردشة.`,
      bodyEn: `Payment confirmed for (${booking.courseTitleEn || booking.courseTitle}).`,
      route: { tab: "chat" }
    });

    showToast("تم تأكيد الحجز وانضمامك للشات الجماعي بنجاح ✓");
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

// ===== 4. داشبورد الحضور وإدارة الكورس (للمدرب / مركز التدريب / الإدارة) =====
export async function openTrainerAttendanceDashboard(course, ctx) {
  const { core, isSuperAdmin, openChatThread, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const titleEn = getLocalizedText(course.title, "en") || titleAr;
  const isOwner = state.user && course.trainerId === state.user.uid;

  document.getElementById("attendanceModalTitle").textContent = `🎓 إدارة الكورس: ${titleAr}`;
  const body = document.getElementById("attendanceModalBody");
  body.innerHTML = `<p class="muted-sm">جاري تحميل قائمة المتدربين...</p>`;
  document.getElementById("attendanceModal").classList.remove("hidden");

  try {
    const snap = await getDocs(
      query(collection(db, "wallet_requests"), where("courseId", "==", course.id))
    );
    const bookings = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((b) => b.requestType === "course_booking" && b.status === "approved")
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));

    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:10px">
        <strong>📅 الموعد:</strong> ${escapeHtml(course.startDate || "-")} • <strong>المتدربون المؤكدون:</strong> ${bookings.length}
      </div>

      <div class="actions-row" style="margin-top:0;margin-bottom:12px">
        <button id="btnOpenCrsGroupFromDash" class="btn-primary btn-sm">💬 فتح الشات الجماعي للكورس</button>
        ${(isOwner || isSuperAdmin()) && !course.cancelled ? `
          <button id="btnReqPostponeCrs" class="btn-gold btn-sm">📅 طلب تأجيل الكورس</button>
          <button id="btnReqCancelCrs" class="btn-danger-outline btn-sm">⛔ طلب إلغاء الكورس</button>
        ` : ""}
      </div>

      <div class="form-label" style="margin-bottom:8px">📋 كشف الحضور وإصدار الشهادات التلقائي:</div>
      <div id="attendanceListContainer">
        ${!bookings.length
          ? `<div class="card empty-state"><p>لا يوجد متدربون مؤكدون في هذا الكورس حتى الآن.</p></div>`
          : bookings.map((b) => {
              const st = b.attendanceStatus || "pending";
              return `
                <div class="attendance-row ${st === "attended" ? "attended" : st === "absent" ? "absent" : ""}">
                  <div class="applicant-head">
                    <div>
                      <div style="font-weight:800;color:var(--navy)">👤 ${escapeHtml(b.studentNameAr || b.userName)}</div>
                      <div class="muted-xs" dir="ltr" style="text-align:start">EN: <b>${escapeHtml(b.studentNameEn || "-")}</b></div>
                      <div class="muted-xs">${escapeHtml(b.userEmail || "")}${b.phone ? ` • 📞 ${escapeHtml(b.phone)}` : ""}</div>
                    </div>
                    ${st === "attended"
                      ? `<span class="status-badge status-approved">✓ حضر — صدرت الشهادة</span>`
                      : st === "absent"
                        ? `<span class="status-badge status-rejected">✕ غائب</span>`
                        : `<span class="status-badge status-pending">قيد الانتظار</span>`}
                  </div>
                  ${b.certificateCode ? `<div class="muted-xs" style="color:#15803D;font-weight:800;margin-top:4px">🏅 كود الشهادة: ${escapeHtml(b.certificateCode)}</div>` : ""}
                  ${st !== "attended" ? `
                    <div class="actions-row">
                      <button class="btn-success btn-mark-attend" data-bid="${b.id}">✓ تأكيد الحضور وإصدار الشهادة</button>
                      ${st !== "absent" ? `<button class="btn-danger-outline btn-mark-absent" data-bid="${b.id}">✕ غائب</button>` : ""}
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
      </div>
    `;

    // فتح الجروب الجماعي للكورس
    document.getElementById("btnOpenCrsGroupFromDash")?.addEventListener("click", async () => {
      const chatId = await ensureCourseGroupAndJoin(course, state.user.uid, state.userData?.name || "المدرب", true);
      if (chatId) {
        document.getElementById("attendanceModal").classList.add("hidden");
        openChatThread(chatId, `🎓 جروب: ${titleAr}`);
        core().openTab("chat");
      }
    });

    // طلب تأجيل أو إلغاء الكورس (يرسل للإدارة للموافقة)
    document.getElementById("btnReqPostponeCrs")?.addEventListener("click", () => {
      openCourseChangeRequestModal(course, "postpone", ctx);
    });
    document.getElementById("btnReqCancelCrs")?.addEventListener("click", () => {
      openCourseChangeRequestModal(course, "cancel", ctx);
    });

    // تأكيد الحضور وإصدار الشهادة الإنجليزية أوتوماتيك
    body.querySelectorAll(".btn-mark-attend").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          const code = `AFAQ-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
          const issueDate = new Date().toISOString().slice(0, 10);
          const providerEn = course.providerType === "center"
            ? `In collaboration with ${course.providerName || "Partner Center"}`
            : course.providerType === "trainer"
              ? `Instructed by ${course.providerName || "Verified Trainer"}`
              : "Afaq Training Platform";

          const certObj = {
            code,
            studentUid: b.userId,
            studentEmail: (b.userEmail || "").toLowerCase(),
            studentNameAr: b.studentNameAr || b.userName || "",
            studentNameEn: b.studentNameEn || b.studentNameAr || b.userName || "",
            courseId: course.id,
            courseTitleAr: titleAr,
            courseTitleEn: titleEn,
            providerName: course.providerName || "Afaq Training",
            providerLineEn: providerEn,
            trainerId: course.trainerId || "",
            providerType: course.providerType || "afaq",
            duration: getLocalizedText(course.duration, "en") || getLocalizedText(course.duration) || "",
            deliveryMode: course.deliveryMode || "online",
            issueDate,
            issuedByUid: state.user.uid,
            createdAt: serverTimestamp(),
            createdAtMs: Date.now()
          };

          await setDoc(doc(db, "certificates", code), certObj);
          await updateDoc(doc(db, "wallet_requests", b.id), {
            attendanceStatus: "attended",
            certificateCode: code,
            certificateIssuedAtMs: Date.now()
          });

          const rateRoute = course.trainerId
            ? {
                tab: "agencies",
                officeType: course.providerType === "center" ? "center" : "trainer",
                officeId: course.trainerId
              }
            : { tab: "account", subTab: "portfolio" };

          sendNotification({
            userId: b.userId,
            type: "cert_issued",
            titleAr: "مبروك! تم تأكيد حضورك وصدرت شهادتك من آفاق 🏅",
            titleEn: "Attendance Confirmed — Certificate Issued 🏅",
            bodyAr: `تمت إضافة شهادة (${titleAr}) بكود (${code}) في حسابك وبورتفوليوك. يمكنك طباعتها A4 أو طلبها ورقياً، كما يمكنك الآن تقييم المدرب/المركز.`,
            bodyEn: `Your certificate (${code}) for ${titleEn} is ready in your account.`,
            route: { tab: "account", subTab: "portfolio" }
          });

          if (course.trainerId) {
            sendNotification({
              userId: b.userId,
              type: "new_review",
              titleAr: "⭐ قيّم تجربتك في الكورس الآن",
              titleEn: "⭐ Rate Your Course Trainer / Center",
              bodyAr: `بعد إتمامك كورس (${titleAr})، اضغط هنا لتقييم المدرب أو مركز التدريب ومساعدة غيرك.`,
              bodyEn: `Tap here to rate your experience in ${titleEn}.`,
              route: rateRoute
            });
          }

          showToast(`تم تأكيد الحضور وإصدار الشهادة (${code}) بنجاح 🏅`);
          await loadAllData();
          await openTrainerAttendanceDashboard(course, ctx);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      });
    });

    // تسجيل غياب
    body.querySelectorAll(".btn-mark-absent").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "wallet_requests", btn.dataset.bid), {
            attendanceStatus: "absent"
          });
          showToast("تم تسجيل الغياب.");
          await openTrainerAttendanceDashboard(course, ctx);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      });
    });
  } catch (err) {
    body.innerHTML = `<p class="error-msg">${err.message}</p>`;
  }
}

// ===== 5. طلب تأجيل أو إلغاء الكورس (يرسل لموافقة الإدارة أولاً) =====
export function openCourseChangeRequestModal(course, kind, ctx) {
  const { core, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const isPostpone = kind === "postpone";

  document.getElementById("courseChangeReqTitle").textContent = isPostpone
    ? "📅 طلب تأجيل موعد الكورس"
    : "⛔ طلب إلغاء الكورس";

  document.getElementById("courseChangeReqBody").innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:10px">
      الكورس: <strong>${escapeHtml(titleAr)}</strong> (الموعد الحالي: ${escapeHtml(course.startDate || "-")})
    </div>
    ${!isPostpone ? `
      <div class="expiry-banner danger" style="margin-bottom:10px">
        ⚠️ <b>تنبيه هام:</b> لن يتم الإلغاء إلا بعد موافقة إدارة آفاق.<br/>
        • عند إلغاء الكورس من طرف المدرب أو المركز، <b>لا يُرد مبلغ الجدية (100 ج.م)</b>، ويتم رد مبالغ المتدربين بالكامل لمحافظهم.
      </div>
    ` : `
      <div class="company-info-banner">
        📅 يتم مراجعة طلب التأجيل من الإدارة، وعند الموافقة يصل إشعار تلقائي لجميع المتدربين بالموعد الجديد.
      </div>
    `}
    <form id="courseChangeReqForm">
      ${isPostpone ? `
        <div class="form-group">
          <label class="form-label">تاريخ البدء الجديد المقترح *</label>
          <input type="date" id="inpNewCourseDate" class="input" required value="${escapeHtml(course.startDate || "2027-02-01")}" />
        </div>
      ` : ""}
      <div class="form-group">
        <label class="form-label">سبب ${isPostpone ? "التأجيل" : "الإلغاء"} *</label>
        <textarea id="inpChangeReason" class="textarea" required placeholder="اكتب السبب بوضوح للإدارة..."></textarea>
      </div>
      <button type="submit" id="btnSendCourseChangeReq" class="${isPostpone ? "btn-gold" : "btn-danger"} full-width">
        إرسال طلب ${isPostpone ? "التأجيل" : "الإلغاء"} لإدارة آفاق
      </button>
    </form>
  `;
  document.getElementById("courseChangeReqModal").classList.remove("hidden");

  document.getElementById("courseChangeReqForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSendCourseChangeReq");
    btn.disabled = true;
    try {
      const reason = document.getElementById("inpChangeReason").value.trim();
      const newStartDate = isPostpone ? document.getElementById("inpNewCourseDate").value : "";

      await addDoc(collection(db, "agency_requests"), {
        requestType: isPostpone ? "course_postpone_req" : "course_cancel_req",
        userId: state.user.uid,
        userEmail: state.user.email,
        userName: state.userData?.name || state.user.email,
        courseId: course.id,
        courseTitle: titleAr,
        oldStartDate: course.startDate || "",
        newStartDate,
        reason,
        status: "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });

      sendNotification({
        userId: "ADMIN",
        type: "trainer_course_pending",
        titleAr: isPostpone ? `📅 طلب تأجيل كورس: ${titleAr}` : `⛔ طلب إلغاء كورس: ${titleAr}`,
        titleEn: isPostpone ? `Course Postpone Request` : `Course Cancel Request`,
        bodyAr: `${state.userData?.name || state.user.email} يطلب ${isPostpone ? `تأجيل الكورس إلى ${newStartDate}` : "إلغاء الكورس"} — السبب: ${reason}`,
        bodyEn: `${reason}`,
        route: { tab: "account", subTab: "admin", adminTab: "courses" }
      });

      document.getElementById("courseChangeReqModal").classList.add("hidden");
      showToast(`تم إرسال طلب ${isPostpone ? "التأجيل" : "الإلغاء"} لإدارة آفاق للمراجعة والموافقة ✓`);
      await loadAllData();
    } catch (err) {
      showToast(err.message);
      btn.disabled = false;
    }
  });
}

// ===== 6. تنفيذ موافقة الإدارة على إلغاء الكورس (من المدرب/المركز) أو تأجيله =====
export async function handleAdminApproveCourseCancel(req, ctx) {
  const { core, loadAllData } = ctx;
  const { showToast, sendNotification } = core();
  try {
    // 1. تعليم الكورس كملغي من طرف المدرب/المركز (بدون رد جدية الـ 100 ج.م)
    await updateDoc(doc(db, "home_posts", req.courseId), {
      cancelled: true,
      cancelledByHost: true,
      cancelReason: req.reason || ""
    });

    // 2. رد المبلغ 100% لمحفظة كل متدرب داخل التطبيق + إرسال إشعار للتواصل مع الإدارة لاسترداد الكاش
    const snap = await getDocs(
      query(collection(db, "wallet_requests"), where("courseId", "==", req.courseId))
    );
    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      const amt = Number(b.amountEGP || 0);
      if (b.paidFromWallet && b.status === "approved" && amt > 0) {
        const uSnap = await getDoc(doc(db, "users", b.userId));
        if (uSnap.exists()) {
          await updateDoc(doc(db, "users", b.userId), {
            balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt
          });
        }
        await updateDoc(doc(db, "wallet_requests", d.id), {
          status: "cancelled",
          cancelledByHost: true,
          refundedEGP: amt
        });
        sendNotification({
          userId: b.userId,
          type: "course_cancelled_admin",
          titleAr: `⛔ إلغاء كورس (${req.courseTitle}) — تم رد المبلغ لمحفظتك`,
          titleEn: `Course Cancelled — Refund Added to Wallet`,
          bodyAr: `تم إلغاء كورس (${req.courseTitle}) ونزل المبلغ كاملاً (${amt} ج.م) في محفظتك بالتطبيق فوراً. إذا رغبت في استرداد المبلغ نقداً تواصل مع الإدارة أو قدّم طلب سحب لتحويله بالطريقة المتفق عليها.`,
          bodyEn: `Course (${req.courseTitle}) was cancelled. ${amt} EGP returned to your wallet. Contact admin to withdraw externally.`,
          route: { tab: "account", subTab: "wallet" }
        });
      } else {
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", cancelledByHost: true });
        sendNotification({
          userId: b.userId,
          type: "course_cancelled_admin",
          titleAr: `إشعار بإلغاء كورس (${req.courseTitle})`,
          titleEn: `Course Cancelled`,
          bodyAr: `تم إلغاء كورس (${req.courseTitle}) الذي قمت بتسجيل حجز مبدئي فيه.`,
          bodyEn: `Course (${req.courseTitle}) has been cancelled.`,
          route: { tab: "requests" }
        });
      }
    }

    // 3. تحديث حالة الطلب وإبلاغ المدرب/المركز
    await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
    sendNotification({
      userId: req.userId,
      type: "trainer_course_rejected",
      titleAr: "تمت الموافقة على إلغاء الكورس",
      titleEn: "Course Cancellation Approved",
      bodyAr: `تم إلغاء كورس (${req.courseTitle}) ورد مستحقات المتدربين لمحافظهم (مبلغ الجدية غير مسترد في حالة الإلغاء من طرفك).`,
      bodyEn: `Cancellation of (${req.courseTitle}) was approved.`
    });

    showToast("تم اعتماد إلغاء الكورس ورد المبالغ كاملة لمحافظ المتدربين وإرسال الإشعارات ✓");
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

export async function handleAdminApproveCoursePostpone(req, ctx) {
  const { core, loadAllData } = ctx;
  const { showToast, sendNotification } = core();
  try {
    const newDate = req.newStartDate || req.oldStartDate;

    // 1. تحديث تاريخ الكورس وتاريخ الشات الجماعي
    await updateDoc(doc(db, "home_posts", req.courseId), {
      startDate: newDate,
      postponedFrom: req.oldStartDate || "",
      postponeReason: req.reason || ""
    });
    try {
      await updateDoc(doc(db, "chats", `course_${req.courseId}`), {
        courseStartDate: newDate,
        lastMessage: `📅 تم تأجيل موعد بدء الكورس إلى ${newDate}`,
        updatedAtMs: Date.now()
      });
    } catch (_) {}

    // 2. تحديث الحجوزات وإرسال إشعار فوري لجميع المسجلين بالموعد الجديد
    const snap = await getDocs(
      query(collection(db, "wallet_requests"), where("courseId", "==", req.courseId))
    );
    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      await updateDoc(doc(db, "wallet_requests", d.id), { courseStartDate: newDate });
      sendNotification({
        userId: b.userId,
        type: "course_booked",
        titleAr: `📅 تم تأجيل موعد كورس (${req.courseTitle})`,
        titleEn: `Course Postponed to ${newDate}`,
        bodyAr: `تم تأجيل كورس (${req.courseTitle}) إلى الموعد الجديد: ${newDate}${req.reason ? ` — (${req.reason})` : ""}.`,
        bodyEn: `Course (${req.courseTitle}) has been postponed to ${newDate}.`,
        route: { tab: "requests" }
      });
    }

    await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
    sendNotification({
      userId: req.userId,
      type: "trainer_course_approved",
      titleAr: "تمت الموافقة على تأجيل الكورس ✓",
      titleEn: "Course Postponement Approved ✓",
      bodyAr: `تم تحديث موعد كورس (${req.courseTitle}) إلى ${newDate} وإرسال إشعار لجميع المتدربين.`,
      bodyEn: `Course postponed to ${newDate} and trainees notified.`
    });

    showToast(`تم اعتماد تأجيل الكورس إلى ${newDate} وإخطار جميع المتدربين ✓`);
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

// ===== 7. الشهادة الاحترافية A4 الإنجليزية + طلب النسخة الورقية (300 ج.م) =====
export function buildProfessionalCertA4Html(cert, escapeHtml) {
  const code = escapeHtml(cert.code || "AFAQ-2026-0000");
  const studentEn = escapeHtml(cert.studentNameEn || cert.studentName || "TRAINEE NAME");
  const courseEn = escapeHtml(cert.courseTitleEn || cert.courseTitle || "Professional Training Program");
  const providerEn = escapeHtml(cert.providerLineEn || "Afaq Training Platform");
  const issueDate = escapeHtml(cert.issueDate || new Date().toISOString().slice(0, 10));
  const duration = escapeHtml(cert.duration || "");
  const verifyUrl = `https://adelnabilabdullah-boop.github.io/afaq/?cert=${encodeURIComponent(cert.code || "")}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(verifyUrl)}`;

  return `
    <div class="cert-a4-sheet">
      <div class="cert-watermark">
        <div class="cert-watermark-text">AFAQ • آفاق • VERIFIED</div>
      </div>
      <div class="cert-inner-frame">
        <div class="cert-top-header">
          <div class="cert-brand-block">
            <svg class="cert-logo-svg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="afaqGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#FDE68A" />
                  <stop offset="50%" stop-color="#D4AF37" />
                  <stop offset="100%" stop-color="#9A7209" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="60" height="60" rx="14" fill="#0B1F3A" stroke="url(#afaqGoldGrad)" stroke-width="3" />
              <path d="M32 14 L48 48 L41 48 L37.5 40 L26.5 40 L23 48 L16 48 Z M32 24.5 L28.8 34 L35.2 34 Z" fill="url(#afaqGoldGrad)" />
            </svg>
            <div>
              <div class="cert-brand-title">AFAQ TRAINING</div>
              <div class="cert-brand-sub">Verified Career & Training Platform</div>
            </div>
          </div>
          <div class="cert-serial-box">
            <div>Certificate ID</div>
            <div class="cert-serial-code">${code}</div>
            <div>Issued: ${issueDate}</div>
          </div>
        </div>

        <div class="cert-kicker">Official Accredited Credential</div>
        <div class="cert-main-title">CERTIFICATE OF COMPLETION</div>
        <div class="cert-presented-to">This is proudly presented to</div>
        <div class="cert-student-name">${studentEn}</div>

        <div class="cert-body-text">
          for successfully attending and completing all training requirements of the professional program:
        </div>
        <div class="cert-course-name">${courseEn}</div>
        <div class="cert-provider-line">
          Trained by Afaq Training Platform — ${providerEn}${duration ? ` • Duration: ${duration}` : ""}
        </div>

        <div class="cert-footer-grid">
          <div class="cert-sig-col">
            <div class="cert-sig-script">Afaq Management</div>
            <div class="cert-sig-line"></div>
            <div class="cert-sig-label">Platform Director</div>
          </div>

          <div class="cert-official-seal">
            <div class="cert-seal-top">★ OFFICIAL ★</div>
            <div class="cert-seal-mid">AFAQ</div>
            <div class="cert-seal-bot">VERIFIED SEAL</div>
          </div>

          <div class="cert-qr-col">
            <img src="${qrSrc}" class="cert-qr-img" alt="QR Verification" />
            <div class="cert-qr-caption">Scan to Verify</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function openCertificateA4Modal(cert, ctx) {
  const { core } = ctx;
  const { escapeHtml } = core();
  const certHtml = buildProfessionalCertA4Html(cert, escapeHtml);
  const price = getHardcopyPrice(ctx);

  document.getElementById("certA4ModalBody").innerHTML = `
    <div class="cert-preview-scroll">${certHtml}</div>
    <div class="actions-row" style="margin-top:14px">
      <button id="btnPrintCertA4Now" class="btn-primary full-width">🖨️ طباعة / حفظ الشهادة PDF (A4)</button>
      <button id="btnRequestHardcopyCert" class="btn-gold full-width">📦 طلب الشهادة ورقياً بالعلامة المائية والختم (${price} ج.م)</button>
    </div>
  `;
  document.getElementById("certA4Modal").classList.remove("hidden");

  document.getElementById("btnPrintCertA4Now").addEventListener("click", () => {
    document.getElementById("printContainer").innerHTML = certHtml;
    window.print();
  });

  document.getElementById("btnRequestHardcopyCert").addEventListener("click", () => {
    openHardcopyCertModal(cert, ctx);
  });
}

export function openHardcopyCertModal(cert, ctx) {
  const { core, loadAllData } = ctx;
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  const price = getHardcopyPrice(ctx);
  const bal = Number(state.userData?.balanceEGP || 0);
  const hasBalance = bal >= price;

  document.getElementById("hardcopyCertModalBody").innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:10px">
      <strong>🏅 الشهادة:</strong> ${escapeHtml(cert.courseTitleEn || cert.courseTitle)} (${escapeHtml(cert.code)})<br/>
      <strong>💰 التكلفة (شاملة الطباعة الفاخرة والعلامة المائية والختم والشحن):</strong> ${price} ${t("egp")}<br/>
      <strong>💳 رصيد محفظتك الحالي:</strong> <b style="color:${hasBalance ? "#15803D" : "#DC2626"}">${bal} ${t("egp")}</b>
    </div>

    ${!hasBalance ? `
      <div class="expiry-banner warn" style="margin-bottom:10px">
        ⚠️ رصيد محفظتك أقل من ${price} ج.م — سيتم حفظ الطلب في <b>«طلباتي — انتظار تأكيد دفع المبلغ»</b> لحين شحن المحفظة وتأكيده.
      </div>
    ` : ""}

    <form id="hardcopyCertForm">
      <div class="form-group"><label class="form-label">الاسم المستلم *</label><input type="text" id="inpHcName" class="input" required value="${escapeHtml(cert.studentNameAr || state.userData?.name || "")}" /></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">رقم الهاتف للتواصل والشحن *</label><input type="tel" id="inpHcPhone" class="input" required value="${escapeHtml(state.userData?.portfolio?.phone || "")}" /></div>
        <div class="form-group"><label class="form-label">المحافظة / المدينة *</label><input type="text" id="inpHcCity" class="input" required value="${escapeHtml(core().getLocalizedText(state.userData?.portfolio?.city) || "")}" /></div>
      </div>
      <div class="form-group"><label class="form-label">العنوان التفصيلي للاستلام *</label><textarea id="inpHcAddress" class="textarea" required placeholder="الشارع، رقم العمارة، الدور، أقرب علامة مميزة..."></textarea></div>
      <div class="form-group"><label class="form-label">ملاحظات إضافية (اختياري)</label><input type="text" id="inpHcNotes" class="input" placeholder="أوقات التواجد للاستلام..." /></div>
      <button type="submit" id="btnSubmitHardcopy" class="${hasBalance ? "btn-primary" : "btn-gold"} full-width">
        ${hasBalance ? `تأكيد الطلب وخصم ${price} ج.م من المحفظة ✓` : "تسجيل الطلب في «طلباتي» لحين الشحن ⏳"}
      </button>
    </form>
  `;
  document.getElementById("hardcopyCertModal").classList.remove("hidden");

  document.getElementById("hardcopyCertForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSubmitHardcopy");
    btn.disabled = true;
    try {
      const receiverName = document.getElementById("inpHcName").value.trim();
      const phone = document.getElementById("inpHcPhone").value.trim();
      const city = document.getElementById("inpHcCity").value.trim();
      const address = document.getElementById("inpHcAddress").value.trim();
      const notes = document.getElementById("inpHcNotes").value.trim();

      if (hasBalance && price > 0) {
        const newBal = bal - price;
        await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
        state.userData.balanceEGP = newBal;
      }

      await addDoc(collection(db, "wallet_requests"), {
        requestType: "cert_hardcopy",
        userId: state.user.uid,
        userEmail: state.user.email,
        userName: receiverName,
        certCode: cert.code,
        courseTitle: cert.courseTitleEn || cert.courseTitle || "",
        studentNameEn: cert.studentNameEn || "",
        phone,
        city,
        address,
        notes,
        amountEGP: price,
        paidFromWallet: hasBalance,
        shippingStatus: hasBalance ? "paid_preparing" : "awaiting_payment",
        status: hasBalance ? "approved" : "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });

      sendNotification({
        userId: "ADMIN",
        type: "wallet_topup",
        titleAr: `📦 طلب شهادة ورقية (${cert.code})`,
        titleEn: `Hardcopy Certificate Request`,
        bodyAr: `${receiverName} (${city}) طلب الشهادة الورقية — ${hasBalance ? `مدفوع ${price} ج.م ✓` : "انتظار الدفع ⏳"}`,
        bodyEn: `${receiverName} requested hardcopy certificate.`,
        route: { tab: "account", subTab: "admin", adminTab: "wallet" }
      });

      document.getElementById("hardcopyCertModal").classList.add("hidden");
      document.getElementById("certA4Modal").classList.add("hidden");
      showToast(
        hasBalance
          ? "تم تأكيد طلب الشهادة الورقية وخصم المبلغ وجاري تجهيزها للشحن ✓"
          : "تم تحويل الطلب إلى «طلباتي — انتظار تأكيد دفع المبلغ» لحين شحن المحفظة ⏳"
      );
      core().refreshAccountUI();
      await loadAllData();
      if (!hasBalance) core().openTab("requests");
    } catch (err) {
      showToast(err.message);
      btn.disabled = false;
    }
  });
}

export async function payPendingHardcopyRequest(req, ctx) {
  const { core, loadAllData } = ctx;
  const { state, t, showToast, sendNotification } = core();
  const price = Number(req.amountEGP || getHardcopyPrice(ctx));
  const bal = Number(state.userData?.balanceEGP || 0);

  if (bal < price) {
    showToast(`رصيد محفظتك (${bal} ج.م) أقل من المطلوب (${price} ج.م). اشحن المحفظة أولاً.`);
    ctx.openAccountWithTab("wallet");
    return;
  }

  const ok = await core().showConfirm({
    title: "دفع وتأكيد الشهادة الورقية",
    bodyHtml: `سيتم خصم <b>${price} ${t("egp")}</b> من محفظتك لتأكيد طباعة وشحن الشهادة الورقية (<b>${core().escapeHtml(req.certCode)}</b>).`
  });
  if (!ok) return;

  try {
    const newBal = bal - price;
    await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
    state.userData.balanceEGP = newBal;

    await updateDoc(doc(db, "wallet_requests", req.id), {
      paidFromWallet: true,
      shippingStatus: "paid_preparing",
      status: "approved",
      paidAtMs: Date.now()
    });

    sendNotification({
      userId: "ADMIN",
      type: "wallet_topup",
      titleAr: `📦 تم دفع طلب الشهادة الورقية (${req.certCode}) ✓`,
      titleEn: `Hardcopy Certificate Paid ✓`,
      bodyAr: `${req.userName} دفع ${price} ج.م — العنوان: ${req.city} / ${req.address} — هاتف: ${req.phone}`,
      bodyEn: `Paid ${price} EGP for hardcopy ${req.certCode}.`,
      route: { tab: "account", subTab: "admin", adminTab: "wallet" }
    });

    showToast("تم الدفع وتأكيد طلب الشهادة الورقية وجاري التجهيز للشحن ✓");
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}
