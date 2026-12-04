// ===== نظام الكورسات المتكامل: الحجز، الرصيد المعلّق وعمولة 15%، الشات الجماعي، الحضور، البريزنتيشن 48 ساعة، والشهادة A4 =====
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
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

const AFAQ_CERT_ASSETS = {
  logo: "./logo.jpg",
  stamp: "./stamp.jpg",
  signature: "./signature.jpg"
};

function getHardcopyPrice(ctx) {
  return Math.max(0, Number(ctx.s?.transferSettings?.hardcopyCertPriceEGP ?? DEFAULT_HARDCOPY_PRICE));
}

function getCommissionPct(ctx) {
  if (typeof ctx?.getCourseCommissionPct === "function") {
    return ctx.getCourseCommissionPct();
  }
  return Math.max(0, Number(ctx?.s?.transferSettings?.courseCommissionPct ?? 15));
}

function calculateCourseSplit(priceEGP, commPct) {
  const gross = Math.max(0, Number(priceEGP || 0));
  const pct = Math.min(90, Math.max(0, Number(commPct ?? 15)));
  const afaqCommissionEGP = Math.round((gross * pct) / 100);
  const trainerNetEGP = Math.max(0, gross - afaqCommissionEGP);
  return { gross, pct, afaqCommissionEGP, trainerNetEGP };
}

function parseDateStartMs(dateStr) {
  if (!dateStr) return 0;
  const d = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function ensurePrintContainer() {
  let el = document.getElementById("printContainer");
  if (!el) {
    el = document.createElement("div");
    el.id = "printContainer";
    el.className = "print-only-container";
    document.body.appendChild(el);
  }
  return el;
}

// ===== دوال الرصيد المعلّق (إضافة / خصم / تجميد / تحويل للقابل للسحب) =====
export async function creditTrainerPendingBalance(trainerId, netAmountEGP, courseTitleAr, commPct, coreFn) {
  const amt = Math.max(0, Number(netAmountEGP || 0));
  if (!trainerId || trainerId === "ADMIN" || amt <= 0) return;
  try {
    const ref = doc(db, "users", trainerId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const curPending = Number(snap.data()?.pendingBalanceEGP || 0);
    await updateDoc(ref, { pendingBalanceEGP: curPending + amt });

    if (coreFn) {
      coreFn().sendNotification({
        userId: trainerId,
        type: "topup_approved",
        titleAr: `⏳ نزل ${amt} ج.م في رصيدك المعلّق`,
        titleEn: `⏳ ${amt} EGP Added to Pending Balance`,
        bodyAr: `حجز متدرب جديد في كورس (${courseTitleAr}) — صافي مستحقاتك بعد عمولة آفاق (${commPct}%) هو ${amt} ج.م (يُتاح للسحب بعد انتهاء الكورس).`,
        bodyEn: `New booking in (${courseTitleAr}): ${amt} EGP added to your pending balance after ${commPct}% fee.`,
        route: { tab: "account", subTab: "wallet" }
      });
    }
  } catch (err) {
    console.error("Credit pending balance error:", err);
  }
}

export async function deductTrainerPendingBalance(trainerId, netAmountEGP) {
  const amt = Math.max(0, Number(netAmountEGP || 0));
  if (!trainerId || trainerId === "ADMIN" || amt <= 0) return;
  try {
    const ref = doc(db, "users", trainerId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const curPending = Number(snap.data()?.pendingBalanceEGP || 0);
    await updateDoc(ref, { pendingBalanceEGP: Math.max(0, curPending - amt) });
  } catch (err) {
    console.error("Deduct pending balance error:", err);
  }
}

export async function toggleCourseFundsFreeze(courseId, freezeFlag, reason = "", ctx = null) {
  if (!courseId) return;
  try {
    await updateDoc(doc(db, "home_posts", courseId), {
      fundsFrozen: Boolean(freezeFlag),
      fundsFrozenReason: freezeFlag ? (reason || "تجميد إداري لحين مراجعة البلاغ") : "",
      fundsFrozenAtMs: freezeFlag ? Date.now() : 0
    });
    if (ctx?.core) {
      ctx.core().showToast(
        freezeFlag
          ? "🔒 تم تجميد الرصيد المعلّق للكورس لحين الفصل في البلاغ."
          : "🔓 تم فك تجميد الرصيد المعلّق للكورس بنجاح."
      );
    }
  } catch (err) {
    if (ctx?.core) ctx.core().showToast(err.message);
  }
}

export async function releaseCoursePendingFunds(course, ctx) {
  const { core, loadAllData } = ctx;
  const { showToast, sendNotification, getLocalizedText } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title) || "كورس آفاق";
  const commPct = getCommissionPct(ctx);

  try {
    const courseSnap = await getDoc(doc(db, "home_posts", course.id));
    const liveCourse = courseSnap.exists() ? { ...course, ...courseSnap.data() } : course;

    if (liveCourse.fundsFrozen) {
      showToast("⛔ لا يمكن تحويل المستحقات حالياً لأن رصيد الكورس مجمّد بسبب بلاغ مفتوح. قم بفك التجميد أولاً بعد المراجعة.");
      return;
    }

    const snap = await getDocs(
      query(collection(db, "wallet_requests"), where("courseId", "==", course.id))
    );
    const eligible = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter(
        (b) =>
          b.requestType === "course_booking" &&
          b.status === "approved" &&
          b.paidFromWallet &&
          b.payoutStatus !== "released" &&
          b.payoutStatus !== "refunded"
      );

    if (!eligible.length) {
      showToast("لا توجد مستحقات معلّقة متبقية لتحويلها لهذا الكورس.");
      return;
    }

    const trainerId = liveCourse.trainerId || eligible.find((b) => b.trainerId)?.trainerId || "";
    if (!trainerId || trainerId === "ADMIN") {
      showToast("هذا الكورس تابع لإدارة آفاق مباشرة ولا يوجد مدرب خارجي لتحويل رصيد له.");
      return;
    }

    let totalNetToRelease = 0;
    let totalCommission = 0;
    for (const b of eligible) {
      const split = calculateCourseSplit(b.amountEGP, b.commissionPct ?? commPct);
      const net = b.trainerNetEGP !== undefined ? Number(b.trainerNetEGP) : split.trainerNetEGP;
      const comm = b.afaqCommissionEGP !== undefined ? Number(b.afaqCommissionEGP) : split.afaqCommissionEGP;
      totalNetToRelease += Math.max(0, net);
      totalCommission += Math.max(0, comm);
    }

    const ok = await core().showConfirm({
      title: "💸 فك وتحويل الرصيد المعلّق للمدرب / المركز",
      bodyHtml: `
        سيتم تحويل صافي مستحقات كورس (<b>${core().escapeHtml(titleAr)}</b>) من <b>الرصيد المعلّق</b> إلى <b>الرصيد القابل للسحب</b>:<br/>
        • عدد المتدربين المؤكدين: <b>${eligible.length}</b><br/>
        • عمولة منصة آفاق: <b>${totalCommission} ج.م</b><br/>
        • صافي المستحقات المُحوَّلة للمدرب/المركز: <b style="color:#15803D">${totalNetToRelease} ج.م</b>
      `
    });
    if (!ok) return;

    const uRef = doc(db, "users", trainerId);
    const uSnap = await getDoc(uRef);
    if (!uSnap.exists()) {
      showToast("تعذّر العثور على حساب المدرب في قاعدة البيانات.");
      return;
    }

    const curBal = Number(uSnap.data()?.balanceEGP || 0);
    const curPending = Number(uSnap.data()?.pendingBalanceEGP || 0);

    await updateDoc(uRef, {
      balanceEGP: curBal + totalNetToRelease,
      pendingBalanceEGP: Math.max(0, curPending - totalNetToRelease)
    });

    for (const b of eligible) {
      await updateDoc(doc(db, "wallet_requests", b.id), {
        payoutStatus: "released",
        payoutReleasedAtMs: Date.now()
      });
    }

    await updateDoc(doc(db, "home_posts", course.id), {
      payoutCompleted: true,
      payoutReleasedTotalEGP: totalNetToRelease,
      payoutReleasedAtMs: Date.now()
    });

    sendNotification({
      userId: trainerId,
      type: "topup_approved",
      titleAr: `✅ تم تحويل مستحقات كورس (${titleAr}) للرصيد القابل للسحب`,
      titleEn: `✅ Course Earnings Unlocked (${totalNetToRelease} EGP)`,
      bodyAr: `تم فك الرصيد المعلّق وإضافة ${totalNetToRelease} ج.م (بعد خصم عمولة آفاق) إلى رصيدك القابل للسحب. يمكنك طلب السحب الآن خلال يوم عمل واحد.`,
      bodyEn: `${totalNetToRelease} EGP has been moved to your withdrawable wallet balance.`,
      route: { tab: "account", subTab: "wallet" }
    });

    showToast(`تم تحويل ${totalNetToRelease} ج.م إلى الرصيد القابل للسحب للمدرب/المركز ✓`);
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

// ===== جلب ملفات الهوية (لوجو الأونلاين + بنر الأوفلاين) من Firestore =====
export async function fetchBrandAssets() {
  try {
    const snap = await getDoc(doc(db, "settings", "brand_assets"));
    if (snap.exists()) {
      const d = snap.data() || {};
      return {
        onlineLogoUrl: d.onlineLogoUrl || AFAQ_CERT_ASSETS.logo,
        offlineBannerUrl: d.offlineBannerUrl || "",
        updatedAtMs: d.updatedAtMs || 0
      };
    }
  } catch (_) {}
  return {
    onlineLogoUrl: AFAQ_CERT_ASSETS.logo,
    offlineBannerUrl: "",
    updatedAtMs: 0
  };
}

// ===== 1. حقن النوافذ الخاصة بالكورسات والشهادة الورقية وملفات الهوية =====
export function injectCourseModals() {
  ensurePrintContainer();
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
      <div class="modal-box ats-modal-box" style="max-width:860px">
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

    <div id="brandKitModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="brandKitModalTitle">🎨 ملفات الهوية البصرية لمنصة آفاق</h3>
          <button class="close-modal" data-close-crs="brandKitModal">✕</button>
        </div>
        <div class="ats-modal-body" id="brandKitModalBody"></div>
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

// ===== نافذة تحميل لوجو الأونلاين وبنر الأوفلاين للمدربين والمراكز =====
export async function openBrandAssetsDownloadModal(ctx) {
  injectCourseModals();
  const isAr = (ctx?.core?.()?.state?.lang || "ar") === "ar";
  const body = document.getElementById("brandKitModalBody");
  const title = document.getElementById("brandKitModalTitle");
  if (title) {
    title.textContent = isAr
      ? "📥 تحميل لوجو وبنر منصة آفاق للمدربين والمراكز"
      : "📥 Download Afaq Official Logo & Banner";
  }
  if (body) body.innerHTML = `<p class="muted-sm">${isAr ? "جاري تحميل الملفات المعتمدة..." : "Loading official assets..."}</p>`;
  document.getElementById("brandKitModal")?.classList.remove("hidden");

  const assets = await fetchBrandAssets();
  const bannerHtml = assets.offlineBannerUrl
    ? `
      <img src="${assets.offlineBannerUrl}" alt="Afaq Offline Banner" class="brand-kit-preview-banner" />
      <a href="${assets.offlineBannerUrl}" download="afaq-offline-banner.jpg" class="btn-gold btn-sm" style="display:inline-block;text-decoration:none">
        📥 ${isAr ? "تحميل بنر قاعات الأوفلاين (للطباعة)" : "Download Offline Hall Banner"}
      </a>
    `
    : `
      <div class="note-box" style="margin:0">
        ${isAr
          ? "⏳ سيتم إتاحة تصميم بنر قاعات الأوفلاين هنا فور رفعه من إدارة منصة آفاق (مضافاً إليه كود QR ولينك التطبيق)."
          : "⏳ The official offline hall banner (with QR & App link) will appear here once uploaded by Afaq Management."}
      </div>
    `;

  if (body) {
    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:12px">
        ${isAr
          ? "<strong>📌 التزام إجباري للمدربين والأكاديميات:</strong><br/>• يُوضع <b>لوجو منصة آفاق</b> بوضوح في شرائح البريزنتيشن الأونلاين.<br/>• يُوضع <b>بنر منصة آفاق</b> داخل قاعة التدريب في الكورسات الأوفلاين."
          : "<strong>📌 Mandatory for Trainers &amp; Academies:</strong><br/>• Display <b>Afaq Logo</b> inside online presentation slides.<br/>• Display <b>Afaq Banner</b> inside offline training halls."}
      </div>

      <div class="brand-kit-section">
        <h4>1. ${isAr ? "لوجو منصة آفاق الرسمي (لشرائح الأونلاين)" : "Official Afaq Logo (Online Slides)"}</h4>
        <img src="${assets.onlineLogoUrl}" alt="Afaq Logo" class="brand-kit-preview-logo" />
        <a href="${assets.onlineLogoUrl}" download="afaq-logo.jpg" class="btn-primary btn-sm" style="display:inline-block;text-decoration:none">
          📥 ${isAr ? "تحميل اللوجو الرسمي" : "Download Official Logo"}
        </a>
      </div>

      <div class="brand-kit-section">
        <h4>2. ${isAr ? "بنر منصة آفاق الرسمي (لقاعات الأوفلاين)" : "Official Afaq Banner (Offline Halls)"}</h4>
        ${bannerHtml}
      </div>
    `;
  }
}

// ===== نافذة رفع/تحديث اللوجو والبنر (تُستدعى من لوحة الإدارة) =====
export async function openAdminBrandAssetsUploadModal(ctx) {
  injectCourseModals();
  const { core } = ctx;
  const { showToast } = core();
  const body = document.getElementById("brandKitModalBody");
  const title = document.getElementById("brandKitModalTitle");
  if (title) title.textContent = "⚙️ إدارة لوجو وبنر المدربين والمراكز (إدارة فقط)";
  document.getElementById("brandKitModal")?.classList.remove("hidden");

  const current = await fetchBrandAssets();
  body.innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:12px">
      ارفع هنا <b>لوجو البريزنتيشن</b> و<b>بنر قاعات الأوفلاين</b> (وقت ما يجهز بالـ QR ولينك Google Play)، وسيظهر فوراً للتحميل عند جميع المدربين ومراكز التدريب.
    </div>
    <form id="adminBrandAssetsForm">
      <div class="form-group">
        <label class="form-label">1. لوجو البريزنتيشن (للأونلاين — اختياري للتحديث):</label>
        <input type="file" id="inpAdminOnlineLogo" class="input" accept="image/*" />
      </div>
      <div class="form-group">
        <label class="form-label">2. بنر قاعات الأوفلاين (بالـ QR ولينك التطبيق):</label>
        <input type="file" id="inpAdminOfflineBanner" class="input" accept="image/*" />
        ${current.offlineBannerUrl ? `<div class="muted-xs" style="color:#15803D;margin-top:4px">✓ يوجد بنر مرفوع حالياً ومتاح للمدربين</div>` : `<div class="muted-xs" style="margin-top:4px">لم يُرفع بنر أوفلاين بعد.</div>`}
      </div>
      <button type="submit" id="btnSaveBrandAssets" class="btn-primary full-width">💾 حفظ وتحديث للمدربين والأكاديميات</button>
    </form>
  `;

  const compressImageToDataUrl = (file, maxWidth = 1100, quality = 0.82) => new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  document.getElementById("adminBrandAssetsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSaveBrandAssets");
    btn.disabled = true;
    try {
      const logoFile = document.getElementById("inpAdminOnlineLogo").files?.[0];
      const bannerFile = document.getElementById("inpAdminOfflineBanner").files?.[0];
      if (!logoFile && !bannerFile) {
        showToast("اختر صورة واحدة على الأقل للرفع.");
        btn.disabled = false;
        return;
      }
      const payload = { updatedAtMs: Date.now() };
      if (logoFile) payload.onlineLogoUrl = await compressImageToDataUrl(logoFile, 600, 0.88);
      if (bannerFile) payload.offlineBannerUrl = await compressImageToDataUrl(bannerFile, 1100, 0.8);

      await setDoc(doc(db, "settings", "brand_assets"), payload, { merge: true });
      document.getElementById("brandKitModal")?.classList.add("hidden");
      showToast("تم حفظ وتحديث اللوجو والبنر وظهرا فوراً لجميع المدربين والمراكز ✓");
    } catch (err) {
      showToast(`خطأ في الحفظ: ${err.message}`);
      btn.disabled = false;
    }
  });
}

// ===== 2. الشات الجماعي للكورس =====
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
        chatManualMode: "auto",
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

// ===== 3. نافذة حجز الكورس + توزيع عمولة 15% والرصيد المعلّق تلقائياً =====
export function openCourseBookingModalV2(course, ctx) {
  const { core, formatCourseProviderLine, formatCourseModeLine, loadAllData } = ctx;
  const { state, t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const titleEn = getLocalizedText(course.title, "en") || titleAr;
  const price = Number(course.priceEGP || 0);
  const bal = Number(state.userData?.balanceEGP || 0);
  const hasBalance = bal >= price;
  const commPct = getCommissionPct(ctx);
  const split = calculateCourseSplit(price, commPct);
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
        • الدفع يتم عبر <b>منصة آفاق فقط</b>؛ ويظل مبلغ الكورس محفوظاً كـ <b>رصيد معلّق</b> لضمان حقك حتى انتهاء الكورس.<br/>
        • <b>سياسة الاسترداد:</b> استرداد كامل 100% عند الإلغاء قبل بدء الكورس بـ 48 ساعة على الأقل أو في حال إلغاء الكورس من جهة التدريب أو الإدارة.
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
        commissionPct: split.pct,
        afaqCommissionEGP: split.afaqCommissionEGP,
        trainerNetEGP: split.trainerNetEGP,
        payoutStatus: payNow ? "pending" : "unpaid",
        paidFromWallet: payNow,
        attendanceStatus: "pending",
        certificateCode: "",
        status: payNow ? "approved" : "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });

      if (payNow) {
        await ensureCourseGroupAndJoin(course, state.user.uid, quadAr, false);
        if (course.trainerId) {
          await creditTrainerPendingBalance(course.trainerId, split.trainerNetEGP, titleAr, split.pct, core);
        }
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
        bodyAr: `${quadAr} حجز كورس (${titleAr}) — ${payNow ? `مدفوع ${price} ج.م (عمولة آفاق ${split.afaqCommissionEGP} / معلّق للمدرب ${split.trainerNetEGP})` : "مبدئي لحين الشحن ⏳"}`,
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
  const commPct = getCommissionPct(ctx);
  const split = calculateCourseSplit(price, booking.commissionPct ?? commPct);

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
      commissionPct: split.pct,
      afaqCommissionEGP: split.afaqCommissionEGP,
      trainerNetEGP: split.trainerNetEGP,
      payoutStatus: "pending",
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

    if (crs.trainerId) {
      await creditTrainerPendingBalance(crs.trainerId, split.trainerNetEGP, booking.courseTitle, split.pct, core);
    }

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

// ===== 4. داشبورد الحضور + البريزنتيشن (48 ساعة) + ملخص الرصيد المعلّق وعمولة 15% =====
export async function openTrainerAttendanceDashboard(course, ctx) {
  const { core, isSuperAdmin, openChatThread, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const titleEn = getLocalizedText(course.title, "en") || titleAr;
  const isOwner = state.user && course.trainerId === state.user.uid;
  const adminFlag = Boolean(isSuperAdmin && isSuperAdmin());
  const commPct = getCommissionPct(ctx);

  document.getElementById("attendanceModalTitle").textContent = `🎓 إدارة الكورس: ${titleAr}`;
  const body = document.getElementById("attendanceModalBody");
  body.innerHTML = `<p class="muted-sm">جاري تحميل بيانات الكورس وقائمة المتدربين...</p>`;
  document.getElementById("attendanceModal").classList.remove("hidden");

  try {
    const [snap, courseSnap] = await Promise.all([
      getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", course.id))),
      getDoc(doc(db, "home_posts", course.id)).catch(() => null)
    ]);
    const liveCourse = courseSnap?.exists() ? { ...course, ...courseSnap.data() } : course;

    const bookings = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((b) => b.requestType === "course_booking" && b.status === "approved")
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));

    // حساب ملخص المالية: إجمالي الحجوزات + عمولة آفاق 15% + صافي معلّق + صافي محوّل
    let grossTotal = 0;
    let commissionTotal = 0;
    let pendingNetTotal = 0;
    let releasedNetTotal = 0;
    for (const b of bookings) {
      if (!b.paidFromWallet) continue;
      const sp = calculateCourseSplit(b.amountEGP, b.commissionPct ?? commPct);
      const net = b.trainerNetEGP !== undefined ? Number(b.trainerNetEGP) : sp.trainerNetEGP;
      const comm = b.afaqCommissionEGP !== undefined ? Number(b.afaqCommissionEGP) : sp.afaqCommissionEGP;
      grossTotal += sp.gross;
      commissionTotal += comm;
      if (b.payoutStatus === "released") releasedNetTotal += net;
      else if (b.payoutStatus !== "refunded") pendingNetTotal += net;
    }

    // حساب مهلة البريزنتيشن (3–7 أيام والحد الأقصى الإجباري 48 ساعة)
    const startMs = parseDateStartMs(liveCourse.startDate);
    const msLeft = startMs ? startMs - Date.now() : 0;
    const hoursLeft = startMs ? Math.ceil(msLeft / (60 * 60 * 1000)) : 999;
    const hasDeck = Boolean(liveCourse.presentationUrl || liveCourse.presentationName);
    const isOverdue48h = Boolean(startMs && msLeft > 0 && msLeft <= FORTY_EIGHT_HOURS_MS && !hasDeck);

    if (isOverdue48h) {
      const alertKey = `afaq_deck_overdue_${liveCourse.id}_${liveCourse.startDate}`;
      if (!localStorage.getItem(alertKey)) {
        localStorage.setItem(alertKey, "1");
        sendNotification({
          userId: "ADMIN",
          type: "trainer_course_pending",
          titleAr: `⚠️ تأخر تسليم بريزنتيشن كورس (${titleAr}) عن مهلة 48 ساعة`,
          titleEn: `Presentation Overdue (<48h): ${titleEn}`,
          bodyAr: `متبقي أقل من 48 ساعة على بدء كورس (${titleAr}) ولم يتم رفع البريزنتيشن بعد. يرجى المراجعة أو إيقاف المحاضرة.`,
          bodyEn: `Less than 48 hours left before ${titleEn} with no presentation uploaded.`,
          route: { tab: "account", subTab: "admin", adminTab: "courses" }
        });
      }
    }

    const deckStatusHtml = hasDeck
      ? `<div class="deck-status-pill ok">✓ تم تسليم البريزنتيشن: ${escapeHtml(liveCourse.presentationName || "مرفوع")} ${liveCourse.presentationApproved ? "(معتمد ✓)" : "(قيد مراجعة الإدارة)"}</div>`
      : isOverdue48h
        ? `<div class="deck-status-pill danger">🚨 تحذير: متبقي ${hoursLeft} ساعة فقط (أقل من 48 ساعة) ولم يُرفع البريزنتيشن — وصل إشعار لإدارة آفاق!</div>`
        : `<div class="deck-status-pill warn">⏳ مطلوب رفع البريزنتيشن قبل الموعد بـ 3–7 أيام (والحد الأقصى الإجباري 48 ساعة قبل البدء).</div>`;

    const isFrozen = Boolean(liveCourse.fundsFrozen);

    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:10px">
        <strong>📅 الموعد:</strong> ${escapeHtml(liveCourse.startDate || "-")} • <strong>المتدربون المؤكدون:</strong> ${bookings.length}
      </div>

      <!-- ملخص مالية الكورس: الرصيد المعلّق وعمولة آفاق 15% -->
      <div class="deck-compliance-box" style="border-inline-start-color:${isFrozen ? "#dc2626" : "#15803D"}">
        <div class="deck-compliance-head">
          <strong>💰 مستحقات الكورس والرصيد المعلّق (عمولة آفاق ${commPct}%)</strong>
          ${isFrozen ? `<span class="status-badge status-rejected">🔒 مجمّد لبلاغ</span>` : (pendingNetTotal > 0 ? `<span class="status-badge status-pending">⏳ معلّق حتى الانتهاء</span>` : `<span class="status-badge status-approved">✓ مُسوّى</span>`)}
        </div>
        <div class="muted-xs" style="line-height:1.85">
          • إجمالي الحجوزات المدفوعة: <b>${grossTotal} ج.م</b> &bull; عمولة آفاق (${commPct}%): <b>${commissionTotal} ج.م</b><br/>
          • صافي معلّق للمدرب/المركز: <b style="color:#b45309">${pendingNetTotal} ج.م</b> &bull; تم تحويله للقابل للسحب: <b style="color:#15803D">${releasedNetTotal} ج.م</b>
        </div>
        ${isFrozen ? `<div class="deck-status-pill danger" style="margin-top:6px">🔒 الرصيد المعلّق مجمّد مؤقتاً لحين مراجعة الإدارة${liveCourse.fundsFrozenReason ? `: (${escapeHtml(liveCourse.fundsFrozenReason)})` : "."}</div>` : ""}
        ${adminFlag && liveCourse.trainerId ? `
          <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
            ${!isFrozen && pendingNetTotal > 0 ? `<button type="button" id="btnReleasePendingDash" class="btn-success btn-sm">💸 تحويل المعلّق (${pendingNetTotal} ج.م) للقابل للسحب</button>` : ""}
            <button type="button" id="btnToggleFreezeDash" class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm">
              ${isFrozen ? "🔓 فك تجميد رصيد الكورس" : "🔒 تجميد الرصيد مؤقتاً"}
            </button>
          </div>
        ` : ""}
      </div>

      <!-- صندوق التزام البريزنتيشن والهوية البصرية -->
      <div class="deck-compliance-box">
        <div class="deck-compliance-head">
          <strong>📑 البريزنتيشن والهوية البصرية لمنصة آفاق</strong>
          <button type="button" id="btnDownloadBrandKit" class="btn-gold btn-sm">📥 تحميل اللوجو والبنر</button>
        </div>
        ${deckStatusHtml}
        <div class="muted-xs" style="margin:6px 0 8px">
          • <b>أونلاين:</b> ضع لوجو آفاق الرسمي في شرائح البريزنتيشن. • <b>أوفلاين:</b> ضع بنر آفاق الرسمي في القاعة.
        </div>
        ${(isOwner || adminFlag) ? `
          <div class="search-row" style="margin-top:6px">
            <input type="url" id="inpDeckLink" class="input" dir="ltr" placeholder="رابط البريزنتيشن (Google Drive / PDF / PPTX)..." value="${escapeHtml(liveCourse.presentationUrl || "")}" />
            <button type="button" id="btnSubmitDeckLink" class="btn-primary btn-sm">رفع للمراجعة</button>
          </div>
          ${liveCourse.presentationUrl ? `
            <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <a href="${escapeHtml(liveCourse.presentationUrl)}" target="_blank" rel="noopener" class="terms-inline-link">👁️ فتح البريزنتيشن المرفوع</a>
              ${adminFlag && !liveCourse.presentationApproved ? `<button type="button" id="btnAdminApproveDeck" class="btn-success btn-sm">✓ اعتماد البريزنتيشن (إدارة)</button>` : ""}
            </div>
          ` : ""}
        ` : ""}
      </div>

      <div class="actions-row" style="margin-top:0;margin-bottom:12px;flex-wrap:wrap">
        <button id="btnOpenCrsGroupFromDash" class="btn-primary btn-sm">💬 الشات الجماعي</button>
        ${liveCourse.deliveryMode !== "offline" && ctx.openLiveClassroomModal ? `<button id="btnOpenLiveFromDash" class="btn-gold btn-sm">🎥 القاعة الأونلاين / تجريبي</button>` : ""}
        ${(isOwner || adminFlag) && !liveCourse.cancelled ? `
          <button id="btnReqPostponeCrs" class="btn-outline btn-sm">📅 طلب تأجيل</button>
          <button id="btnReqCancelCrs" class="btn-danger-outline btn-sm">⛔ طلب إلغاء</button>
        ` : ""}
      </div>

      <div class="form-label" style="margin-bottom:8px">📋 كشف الحضور وإصدار الشهادات:</div>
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
                      <div class="muted-xs">${escapeHtml(b.userEmail || "")}${b.phone ? ` • 📞 ${escapeHtml(b.phone)}` : ""}${b.onlineAttendanceMins ? ` • ⏱️ أونلاين: ${b.onlineAttendanceMins} د` : ""}</div>
                    </div>
                    ${st === "attended"
                      ? `<span class="status-badge status-approved">✓ حضر — صدرت الشهادة</span>`
                      : st === "absent"
                        ? `<span class="status-badge status-rejected">✕ غائب</span>`
                        : `<span class="status-badge status-pending">قيد الانتظار</span>`}
                  </div>
                  ${b.certificateCode ? `
                    <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                      <span class="muted-xs" style="color:#15803D;font-weight:800">🏅 كود الشهادة: ${escapeHtml(b.certificateCode)}</span>
                      <button type="button" class="btn-outline btn-sm btn-preview-issued-cert" data-code="${escapeHtml(b.certificateCode)}">👁️ معاينة / طباعة A4</button>
                    </div>
                  ` : ""}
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

    document.getElementById("btnReleasePendingDash")?.addEventListener("click", async () => {
      await releaseCoursePendingFunds(liveCourse, ctx);
      await openTrainerAttendanceDashboard(liveCourse, ctx);
    });

    document.getElementById("btnToggleFreezeDash")?.addEventListener("click", async () => {
      await toggleCourseFundsFreeze(liveCourse.id, !isFrozen, "تجميد إداري للمراجعة", ctx);
      await openTrainerAttendanceDashboard(liveCourse, ctx);
    });

    document.getElementById("btnDownloadBrandKit")?.addEventListener("click", () => {
      openBrandAssetsDownloadModal(ctx);
    });

    document.getElementById("btnOpenLiveFromDash")?.addEventListener("click", () => {
      document.getElementById("attendanceModal").classList.add("hidden");
      ctx.openLiveClassroomModal(liveCourse, { isHost: true });
    });

    document.getElementById("btnSubmitDeckLink")?.addEventListener("click", async () => {
      const url = (document.getElementById("inpDeckLink")?.value || "").trim();
      if (!url) { showToast("يرجى إدخال رابط البريزنتيشن أولاً."); return; }
      try {
        await updateDoc(doc(db, "home_posts", liveCourse.id), {
          presentationUrl: url,
          presentationName: "عرض تقديمي مرفوع",
          presentationSubmittedAtMs: Date.now(),
          presentationApproved: adminFlag
        });
        sendNotification({
          userId: "ADMIN",
          type: "trainer_course_pending",
          titleAr: `📑 تم رفع بريزنتيشن كورس (${titleAr}) للمراجعة`,
          titleEn: `Presentation Uploaded: ${titleEn}`,
          bodyAr: `قام ${state.userData?.name || "المدرب"} برفع البريزنتيشن للمراجعة والتأكد من وضع لوجو آفاق.`,
          bodyEn: `Presentation submitted for review.`,
          route: { tab: "account", subTab: "admin", adminTab: "courses" }
        });
        showToast("تم رفع البريزنتيشن لإدارة آفاق للمراجعة بنجاح ✓");
        await openTrainerAttendanceDashboard(liveCourse, ctx);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById("btnAdminApproveDeck")?.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "home_posts", liveCourse.id), {
          presentationApproved: true,
          presentationApprovedAtMs: Date.now()
        });
        if (liveCourse.trainerId) {
          sendNotification({
            userId: liveCourse.trainerId,
            type: "trainer_course_approved",
            titleAr: `✓ تم اعتماد بريزنتيشن كورس (${titleAr})`,
            titleEn: `Presentation Approved: ${titleEn}`,
            bodyAr: "تمت مراجعة البريزنتيشن واعتماده من إدارة منصة آفاق — يمكنك الآن بدء الكورس في موعده.",
            bodyEn: "Your course presentation has been approved by Afaq Management."
          });
        }
        showToast("تم اعتماد البريزنتيشن بنجاح ✓");
        await openTrainerAttendanceDashboard(liveCourse, ctx);
      } catch (err) {
        showToast(err.message);
      }
    });

    body.querySelectorAll(".btn-preview-issued-cert").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const snapCert = await getDoc(doc(db, "certificates", btn.dataset.code));
        if (snapCert.exists()) {
          openCertificateA4Modal(snapCert.data(), ctx);
        } else {
          showToast("تعذّر تحميل بيانات الشهادة.");
        }
      });
    });

    document.getElementById("btnOpenCrsGroupFromDash")?.addEventListener("click", async () => {
      const chatId = await ensureCourseGroupAndJoin(liveCourse, state.user.uid, state.userData?.name || "المدرب", true);
      if (chatId) {
        document.getElementById("attendanceModal").classList.add("hidden");
        openChatThread(chatId, `🎓 جروب: ${titleAr}`);
        core().openTab("chat");
      }
    });

    document.getElementById("btnReqPostponeCrs")?.addEventListener("click", () => {
      openCourseChangeRequestModal(liveCourse, "postpone", ctx);
    });
    document.getElementById("btnReqCancelCrs")?.addEventListener("click", () => {
      openCourseChangeRequestModal(liveCourse, "cancel", ctx);
    });

    // تأكيد الحضور وإصدار الشهادة الإنجليزية (الأكاديمية/المركز بالشراكة فقط — بدون اسم مدرب فردي)
    body.querySelectorAll(".btn-mark-attend").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          const code = `AFAQ-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
          const issueDate = new Date().toISOString().slice(0, 10);

          const isPartnerCenter = liveCourse.providerType === "center" || liveCourse.providerType === "academy";
          const partnerName = isPartnerCenter ? (liveCourse.providerName || "") : "";
          const providerEn = partnerName ? `In Partnership with ${partnerName}` : "";

          const certObj = {
            code,
            studentUid: b.userId,
            studentEmail: (b.userEmail || "").toLowerCase(),
            studentNameAr: b.studentNameAr || b.userName || "",
            studentNameEn: b.studentNameEn || b.studentNameAr || b.userName || "",
            courseId: liveCourse.id,
            courseTitleAr: titleAr,
            courseTitleEn: titleEn,
            providerName: liveCourse.providerName || "Afaq Training",
            partnerName,
            providerLineEn: providerEn,
            trainerId: liveCourse.trainerId || "",
            providerType: liveCourse.providerType || "afaq",
            duration: getLocalizedText(liveCourse.duration, "en") || getLocalizedText(liveCourse.duration) || "",
            deliveryMode: liveCourse.deliveryMode || "online",
            location: liveCourse.city || "Egypt",
            isPrintedPaper: false,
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

          const rateRoute = liveCourse.trainerId
            ? {
                tab: "agencies",
                officeType: isPartnerCenter ? "center" : "trainer",
                officeId: liveCourse.trainerId
              }
            : { tab: "account", subTab: "portfolio" };

          sendNotification({
            userId: b.userId,
            type: "cert_issued",
            titleAr: "مبروك! تم تأكيد حضورك وصدرت شهادتك من آفاق 🏅",
            titleEn: "Attendance Confirmed — Certificate Issued 🏅",
            bodyAr: `تمت إضافة شهادة (${titleAr}) بكود (${code}) في حسابك وبورتفوليوك. يمكنك طباعتها A4 أو طلبها ورقياً مختومة، كما يمكنك الآن تقييم المدرب/المركز.`,
            bodyEn: `Your certificate (${code}) for ${titleEn} is ready in your account.`,
            route: { tab: "account", subTab: "portfolio" }
          });

          if (liveCourse.trainerId) {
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
          await openTrainerAttendanceDashboard(liveCourse, ctx);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      });
    });

    body.querySelectorAll(".btn-mark-absent").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "wallet_requests", btn.dataset.bid), {
            attendanceStatus: "absent"
          });
          showToast("تم تسجيل الغياب.");
          await openTrainerAttendanceDashboard(liveCourse, ctx);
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

// ===== 5. طلب تأجيل أو إلغاء الكورس =====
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
        • عند إلغاء الكورس من طرف المدرب أو المركز، <b>لا يُرد مبلغ الجدية (100 ج.م)</b>، ويتم رد مبالغ المتدربين بالكامل (100%) لمحافظهم وخصم المستحقات المعلّقة.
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

// ===== 6. تنفيذ موافقة الإدارة على إلغاء الكورس (مع خصم الرصيد المعلّق) أو تأجيله =====
export async function handleAdminApproveCourseCancel(req, ctx) {
  const { core, loadAllData } = ctx;
  const { showToast, sendNotification } = core();
  const commPct = getCommissionPct(ctx);
  try {
    await updateDoc(doc(db, "home_posts", req.courseId), {
      cancelled: true,
      cancelledByHost: true,
      cancelReason: req.reason || ""
    });

    const snap = await getDocs(
      query(collection(db, "wallet_requests"), where("courseId", "==", req.courseId))
    );
    let totalPendingDeduct = 0;
    let trainerIdForDeduct = req.userId || "";

    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      const amt = Number(b.amountEGP || 0);
      if (b.trainerId) trainerIdForDeduct = b.trainerId;

      if (b.paidFromWallet && b.status === "approved" && amt > 0) {
        const uSnap = await getDoc(doc(db, "users", b.userId));
        if (uSnap.exists()) {
          await updateDoc(doc(db, "users", b.userId), {
            balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt
          });
        }
        if (b.payoutStatus === "pending") {
          const split = calculateCourseSplit(amt, b.commissionPct ?? commPct);
          totalPendingDeduct += Number(b.trainerNetEGP ?? split.trainerNetEGP);
        }
        await updateDoc(doc(db, "wallet_requests", d.id), {
          status: "cancelled",
          payoutStatus: "refunded",
          cancelledByHost: true,
          refundedEGP: amt
        });
        sendNotification({
          userId: b.userId,
          type: "course_cancelled_admin",
          titleAr: `⛔ إلغاء كورس (${req.courseTitle}) — تم رد المبلغ لمحفظتك`,
          titleEn: `Course Cancelled — Refund Added to Wallet`,
          bodyAr: `تم إلغاء كورس (${req.courseTitle}) ونزل المبلغ كاملاً (${amt} ج.م) في محفظتك بالتطبيق فوراً.`,
          bodyEn: `Course (${req.courseTitle}) was cancelled. ${amt} EGP returned to your wallet.`,
          route: { tab: "account", subTab: "wallet" }
        });
      } else {
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", payoutStatus: "refunded", cancelledByHost: true });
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

    if (trainerIdForDeduct && totalPendingDeduct > 0) {
      await deductTrainerPendingBalance(trainerIdForDeduct, totalPendingDeduct);
    }

    await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
    sendNotification({
      userId: req.userId,
      type: "trainer_course_rejected",
      titleAr: "تمت الموافقة على إلغاء الكورس",
      titleEn: "Course Cancellation Approved",
      bodyAr: `تم إلغاء كورس (${req.courseTitle}) ورد مستحقات المتدربين لمحافظهم وخصم الرصيد المعلّق للكورس.`,
      bodyEn: `Cancellation of (${req.courseTitle}) was approved.`
    });

    showToast("تم اعتماد إلغاء الكورس ورد المبالغ كاملة للمتدربين وتسوية الرصيد المعلّق ✓");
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

// ===== 7. الشهادة الاحترافية A4 باللوجو الرسمي والختم الحبر الأزرق والتوقيع الحقيقي =====
export function buildProfessionalCertA4Html(cert, escapeHtml, paperPrintMode = false) {
  const code = escapeHtml(cert.code || "AFAQ-2026-0000");
  const studentEn = escapeHtml(cert.studentNameEn || cert.studentName || "TRAINEE NAME");
  const courseEn = escapeHtml(cert.courseTitleEn || cert.courseTitle || "Professional Training Program");
  const issueDate = escapeHtml(cert.issueDate || new Date().toISOString().slice(0, 10));
  const duration = escapeHtml(cert.duration || "");
  const modeLabel = cert.deliveryMode === "offline"
    ? `Offline — ${escapeHtml(cert.location || "Egypt")}`
    : "Online Live Training";

  const isPartnerCenter = cert.providerType === "center" || cert.providerType === "academy";
  const partnerName = isPartnerCenter ? escapeHtml(cert.partnerName || cert.providerName || "") : "";
  const partnerBadgeHtml = partnerName
    ? `<div class="cert-partner-pill">In Partnership with ${partnerName}</div>`
    : "";

  const verifyUrl = `${window.location.origin}${window.location.pathname}?cert=${encodeURIComponent(cert.code || "")}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(verifyUrl)}`;

  return `
    <div class="cert-a4-sheet ${paperPrintMode ? "paper-print-mode" : ""}">
      <div class="cert-watermark">
        <div class="cert-watermark-text">AFAQ • VERIFIED</div>
      </div>
      <div class="cert-inner-frame">
        <div class="cert-top-header">
          <div class="cert-brand-block">
            <img src="${AFAQ_CERT_ASSETS.logo}" alt="Afaq Logo" class="cert-logo-real" />
            <div>
              <div class="cert-brand-title">AFAQ TRAINING</div>
              <div class="cert-brand-sub">Verified Career &amp; Training Platform</div>
            </div>
          </div>
          <div class="cert-serial-box">
            <div>Certificate ID</div>
            <div class="cert-serial-code">${code}</div>
            <div>Issued: ${issueDate}</div>
          </div>
        </div>

        <div class="cert-center-body">
          <div class="cert-kicker">OFFICIAL ACCREDITED CREDENTIAL</div>
          <div class="cert-main-title">CERTIFICATE OF COMPLETION</div>
          <div class="cert-presented-to">This is proudly presented to</div>
          <div class="cert-student-name">${studentEn}</div>

          <div class="cert-body-text">
            for successfully attending and completing all training requirements of the professional program:
          </div>
          <div class="cert-course-name">${courseEn}</div>
          ${partnerBadgeHtml}
          <div class="cert-provider-line">
            Trained by Afaq Training Platform &bull; ${modeLabel}${duration ? ` &bull; Duration: ${duration}` : ""}
          </div>
        </div>

        <div class="cert-footer-grid">
          <div class="cert-sig-col">
            <img src="${AFAQ_CERT_ASSETS.signature}" alt="Adel Nabil Signature" class="cert-sig-real" />
            <div class="cert-sig-line"></div>
            <div class="cert-sig-name">Adel Nabil</div>
            <div class="cert-sig-label">Founder &amp; CEO — Afaq</div>
          </div>

          <div class="cert-stamp-col">
            <img src="${AFAQ_CERT_ASSETS.stamp}" alt="Afaq Official Stamp" class="cert-stamp-real" />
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
  injectCourseModals();
  const { core, isSuperAdmin } = ctx;
  const { escapeHtml, showToast } = core();
  const adminFlag = Boolean(isSuperAdmin && isSuperAdmin());
  const certHtml = buildProfessionalCertA4Html(cert, escapeHtml, false);
  const price = getHardcopyPrice(ctx);

  document.getElementById("certA4ModalBody").innerHTML = `
    <div class="cert-preview-scroll" id="certA4PreviewBox">${certHtml}</div>
    <div class="actions-row" style="margin-top:14px;flex-wrap:wrap;gap:8px">
      <button id="btnPrintCertA4Now" class="btn-primary full-width">🖨️ طباعة / حفظ الشهادة PDF (نسخة إلكترونية بالختم)</button>
      ${adminFlag ? `
        <button id="btnPrintPaperNoStamp" class="btn-gold full-width">🖨️ طباعة النسخة الورقية (بالإمضاء بدون ختم — للختم اليدوي)</button>
        <button id="btnToggleCertPaperFlag" class="btn-outline full-width">
          ${cert.isPrintedPaper ? "✅ مسجّلة في QR كـ (رقمية + ورقية مختومة) — اضغط للتبديل" : "📄 مسجّلة في QR كـ (رقمية فقط) — اعتمادها كورقية مختومة"}
        </button>
      ` : `
        <button id="btnRequestHardcopyCert" class="btn-gold full-width">📦 طلب الشهادة ورقياً بالختم الحقيقي والعلامة المائية (${price} ج.م)</button>
      `}
    </div>
  `;
  document.getElementById("certA4Modal").classList.remove("hidden");

  document.getElementById("btnPrintCertA4Now").addEventListener("click", () => {
    const pc = ensurePrintContainer();
    pc.innerHTML = buildProfessionalCertA4Html(cert, escapeHtml, false);
    setTimeout(() => window.print(), 200);
  });

  document.getElementById("btnPrintPaperNoStamp")?.addEventListener("click", () => {
    const pc = ensurePrintContainer();
    pc.innerHTML = buildProfessionalCertA4Html(cert, escapeHtml, true);
    setTimeout(() => window.print(), 200);
  });

  document.getElementById("btnToggleCertPaperFlag")?.addEventListener("click", async () => {
    try {
      const nextVal = !cert.isPrintedPaper;
      await updateDoc(doc(db, "certificates", cert.code), {
        isPrintedPaper: nextVal,
        paperStatusUpdatedAtMs: Date.now()
      });
      cert.isPrintedPaper = nextVal;
      showToast(nextVal ? "تم تحديث حالة الشهادة في QR إلى (رقمية + ورقية مختومة) ✓" : "تم تحديث الحالة إلى (رقمية فقط)");
      openCertificateA4Modal(cert, ctx);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("btnRequestHardcopyCert")?.addEventListener("click", () => {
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
      <strong>💰 التكلفة (شاملة الطباعة الفاخرة والختم الحقيقي والشحن):</strong> ${price} ${t("egp")}<br/>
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

      if (hasBalance && cert.code) {
        try {
          await updateDoc(doc(db, "certificates", cert.code), { isPrintedPaper: true });
        } catch (_) {}
      }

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

    if (req.certCode) {
      try {
        await updateDoc(doc(db, "certificates", req.certCode), { isPrintedPaper: true });
      } catch (_) {}
    }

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
