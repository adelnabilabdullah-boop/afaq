// ===== نظام الكورسات الموحّد (v29): قفل الـ 3 ساعات بتوقيت القاهرة، التحويل المباشر للمحفظة، التحويل الفوري لجروب الكورس، استرداد 85% للمتدرب، ومصادرة 100% جدية + تقييم 1★ لإلغاء المدرب =====
import { db } from "../config/firebase.js?v=31";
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
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const DEFAULT_HARDCOPY_PRICE = 300;
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

const AFAQ_CERT_ASSETS = {
  logo: "./logo.jpg",
  stamp: "./stamp.jpg",
  signature: "./signature.jpg"
};

export function parseCairoDateTimeMs(dateStr, timeStr = "20:00") {
  const d = String(dateStr || "").trim();
  if (!d) return 0;
  const cleanTime = /^\d{2}:\d{2}$/.test(String(timeStr || "").trim()) ? String(timeStr).trim() : "20:00";
  const ms = Date.parse(`${d}T${cleanTime}:00+02:00`);
  return Number.isNaN(ms) ? 0 : ms;
}

function getCourseStartMs(course) {
  if (!course) return 0;
  if (Number(course.startAtMs) > 0) return Number(course.startAtMs);
  if (Array.isArray(course.schedule) && course.schedule.length) {
    const first = course.schedule[0];
    if (Number(first?.startAtMs) > 0) return Number(first.startAtMs);
    const ms = parseCairoDateTimeMs(first?.date || course.startDate, first?.timeFrom || course.timeFrom || "20:00");
    if (ms) return ms;
  }
  return parseCairoDateTimeMs(course.startDate || course.courseStartDate, course.timeFrom || course.courseTimeFrom || course.startTime || "20:00");
}

function getCur(ctx) {
  return (
    ctx?.getCurrency?.() ||
    ctx?.s?.transferSettings?.currencySymbol ||
    window.AfaqStep3?.getCurrency?.() ||
    window.AfaqCore?.getCurrency?.() ||
    "ج.م"
  );
}

function getHardcopyPrice(ctx) {
  return Math.max(0, Number(ctx?.s?.transferSettings?.hardcopyCertPriceEGP ?? DEFAULT_HARDCOPY_PRICE));
}

function getCommissionPct(ctx) {
  if (typeof ctx?.getCourseCommissionPct === "function") return ctx.getCourseCommissionPct();
  return Math.max(0, Number(ctx?.s?.transferSettings?.courseCommissionPct ?? 15));
}

export function isCourseCutoffPassed(course, ctx) {
  if (!course) return false;
  if (course.cancelled || course.completedDemo) return true;
  if (typeof ctx?.isCourseRegistrationClosed === "function") return ctx.isCourseRegistrationClosed(course);
  const startMs = getCourseStartMs(course);
  if (!startMs) return false;
  return Date.now() >= startMs - THREE_HOURS_MS;
}

function calculateCourseSplit(priceEGP, commPct) {
  const gross = Math.max(0, Number(priceEGP || 0));
  const pct = Math.min(90, Math.max(0, Number(commPct ?? 15)));
  const afaqCommissionEGP = Math.round((gross * pct) / 100);
  const trainerNetEGP = Math.max(0, gross - afaqCommissionEGP);
  return { gross, pct, afaqCommissionEGP, trainerNetEGP };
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

function compressUploadImage(file, maxWidth = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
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
}

function redirectToWalletWithAmount(deficit, reason, ctx) {
  if (window.AfaqStep3?.openWalletWithPrefill) {
    window.AfaqStep3.openWalletWithPrefill(deficit, reason);
  } else if (typeof ctx?.openAccountWithTab === "function") {
    ctx.openAccountWithTab("wallet");
  } else {
    window.AfaqStep3?.openAccountWithTab?.("wallet");
  }
}

// ===== دوال الرصيد المعلّق =====
export async function creditTrainerPendingBalance(trainerId, netAmountEGP, courseTitleAr, commPct, coreFn) {
  const amt = Math.max(0, Number(netAmountEGP || 0));
  const cur = window.AfaqStep3?.getCurrency?.() || window.AfaqCore?.getCurrency?.() || "ج.م";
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
        titleAr: `⏳ نزل ${amt} ${cur} في رصيدك المعلّق`,
        titleEn: `⏳ ${amt} Added to Pending Balance`,
        bodyAr: `حجز متدرب جديد في كورس (${courseTitleAr}) — صافي مستحقاتك بعد عمولة آفاق (${commPct}%) هو ${amt} ${cur}.`,
        bodyEn: `New booking in (${courseTitleAr}): ${amt} added to pending balance.`,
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
  const cur = getCur(ctx);

  try {
    const courseSnap = await getDoc(doc(db, "home_posts", course.id));
    const liveCourse = courseSnap.exists() ? { ...course, ...courseSnap.data() } : course;

    if (liveCourse.fundsFrozen) {
      showToast("⛔ لا يمكن تحويل المستحقات حالياً لأن رصيد الكورس مجمّد بسبب بلاغ مفتوح.");
      return;
    }

    const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", course.id)));
    const eligible = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((b) => b.requestType === "course_booking" && b.status === "approved" && b.paidFromWallet && b.payoutStatus !== "released" && b.payoutStatus !== "refunded");

    if (!eligible.length) { showToast("لا توجد مستحقات معلّقة متبقية لتحويلها لهذا الكورس."); return; }

    const trainerId = liveCourse.trainerId || eligible.find((b) => b.trainerId)?.trainerId || "";
    if (!trainerId || trainerId === "ADMIN") { showToast("هذا الكورس تابع لإدارة آفاق مباشرة."); return; }

    let totalNetToRelease = 0;
    let totalCommission = 0;
    for (const b of eligible) {
      const split = calculateCourseSplit(b.amountEGP, b.commissionPct ?? commPct);
      totalNetToRelease += Math.max(0, b.trainerNetEGP !== undefined ? Number(b.trainerNetEGP) : split.trainerNetEGP);
      totalCommission += Math.max(0, b.afaqCommissionEGP !== undefined ? Number(b.afaqCommissionEGP) : split.afaqCommissionEGP);
    }

    const ok = await core().showConfirm({
      title: "💸 فك وتحويل الرصيد المعلّق للمدرب / المركز",
      bodyHtml: `سيتم تحويل صافي مستحقات كورس (<b>${core().escapeHtml(titleAr)}</b>):<br/>• المتدربون: <b>${eligible.length}</b><br/>• عمولة آفاق: <b>${totalCommission} ${cur}</b><br/>• صافي المستحقات: <b style="color:#15803D">${totalNetToRelease} ${cur}</b>`
    });
    if (!ok) return;

    const uRef = doc(db, "users", trainerId);
    const uSnap = await getDoc(uRef);
    if (!uSnap.exists()) { showToast("تعذّر العثور على حساب المدرب."); return; }

    await updateDoc(uRef, {
      balanceEGP: Number(uSnap.data()?.balanceEGP || 0) + totalNetToRelease,
      pendingBalanceEGP: Math.max(0, Number(uSnap.data()?.pendingBalanceEGP || 0) - totalNetToRelease)
    });

    for (const b of eligible) {
      await updateDoc(doc(db, "wallet_requests", b.id), { payoutStatus: "released", payoutReleasedAtMs: Date.now() });
    }
    await updateDoc(doc(db, "home_posts", course.id), {
      payoutCompleted: true, payoutReleasedTotalEGP: totalNetToRelease, payoutReleasedAtMs: Date.now()
    });

    sendNotification({
      userId: trainerId, type: "topup_approved",
      titleAr: `✅ تم تحويل مستحقات كورس (${titleAr}) للرصيد القابل للسحب`,
      titleEn: `✅ Course Earnings Unlocked`,
      bodyAr: `تم فك الرصيد المعلّق وإضافة ${totalNetToRelease} ${cur} إلى رصيدك القابل للسحب.`,
      bodyEn: `${totalNetToRelease} moved to your withdrawable balance.`,
      route: { tab: "account", subTab: "wallet" }
    });

    window.AfaqRBAC?.logAction("فك وتحويل رصيد كورس", titleAr, `${totalNetToRelease} ${cur}`);
    showToast(`تم تحويل ${totalNetToRelease} ${cur} إلى الرصيد القابل للسحب ✓`);
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

// ===== اعتماد وإصدار شهادة المتدرب (بواسطة الإدارة فقط) =====
export async function approveAndIssueCertificateFromBooking(booking, course, ctx) {
  const { core, loadAllData } = ctx;
  const { state, getLocalizedText, showToast, sendNotification } = core();

  let liveCourse = course;
  if (!liveCourse && booking.courseId) {
    try {
      const cSnap = await getDoc(doc(db, "home_posts", booking.courseId));
      if (cSnap.exists()) liveCourse = { id: cSnap.id, ...cSnap.data() };
    } catch (_) {}
  }

  const titleAr = liveCourse
    ? (getLocalizedText(liveCourse.title, "ar") || getLocalizedText(liveCourse.title) || booking.courseTitle || "كورس آفاق")
    : (booking.courseTitle || "كورس آفاق");
  const titleEn = liveCourse
    ? (getLocalizedText(liveCourse.title, "en") || booking.courseTitleEn || titleAr)
    : (booking.courseTitleEn || titleAr);

  const code = `AFAQ-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const issueDate = new Date().toISOString().slice(0, 10);

  const providerType = liveCourse?.providerType || booking.providerType || "afaq";
  const isPartnerCenter = providerType === "center" || providerType === "academy";
  const partnerName = isPartnerCenter ? (liveCourse?.providerName || booking.providerName || "") : "";
  const providerEn = partnerName ? `In Partnership with ${partnerName}` : "";

  const certObj = {
    code,
    studentUid: booking.userId,
    studentEmail: (booking.userEmail || "").toLowerCase(),
    studentNameAr: booking.studentNameAr || booking.userName || "",
    studentNameEn: booking.studentNameEn || booking.studentNameAr || booking.userName || "",
    courseId: booking.courseId || liveCourse?.id || "",
    courseTitleAr: titleAr,
    courseTitleEn: titleEn,
    providerName: liveCourse?.providerName || booking.providerName || "Afaq Training",
    partnerName,
    providerLineEn: providerEn,
    trainerId: liveCourse?.trainerId || booking.trainerId || "",
    providerType,
    duration: (liveCourse?.duration ? (getLocalizedText(liveCourse.duration, "en") || getLocalizedText(liveCourse.duration)) : booking.courseDuration) || "",
    deliveryMode: liveCourse?.deliveryMode || booking.deliveryMode || "online",
    location: liveCourse?.city || "Egypt",
    isPrintedPaper: false,
    issueDate,
    issuedByUid: state.user?.uid || "ADMIN",
    approvedByEmail: state.user?.email || "",
    createdAt: serverTimestamp(),
    createdAtMs: Date.now()
  };

  await setDoc(doc(db, "certificates", code), certObj);
  await updateDoc(doc(db, "wallet_requests", booking.id), {
    attendanceStatus: "attended",
    certApprovalStatus: "issued",
    certificateCode: code,
    certificateIssuedAtMs: Date.now(),
    certificateApprovedBy: state.user?.email || ""
  });

  if (booking.userId) {
    try {
      const uRef = doc(db, "users", booking.userId);
      const uSnap = await getDoc(uRef);
      if (uSnap.exists()) {
        const existingCerts = Array.isArray(uSnap.data().afaqCertificates) ? uSnap.data().afaqCertificates : [];
        if (!existingCerts.some((c) => c.code === code)) {
          existingCerts.unshift({
            code, studentNameEn: certObj.studentNameEn, courseTitleEn: titleEn,
            courseTitle: titleAr, partnerName, providerType, isPrintedPaper: false, issueDate
          });
          await updateDoc(uRef, { afaqCertificates: existingCerts });
        }
      }
    } catch (_) {}
  }

  const trainerId = liveCourse?.trainerId || booking.trainerId || "";
  const rateRoute = trainerId
    ? { tab: "agencies", officeType: isPartnerCenter ? "center" : "trainer", officeId: trainerId }
    : { tab: "account", subTab: "portfolio" };

  sendNotification({
    userId: booking.userId, type: "cert_issued",
    titleAr: "مبروك! اعتمدت إدارة آفاق شهادتك الرسمية 🏅",
    titleEn: "Official Afaq Certificate Approved & Issued 🏅",
    bodyAr: `تمت مراجعة حضورك وإصدار شهادة (${titleAr}) بكود (${code}) في بورتفوليوك للطباعة A4 أو طلبها ورقياً.`,
    bodyEn: `Your certificate (${code}) for ${titleEn} has been issued.`,
    route: { tab: "account", subTab: "portfolio" }
  });

  if (trainerId) {
    sendNotification({
      userId: booking.userId, type: "new_review",
      titleAr: "⭐ قيّم تجربتك في الكورس الآن", titleEn: "⭐ Rate Your Course Trainer / Center",
      bodyAr: `بعد إتمامك كورس (${titleAr})، اضغط هنا لتقييم المدرب أو مركز التدريب.`,
      bodyEn: `Tap here to rate ${titleEn}.`,
      route: rateRoute
    });
  }

  window.AfaqRBAC?.logAction("اعتماد وإصدار شهادة QR", code, `${certObj.studentNameEn} — ${titleAr}`);
  showToast(`تم اعتماد وإصدار الشهادة الرسمية (${code}) بنجاح 🏅`);
  if (typeof loadAllData === "function") await loadAllData();
  return certObj;
}

export async function fetchBrandAssets() {
  try {
    const snap = await getDoc(doc(db, "settings", "brand_assets"));
    if (snap.exists()) {
      const d = snap.data() || {};
      return { onlineLogoUrl: d.onlineLogoUrl || AFAQ_CERT_ASSETS.logo, offlineBannerUrl: d.offlineBannerUrl || "", updatedAtMs: d.updatedAtMs || 0 };
    }
  } catch (_) {}
  return { onlineLogoUrl: AFAQ_CERT_ASSETS.logo, offlineBannerUrl: "", updatedAtMs: 0 };
}

// ===== 1. حقن النوافذ =====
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
    btn.addEventListener("click", () => document.getElementById(btn.dataset.closeCrs)?.classList.add("hidden"));
  });
}

export async function openBrandAssetsDownloadModal(ctx) {
  injectCourseModals();
  const isAr = (ctx?.core?.()?.state?.lang || "ar") === "ar";
  const body = document.getElementById("brandKitModalBody");
  const title = document.getElementById("brandKitModalTitle");
  if (title) title.textContent = isAr ? "📥 تحميل لوجو الأونلاين وبنر قاعات الأوفلاين — منصة آفاق" : "📥 Download Afaq Logo & Banner";
  if (body) body.innerHTML = `<p class="muted-sm">جاري تحميل الملفات المعتمدة...</p>`;
  document.getElementById("brandKitModal")?.classList.remove("hidden");

  const assets = await fetchBrandAssets();
  const bannerHtml = assets.offlineBannerUrl
    ? `<img src="${assets.offlineBannerUrl}" alt="Afaq Offline Banner" class="brand-kit-preview-banner" />
       <a href="${assets.offlineBannerUrl}" download="afaq-offline-banner.jpg" class="btn-gold btn-sm" style="display:inline-block;text-decoration:none">📥 تحميل بنر قاعات الأوفلاين للطباعة والتعليق</a>`
    : `<div class="note-box" style="margin:0">⏳ سيتم إتاحة تصميم بنر قاعات الأوفلاين هنا فور رفعه من إدارة منصة آفاق.</div>`;

  if (body) {
    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:12px">
        <strong>📌 التزام إجباري للمدربين والأكاديميات:</strong><br/>
        • <b>أونلاين:</b> يُدمج لوجو منصة آفاق تلقائياً وإجبارياً على شرائح البريزنتيشن داخل القاعة.<br/>
        • <b>أوفلاين:</b> حمّل البنر الرسمي أدناه واطبعه وعلّقه داخل القاعة وارفع صور وفيديوهات المحاضرة في داشبورد الحضور.
      </div>
      <div class="brand-kit-section">
        <h4>1. لوجو منصة آفاق الرسمي (لشرائح الأونلاين)</h4>
        <img src="${assets.onlineLogoUrl}" alt="Afaq Logo" class="brand-kit-preview-logo" />
        <a href="${assets.onlineLogoUrl}" download="afaq-logo.jpg" class="btn-primary btn-sm" style="display:inline-block;text-decoration:none">📥 تحميل اللوجو الرسمي</a>
      </div>
      <div class="brand-kit-section">
        <h4>2. بنر منصة آفاق الرسمي (لقاعات الأوفلاين — للطباعة والتعليق)</h4>
        ${bannerHtml}
      </div>
    `;
  }
}

export async function openAdminBrandAssetsUploadModal(ctx) {
  injectCourseModals();
  const { core } = ctx;
  const { showToast } = core();
  const body = document.getElementById("brandKitModalBody");
  const title = document.getElementById("brandKitModalTitle");
  if (title) title.textContent = "⚙️ إدارة وتحميل لوجو الأونلاين وبنر قاعات الأوفلاين";
  document.getElementById("brandKitModal")?.classList.remove("hidden");

  const current = await fetchBrandAssets();
  body.innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:12px">
      ارفع هنا <b>لوجو البريزنتيشن</b> و<b>بنر قاعات الأوفلاين</b> (للطباعة والتعليق)، وسيظهر فوراً للتحميل عندك في الإدارة وعند جميع المدربين ومراكز التدريب.
    </div>
    ${current.offlineBannerUrl ? `
      <div class="brand-kit-section" style="margin-bottom:12px">
        <h4>📌 بنر الأوفلاين المرفوع حالياً:</h4>
        <img src="${current.offlineBannerUrl}" alt="Offline Banner" class="brand-kit-preview-banner" />
        <a href="${current.offlineBannerUrl}" download="afaq-offline-banner.jpg" class="btn-gold btn-sm" style="display:inline-block;text-decoration:none">📥 تحميل البنر الحالي للطباعة</a>
      </div>
    ` : ""}
    <form id="adminBrandAssetsForm">
      <div class="form-group"><label class="form-label">1. لوجو البريزنتيشن الإجباري (للأونلاين):</label><input type="file" id="inpAdminOnlineLogo" class="input" accept="image/*" /></div>
      <div class="form-group"><label class="form-label">2. بنر قاعات الأوفلاين (بالـ QR ولينك Google Play):</label><input type="file" id="inpAdminOfflineBanner" class="input" accept="image/*" /></div>
      <button type="submit" id="btnSaveBrandAssets" class="btn-primary full-width">💾 حفظ وتحديث اللوجو والبنر للجميع</button>
    </form>
  `;

  document.getElementById("adminBrandAssetsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSaveBrandAssets");
    btn.disabled = true;
    try {
      const logoFile = document.getElementById("inpAdminOnlineLogo").files?.[0];
      const bannerFile = document.getElementById("inpAdminOfflineBanner").files?.[0];
      if (!logoFile && !bannerFile) { showToast("اختر صورة واحدة على الأقل للرفع."); btn.disabled = false; return; }
      const payload = { updatedAtMs: Date.now() };
      if (logoFile) payload.onlineLogoUrl = await compressUploadImage(logoFile, 600, 0.88);
      if (bannerFile) payload.offlineBannerUrl = await compressUploadImage(bannerFile, 1150, 0.82);
      await setDoc(doc(db, "settings", "brand_assets"), payload, { merge: true });
      window.AfaqRBAC?.logAction("تحديث اللوجو وبنر قاعات الأوفلاين", "settings/brand_assets");
      document.getElementById("brandKitModal")?.classList.add("hidden");
      showToast("تم حفظ وتحديث اللوجو وبنر الأوفلاين وظهرا فوراً للجميع ✓");
    } catch (err) { showToast(`خطأ في الحفظ: ${err.message}`); btn.disabled = false; }
  });
}

// ===== 2. الشات الجماعي للكورس (مفتوح افتراضياً مع تحكم كامل للمدرب في الفتح والقفل) =====
export async function ensureCourseGroupAndJoin(course, userId, userName, isHost = false) {
  if (!course?.id || !userId) return null;
  const chatId = `course_${course.id}`;
  const ref = doc(db, "chats", chatId);
  const titleAr = typeof course.title === "string" ? course.title : (course.title?.ar || course.title?.en || course.courseTitle || "كورس آفاق");
  const hostUid = course.trainerId || (isHost ? userId : "ADMIN");

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const participants = Array.from(new Set([userId, hostUid, "ADMIN"].filter(Boolean)));
      const participantNames = { [userId]: userName || "مستخدم آفاق", [hostUid]: course.providerName || "المدرب / المركز", ADMIN: "إدارة آفاق | Afaq" };
      await setDoc(ref, {
        isCourseGroup: true, courseId: course.id, courseTitle: titleAr,
        courseStartDate: course.startDate || course.courseStartDate || "2027-01-15",
        hostUid, chatManualMode: "open", participants, participantNames,
        lastMessage: `🎓 مرحباً بكم في جروب كورس (${titleAr}) — تُفتح القاعة اللايف تلقائياً قبل المحاضرة بـ 3 ساعات.`,
        updatedAt: serverTimestamp(), updatedAtMs: Date.now()
      });
      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: "ADMIN",
        senderName: "إدارة منصة آفاق",
        text: `🎓 أهلاً بكم في الشات الجماعي لكورس (${titleAr}).\n• موعد البداية: ${course.startDate || "-"} ${course.timeFrom ? `(${course.timeFrom} بتوقيت القاهرة)` : ""}\n• تُفتح القاعة اللايف تلقائياً قبل كل محاضرة بـ 3 ساعات.\n• يمكن للمدرب التحكم في فتح وقفل الكتابة في الجروب.`,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
    } else {
      const cur = snap.data() || {};
      const names = { ...(cur.participantNames || {}), [userId]: userName || cur.participantNames?.[userId] || "متدرب" };
      await updateDoc(ref, { participants: arrayUnion(userId), participantNames: names, updatedAtMs: Date.now() });
    }
    return chatId;
  } catch (err) {
    console.error("Course group join error:", err);
    return null;
  }
}

export function getCourseGroupWriteState(chat, currentUid, isAdmin) {
  if (!chat?.isCourseGroup) return { canSend: true, canControl: false, statusText: "", isOpenForStudents: true, mode: "open" };
  const isHost = Boolean(currentUid && chat.hostUid === currentUid);
  const canControl = Boolean(isAdmin || isHost);
  const mode = chat.chatManualMode === "locked" ? "locked" : "open";
  const isOpenForStudents = mode !== "locked";
  const statusText = isOpenForStudents
    ? "🔓 جروب الكورس مفتوح حالياً لجميع المتدربين والمدرب."
    : "🔒 جروب الكورس مقفول حالياً من المدرب — للمدرب وإدارة آفاق فقط.";
  return { canSend: canControl || isOpenForStudents, canControl, isOpenForStudents, mode, statusText };
}

export async function toggleCourseGroupLock(chat, newMode, ctx) {
  const cleanMode = newMode === "locked" ? "locked" : "open";
  try {
    await updateDoc(doc(db, "chats", chat.id), { chatManualMode: cleanMode, updatedAtMs: Date.now() });
    ctx.core().showToast(cleanMode === "open" ? "تم فتح الجروب للطلاب 🔓" : "تم قفل الجروب (للمدرب والإدارة فقط) 🔒");
  } catch (err) { ctx.core().showToast(err.message); }
}

// ===== 3. نافذة حجز الكورس (تحويل فوري للمحفظة عند نقص الرصيد + تحويل مباشر لجروب الكورس بعد الدفع + منع الخصم المزدوج) =====
export function openCourseBookingModalV2(course, ctx) {
  const { core, formatCourseProviderLine, formatCourseModeLine, loadAllData } = ctx;
  const { state, t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const cur = getCur(ctx);

  if (isCourseCutoffPassed(course, ctx)) {
    showToast("✅ تم — أُغلق باب الاشتراك في هذا الكورس (آخر موعد قبل البدء بـ 3 ساعات).");
    return;
  }

  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const titleEn = getLocalizedText(course.title, "en") || titleAr;
  const price = Number(course.priceEGP || 0);
  const bal = Number(state.userData?.balanceEGP || 0);
  const hasBalance = bal >= price;
  const deficit = Math.max(0, price - bal);
  const commPct = getCommissionPct(ctx);
  const split = calculateCourseSplit(price, commPct);
  const provLine = formatCourseProviderLine(course);
  const modeLine = formatCourseModeLine(course);
  const sched = Array.isArray(course.schedule) ? course.schedule : [];
  const pf = state.userData?.portfolio || {};
  const defaultAr = pf.fullName?.ar || state.userData?.name || "";
  const defaultEn = pf.fullName?.en || "";

  document.getElementById("courseBookingTitle").textContent = t("bookCourseModalTitle");
  document.getElementById("courseBookingBody").innerHTML = `
    <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:12px;padding:13px;margin-bottom:12px">
      <div style="font-size:15.5px;font-weight:800;color:var(--navy);margin-bottom:5px">${escapeHtml(getLocalizedText(course.title))}</div>
      <div class="muted-xs">📅 ${t("courseStarts")} <b>${escapeHtml(course.startDate || "")}</b> ${course.timeFrom ? `⏰ ${escapeHtml(course.timeFrom)} - ${escapeHtml(course.timeTo || "")} (بتوقيت القاهرة)` : ""}${course.duration ? ` • ⏱ ${escapeHtml(getLocalizedText(course.duration))}` : ""}</div>
      ${course.days?.length ? `<div class="muted-xs" style="margin-top:3px">🗓️ الأيام: <b>${escapeHtml(Array.isArray(course.days) ? course.days.join("، ") : course.days)}</b></div>` : ""}
      <div class="muted-xs" style="margin-top:4px;font-weight:800;color:var(--navy)">👨‍🏫 ${escapeHtml(provLine)}</div>
      <div class="muted-xs" style="margin-top:3px;font-weight:700;color:#1D4ED8">${escapeHtml(modeLine)}</div>
      <div class="muted-xs" style="margin-top:5px">💰 ${t("afaqPriceLabel")} <b>${price} ${cur}</b> • ${t("walletBalance")}: <b style="color:${hasBalance ? "#15803D" : "#DC2626"}">${bal} ${cur}</b></div>
      ${sched.length ? `
        <details style="margin-top:8px;font-size:12px;background:#fff;padding:7px 9px;border-radius:8px;border:1px solid #E2E8F0">
          <summary style="cursor:pointer;font-weight:800;color:#1E3A8A">📅 عرض جدول المحاضرات (${sched.length} محاضرة)</summary>
          <div style="margin-top:5px">
            ${sched.map((l, i) => `<div style="padding:3px 0;border-bottom:1px dashed #E2E8F0">${i + 1}. ${escapeHtml(l.title || "")} — ${escapeHtml(l.date || "")} (${escapeHtml(l.timeFrom || "")} - ${escapeHtml(l.timeTo || "")})</div>`).join("")}
          </div>
        </details>
      ` : ""}
    </div>

    ${!hasBalance ? `
      <div class="expiry-banner warn" style="margin-bottom:12px">
        ⚠️ <b>رصيد محفظتك غير كافٍ حالياً</b> (المطلوب ${price} ${cur}، رصيدك ${bal} ${cur} — المتبقي للشحن <b>${deficit} ${cur}</b>).<br/>
        اضغط بالأسفل للتحويل فوراً لشحن المحفظة والمبلغ الناقص مكتوب جاهز، ثم ارجع لتأكيد الاشتراك فوراً.
      </div>
      <button type="button" id="btnBookGoWalletNow" class="btn-gold full-width">💳 شحن المحفظة الآن (${deficit} ${cur}) ←</button>
    ` : `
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
          • فور الدفع يتم <b>تحويلك تلقائياً لجروب الكورس المباشر</b>، وتُفتح القاعة اللايف قبل المحاضرة بـ <b>3 ساعات</b>.<br/>
          • <b>سياسة الاسترداد:</b> إذا ألغيت حجزك قبل بدء الكورس بـ <b>24 ساعة أو أكثر</b> يُخصم <b>15%</b> ويُرد <b>85%</b> لمحفظتك (وفي آخر 24 ساعة يُغلق الإلغاء؛ وإذا ألغى المدرب/الإدارة يُرد <b>100%</b>).<br/>
          • تصدر شهادة آفاق الرسمية بالإنجليزية بعد الحضور وموافقة الإدارة.
        </div>
        <button type="submit" id="btnBookConfirmPay" class="btn-primary full-width">تأكيد الدفع (${price} ${cur}) والدخول لجروب الكورس ✓</button>
      </form>
    `}
  `;
  document.getElementById("courseBookingModal").classList.remove("hidden");

  document.getElementById("btnBookGoWalletNow")?.addEventListener("click", () => {
    document.getElementById("courseBookingModal").classList.add("hidden");
    redirectToWalletWithAmount(deficit, `حجز كورس: ${titleAr}`, ctx);
  });

  let isSubmittingBooking = false;
  document.getElementById("courseBookQuadForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmittingBooking) return;
    if (isCourseCutoffPassed(course, ctx)) {
      document.getElementById("courseBookingModal").classList.add("hidden");
      return showToast("✅ تم — أُغلق باب الاشتراك في هذا الكورس (قبل البدء بـ 3 ساعات).");
    }
    const quadAr = document.getElementById("inpBookQuadAr").value.trim();
    const quadEn = document.getElementById("inpBookQuadEn").value.trim();
    if (quadAr.split(/\s+/).filter(Boolean).length < 3 || quadEn.split(/\s+/).filter(Boolean).length < 3) {
      return showToast("يرجى كتابة الاسم الكامل (ثلاثي أو رباعي) بالعربي وبالإنجليزي للشهادة.");
    }

    const btn = document.getElementById("btnBookConfirmPay");
    isSubmittingBooking = true;
    if (btn) btn.disabled = true;

    try {
      // حماية ضد الحجز والخصم المزدوج باستخدام مُعرّف فريد لكل (كورس + متدرب)
      const bookingId = `booking_${course.id}_${state.user.uid}`;
      const existingSnap = await getDoc(doc(db, "wallet_requests", bookingId));
      if (existingSnap.exists() && existingSnap.data()?.status === "approved" && existingSnap.data()?.paidFromWallet) {
        document.getElementById("courseBookingModal").classList.add("hidden");
        showToast("أنت مشترك ومؤكد في هذا الكورس بالفعل ✓");
        const chatId = await ensureCourseGroupAndJoin(course, state.user.uid, quadAr, false);
        if (chatId && window.AfaqStep3?.openChatById) window.AfaqStep3.openChatById(chatId, `🎓 جروب: ${titleAr}`);
        return;
      }

      // قراءة الرصيد الحي من السيرفر قبل الخصم
      const uRef = doc(db, "users", state.user.uid);
      const uSnap = await getDoc(uRef);
      const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : bal);
      if (liveBal < price) {
        const curDeficit = Math.max(1, price - liveBal);
        document.getElementById("courseBookingModal").classList.add("hidden");
        showToast(`رصيدك الحالي (${liveBal} ${cur}) غير كافٍ — جاري تحويلك لشحن المحفظة 💳`);
        redirectToWalletWithAmount(curDeficit, `حجز كورس: ${titleAr}`, ctx);
        return;
      }

      const newBal = liveBal - price;
      // v31: الخصم والحجز في عملية واحدة (Batch) — مطلوب لقواعد الحماية
      const bookBatch = writeBatch(db);
      bookBatch.update(uRef, { balanceEGP: newBal });
      bookBatch.set(doc(db, "wallet_requests", bookingId), {
        requestType: "course_booking",
        userId: state.user.uid, userEmail: state.user.email, userName: quadAr,
        studentNameAr: quadAr, studentNameEn: quadEn, phone: state.userData?.portfolio?.phone || "",
        courseId: course.id, trainerId: course.trainerId || "",
        providerType: course.providerType || "afaq", providerName: course.providerName || "Afaq Training",
        providerDisplay: provLine, courseTitle: titleAr, courseTitleEn: titleEn,
        courseDuration: getLocalizedText(course.duration, "en") || getLocalizedText(course.duration) || "",
        deliveryMode: course.deliveryMode || "online",
        courseStartDate: course.startDate || "2027-01-15",
        courseTimeFrom: course.timeFrom || "20:00",
        courseStartAtMs: getCourseStartMs(course),
        amountEGP: price, commissionPct: split.pct, afaqCommissionEGP: split.afaqCommissionEGP,
        trainerNetEGP: split.trainerNetEGP, payoutStatus: "pending",
        paidFromWallet: true, attendanceStatus: "pending", certApprovalStatus: "none",
        certificateCode: "", status: "approved",
        createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      await bookBatch.commit();
      state.userData.balanceEGP = newBal;

      const chatId = await ensureCourseGroupAndJoin(course, state.user.uid, quadAr, false);
      if (course.trainerId) await creditTrainerPendingBalance(course.trainerId, split.trainerNetEGP, titleAr, split.pct, core);

      sendNotification({
        userId: state.user.uid, type: "course_booked",
        titleAr: "تم تأكيد اشتراكك وتحويلك لجروب الكورس ✓",
        titleEn: "Course Confirmed & Added to Group ✓",
        bodyAr: `تم تأكيد حجزك في (${titleAr}) وانضمامك للشات الجماعي وقاعة المحاضرات.`,
        bodyEn: `Confirmed for ${titleEn}.`,
        route: chatId ? { tab: "chat", chatId, peerName: `🎓 جروب: ${titleAr}` } : { tab: "requests" }
      });

      sendNotification({
        userId: "ADMIN", type: "course_booked",
        titleAr: "حجز كورس مدفوع جديد", titleEn: "New Paid Course Booking",
        bodyAr: `${quadAr} اشترك في كورس (${titleAr}) بمبلغ ${price} ${cur}.`,
        bodyEn: `${quadEn} booked (${titleEn})`,
        route: { tab: "account", subTab: "admin", adminTab: "wallet" }
      });

      document.getElementById("courseBookingModal").classList.add("hidden");
      showToast("تم الدفع وتأكيد اشتراكك — جاري تحويلك لجروب الكورس المباشر 🎓✓");
      core().refreshAccountUI();
      await loadAllData();

      // تحويل فوري لجروب الكورس المباشر
      if (chatId) {
        if (typeof ctx.openChatThread === "function") {
          ctx.openChatThread(chatId, `🎓 جروب: ${titleAr}`);
          core().openTab("chat");
        } else if (window.AfaqStep3?.openChatById) {
          window.AfaqStep3.openChatById(chatId, `🎓 جروب: ${titleAr}`);
        }
      }
    } catch (err) {
      showToast(err.message);
      isSubmittingBooking = false;
      if (btn) btn.disabled = false;
    }
  });
}

// إلغاء حجز المتدرب بقاعدة 24 ساعة (خصم 15% ورد 85% للمحفظة)
export async function handleTraineeCancelBooking(booking, ctx) {
  const { core, getEffectiveCourses, loadAllData } = ctx;
  const { state, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  if (!booking?.id || booking.status === "cancelled") return;

  const crs = getEffectiveCourses?.().find((c) => c.id === booking.courseId);
  const startMs = getCourseStartMs(crs || booking);
  if (startMs && (startMs - Date.now() < TWENTY_FOUR_HOURS_MS)) {
    showToast("⛔ لا يمكن إلغاء الحجز خلال آخر 24 ساعة قبل بدء الكورس.");
    return;
  }

  const amt = Number(booking.amountEGP || 0);
  const isPaid = Boolean(booking.paidFromWallet && booking.status === "approved" && amt > 0);
  const fee = isPaid ? Math.round(amt * 0.15) : 0;
  const refund = isPaid ? Math.max(0, amt - fee) : 0;

  const ok = await core().showConfirm({
    title: "إلغاء حجز الكورس",
    bodyHtml: isPaid
      ? `سيتم إلغاء حجزك في (<b>${core().escapeHtml(booking.courseTitle)}</b>):<br/>• خصم رسوم إدارية (15%): <b>${fee} ${cur}</b><br/>• المبلغ المسترد لمحفظتك (85%): <b style="color:#15803D">${refund} ${cur}</b>`
      : `هل تريد إلغاء حجزك في (<b>${core().escapeHtml(booking.courseTitle)}</b>) بدون خصم؟`
  });
  if (!ok) return;

  try {
    if (isPaid && refund > 0) {
      const uRef = doc(db, "users", state.user.uid);
      const uSnap = await getDoc(uRef);
      const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : (state.userData?.balanceEGP || 0));
      const newBal = liveBal + refund;
      // v31: الاسترداد وإلغاء الحجز في عملية واحدة (Batch) — مطلوب لقواعد الحماية
      const refundBatch = writeBatch(db);
      refundBatch.update(uRef, { balanceEGP: newBal, lastRefundBookingId: booking.id });
      refundBatch.update(doc(db, "wallet_requests", booking.id), {
      status: "cancelled",
      payoutStatus: "refunded",
      cancelledByUser: true,
      cancelFeeEGP: fee,
      refundedEGP: refund,
      cancelledAtMs: Date.now()
    });
      await refundBatch.commit();
      state.userData.balanceEGP = newBal;
      booking.__cancelCommitted = true;

      if (booking.trainerId && booking.payoutStatus === "pending") {
        const commPct = getCommissionPct(ctx);
        const sp = calculateCourseSplit(amt, booking.commissionPct ?? commPct);
        await deductTrainerPendingBalance(booking.trainerId, Number(booking.trainerNetEGP ?? sp.trainerNetEGP));
      }
    }

    if (!booking.__cancelCommitted) await updateDoc(doc(db, "wallet_requests", booking.id), {
      status: "cancelled",
      payoutStatus: "refunded",
      cancelledByUser: true,
      cancelFeeEGP: fee,
      refundedEGP: refund,
      cancelledAtMs: Date.now()
    });

    sendNotification({
      userId: state.user.uid,
      type: "topup_approved",
      titleAr: isPaid ? `تم إلغاء الحجز ورد ${refund} ${cur} (85%) لمحفظتك ✓` : "تم إلغاء الحجز ✓",
      titleEn: isPaid ? `Booking Cancelled — ${refund} (85%) Refunded` : "Booking Cancelled",
      bodyAr: isPaid ? `تم خصم 15% (${fee} ${cur}) ورد 85% (${refund} ${cur}) لمحفظتك داخل التطبيق.` : booking.courseTitle,
      bodyEn: booking.courseTitle,
      route: { tab: "account", subTab: "wallet" }
    });

    sendNotification({
      userId: "ADMIN",
      type: "booking_cancelled_user",
      titleAr: `إلغاء حجز متدرب (${booking.courseTitle})`,
      titleEn: "Trainee Cancelled Booking",
      bodyAr: `${booking.userName || state.user.email} ألغى حجزه قبل البدء بأكثر من 24 ساعة (استرد ${refund} ${cur} وخصم 15%: ${fee} ${cur}).`,
      bodyEn: `${booking.userName} cancelled booking.`,
      route: { tab: "account", subTab: "admin", adminTab: "wallet" }
    });

    showToast(isPaid ? `تم إلغاء الحجز ورد ${refund} ${cur} (85%) لمحفظتك ✓` : "تم إلغاء الحجز بنجاح ✓");
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

export async function confirmPendingCourseBooking(booking, ctx) {
  const { core, getEffectiveCourses, loadAllData } = ctx;
  const { state, showToast, sendNotification } = core();
  const cur = getCur(ctx);

  const crs = getEffectiveCourses().find((c) => c.id === booking.courseId) || {
    id: booking.courseId,
    title: { ar: booking.courseTitle, en: booking.courseTitleEn || booking.courseTitle },
    startDate: booking.courseStartDate,
    timeFrom: booking.courseTimeFrom || "20:00",
    trainerId: booking.trainerId,
    providerName: booking.providerName
  };

  if (isCourseCutoffPassed(crs, ctx)) {
    return showToast("✅ تم — أُغلق باب تأكيد الاشتراك لهذا الكورس (آخر موعد قبل البدء بـ 3 ساعات).");
  }

  const price = Number(booking.amountEGP || 0);
  const bal = Number(state.userData?.balanceEGP || 0);
  const commPct = getCommissionPct(ctx);
  const split = calculateCourseSplit(price, booking.commissionPct ?? commPct);

  if (bal < price) {
    const deficit = Math.max(1, price - bal);
    showToast(`رصيد محفظتك (${bal} ${cur}) غير كافٍ — جاري تحويلك لشحن ${deficit} ${cur} 💳`);
    redirectToWalletWithAmount(deficit, `تأكيد حجز كورس: ${booking.courseTitle}`, ctx);
    return;
  }

  const ok = await core().showConfirm({
    title: "تأكيد ودفع حجز الكورس",
    bodyHtml: `سيتم خصم <b>${price} ${cur}</b> من محفظتك لتأكيد حجزك في (<b>${core().escapeHtml(booking.courseTitle)}</b>) والانضمام فوراً للجروب.`
  });
  if (!ok) return;

  try {
    const uRef = doc(db, "users", state.user.uid);
    const uSnap = await getDoc(uRef);
    const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : bal);
    if (liveBal < price) {
      redirectToWalletWithAmount(Math.max(1, price - liveBal), `تأكيد حجز كورس: ${booking.courseTitle}`, ctx);
      return;
    }

    const newBal = liveBal - price;
    const confirmBatch = writeBatch(db); // v31
    confirmBatch.update(uRef, { balanceEGP: newBal });
    confirmBatch.update(doc(db, "wallet_requests", booking.id), {
      paidFromWallet: true, commissionPct: split.pct, afaqCommissionEGP: split.afaqCommissionEGP,
      trainerNetEGP: split.trainerNetEGP, payoutStatus: "pending", status: "approved", confirmedAtMs: Date.now()
    });
    await confirmBatch.commit();
    state.userData.balanceEGP = newBal;

    const chatId = await ensureCourseGroupAndJoin(crs, state.user.uid, booking.studentNameAr || booking.userName, false);
    if (crs.trainerId) await creditTrainerPendingBalance(crs.trainerId, split.trainerNetEGP, booking.courseTitle, split.pct, core);

    sendNotification({
      userId: state.user.uid, type: "course_booked",
      titleAr: "تم تأكيد حجز الكورس وانضمامك للجروب ✓", titleEn: "Course Confirmed ✓",
      bodyAr: `تم الدفع وتأكيد مقعدك في (${booking.courseTitle}).`, bodyEn: `Confirmed for ${booking.courseTitle}.`,
      route: chatId ? { tab: "chat", chatId, peerName: `🎓 جروب: ${booking.courseTitle}` } : { tab: "chat" }
    });

    showToast("تم تأكيد الحجز وتحويلك لجروب الكورس المباشر ✓");
    core().refreshAccountUI();
    await loadAllData();
    if (chatId && window.AfaqStep3?.openChatById) {
      window.AfaqStep3.openChatById(chatId, `🎓 جروب: ${booking.courseTitle}`);
    }
  } catch (err) { showToast(err.message); }
}

// ===== 4. داشبورد الحضور + جدول المحاضرات + إطلاق البث (v29) + صور القاعة والمراقب + طلب الشهادة =====
export async function openTrainerAttendanceDashboard(course, ctx) {
  injectCourseModals();
  const { core, isSuperAdmin, openChatThread, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const isOwner = state.user && course.trainerId === state.user.uid;
  const adminFlag = Boolean((isSuperAdmin && isSuperAdmin()) || window.AfaqRBAC?.can("courses") || window.AfaqRBAC?.can("certs"));
  const commPct = getCommissionPct(ctx);

  document.getElementById("attendanceModalTitle").textContent = `🎓 إدارة الكورس والحضور: ${titleAr}`;
  const body = document.getElementById("attendanceModalBody");
  body.innerHTML = `<p class="muted-sm">جاري تحميل بيانات الكورس وكشف الحضور...</p>`;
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

    let grossTotal = 0, commissionTotal = 0, pendingNetTotal = 0, releasedNetTotal = 0;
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

    const startMs = getCourseStartMs(liveCourse);
    const msLeft = startMs ? startMs - Date.now() : 0;
    const hoursLeft = startMs ? Math.ceil(msLeft / (60 * 60 * 1000)) : 999;
    const hasDeck = Boolean(liveCourse.presentationUrl || liveCourse.presentationName);
    const isOverdue48h = Boolean(startMs && msLeft > 0 && msLeft <= FORTY_EIGHT_HOURS_MS && !hasDeck);
    const isOfflineOrHybrid = liveCourse.deliveryMode === "offline" || liveCourse.deliveryMode === "hybrid";
    const isOnlineOrHybrid = liveCourse.deliveryMode !== "offline";
    const sched = Array.isArray(liveCourse.schedule) ? liveCourse.schedule : [];

    const deckStatusHtml = hasDeck
      ? `<div class="deck-status-pill ok">✓ تم تسليم البريزنتيشن: ${escapeHtml(liveCourse.presentationName || "مرفوع")} ${liveCourse.presentationApproved ? "(معتمد ✓)" : "(قيد مراجعة الإدارة)"}</div>`
      : isOverdue48h
        ? `<div class="deck-status-pill danger">🚨 تحذير: متبقي ${hoursLeft} ساعة فقط ولم يُرفع البريزنتيشن!</div>`
        : `<div class="deck-status-pill warn">⏳ يُدمج لوجو آفاق تلقائياً على شرائح PDF والصور واللينك داخل القاعة الأونلاين.</div>`;

    const isFrozen = Boolean(liveCourse.fundsFrozen);

    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:10px">
        <strong>📅 البداية:</strong> ${escapeHtml(liveCourse.startDate || "-")}${liveCourse.endDate ? ` ← ${escapeHtml(liveCourse.endDate)}` : ""}
        ${liveCourse.days?.length ? ` • 🗓️ ${escapeHtml(Array.isArray(liveCourse.days) ? liveCourse.days.join("، ") : liveCourse.days)} (${escapeHtml(liveCourse.timeFrom || "")} - ${escapeHtml(liveCourse.timeTo || "")} القاهرة)` : ""}
        <br/><strong>👥 المتدربون المؤكدون:</strong> ${bookings.length}
        ${liveCourse.location ? ` • 📍 <b>${escapeHtml(liveCourse.location)}</b>` : ""}
      </div>

      <div class="deck-compliance-box" style="border-inline-start-color:${isFrozen ? "#dc2626" : "#15803D"}">
        <div class="deck-compliance-head">
          <strong>💰 مستحقات الكورس والرصيد المعلّق (عمولة آفاق ${commPct}%)</strong>
          ${isFrozen ? `<span class="status-badge status-rejected">🔒 مجمّد لبلاغ</span>` : (pendingNetTotal > 0 ? `<span class="status-badge status-pending">⏳ معلّق</span>` : `<span class="status-badge status-approved">✓ مُسوّى</span>`)}
        </div>
        <div class="muted-xs" style="line-height:1.85">
          • الإجمالي: <b>${grossTotal} ${cur}</b> &bull; عمولة آفاق: <b>${commissionTotal} ${cur}</b><br/>
          • صافي معلّق: <b style="color:#b45309">${pendingNetTotal} ${cur}</b> &bull; مُحوّل للقابل للسحب: <b style="color:#15803D">${releasedNetTotal} ${cur}</b>
        </div>
        ${adminFlag && liveCourse.trainerId ? `
          <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
            ${!isFrozen && pendingNetTotal > 0 ? `<button type="button" id="btnReleasePendingDash" class="btn-success btn-sm">💸 تحويل المعلّق (${pendingNetTotal} ${cur})</button>` : ""}
            <button type="button" id="btnToggleFreezeDash" class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm">${isFrozen ? "🔓 فك التجميد" : "🔒 تجميد الرصيد"}</button>
          </div>
        ` : ""}
      </div>

      ${isOnlineOrHybrid ? `
        <div class="deck-compliance-box" style="border-inline-start-color:#5B21B6">
          <div class="deck-compliance-head">
            <strong>🎥 قاعة المحاضرات اللايف (بلوجو آفاق — تفتح تلقائياً قبل 3 ساعات)</strong>
            <button type="button" id="btnDashTestBroadcast" class="btn-outline btn-sm">🧪 بث تجريبي خاص</button>
          </div>
          ${sched.length ? `
            <div style="margin-top:6px">
              ${sched.map((lec, idx) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px dashed #E2E8F0;font-size:12px">
                  <span><b>${idx + 1}.</b> ${escapeHtml(lec.title || `المحاضرة ${idx + 1}`)} — ${escapeHtml(lec.date || "")} (${escapeHtml(lec.timeFrom || liveCourse.timeFrom || "")})</span>
                  <button type="button" class="btn-primary btn-sm btn-dash-launch-lec" style="padding:3px 9px;font-size:11px" data-lec-idx="${idx}">🔴 بدء / دخول</button>
                </div>
              `).join("")}
            </div>
          ` : `<button type="button" id="btnDashLaunchMainLive" class="btn-primary btn-sm" style="margin-top:6px">🔴 فتح قاعة المحاضرة اللايف الآن</button>`}
        </div>
      ` : ""}

      <div class="deck-compliance-box">
        <div class="deck-compliance-head">
          <strong>🎨 الهوية البصرية: لوجو الأونلاين وبنر الأوفلاين</strong>
          <button type="button" id="btnDownloadBrandKit" class="btn-gold btn-sm">📥 تحميل اللوجو والبنر</button>
        </div>
        ${deckStatusHtml}
        ${isOfflineOrHybrid ? `
          <div style="margin-top:8px;padding:9px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px">
            <div style="font-weight:800;font-size:12.5px;color:#92400E;margin-bottom:5px">📸 صور وفيديوهات المحاضرة الأوفلاين ومراقب الجودة:</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
              <button type="button" id="btnDashOpenOffMedia" class="btn-primary btn-sm">📸 فتح معرض صور/فيديو القاعة ${adminFlag ? "والمراقب" : ""}</button>
              ${(isOwner || adminFlag) ? `<label class="btn-outline btn-sm" style="cursor:pointer">🖼️ إثبات تعليق البنر<input type="file" id="inpOfflineBannerProof" accept="image/*" style="display:none" /></label>` : ""}
            </div>
            ${liveCourse.offlineBannerProofImg ? `<img src="${liveCourse.offlineBannerProofImg}" alt="Banner Proof" style="width:100%;max-height:150px;object-fit:cover;border-radius:9px;border:1px solid #E2E8F0" />` : ""}
          </div>
        ` : ""}
        ${(isOwner || adminFlag) ? `
          <div class="search-row" style="margin-top:8px">
            <input type="url" id="inpDeckLink" class="input" dir="ltr" placeholder="رابط البريزنتيشن (Google Drive / PDF / PPTX)..." value="${escapeHtml(liveCourse.presentationUrl || "")}" />
            <button type="button" id="btnSubmitDeckLink" class="btn-primary btn-sm">رفع للمراجعة</button>
          </div>
          ${liveCourse.presentationUrl ? `
            <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <a href="${escapeHtml(liveCourse.presentationUrl)}" target="_blank" rel="noopener" class="terms-inline-link">👁️ فتح البريزنتيشن</a>
              ${adminFlag && !liveCourse.presentationApproved ? `<button type="button" id="btnAdminApproveDeck" class="btn-success btn-sm">✓ اعتماد البريزنتيشن</button>` : ""}
            </div>
          ` : ""}
        ` : ""}
      </div>

      <div class="actions-row" style="margin-top:0;margin-bottom:12px;flex-wrap:wrap">
        <button id="btnOpenCrsGroupFromDash" class="btn-primary btn-sm">💬 الشات الجماعي للكورس</button>
        ${(isOwner || adminFlag) && !liveCourse.cancelled ? `
          <button id="btnReqPostponeCrs" class="btn-outline btn-sm">📅 طلب تأجيل</button>
          <button id="btnReqCancelCrs" class="btn-danger-outline btn-sm">⛔ طلب إلغاء</button>
        ` : ""}
      </div>

      <div class="form-label" style="margin-bottom:6px">📋 داشبورد كشف الحضور وطلب اعتماد الشهادات (${bookings.length}):</div>
      <div id="attendanceListContainer">
        ${!bookings.length
          ? `<div class="card empty-state"><p>لا يوجد متدربون مؤكدون في هذا الكورس حتى الآن.</p></div>`
          : bookings.map((b) => {
              const st = b.attendanceStatus || "pending";
              const isIssued = Boolean(b.certificateCode) || b.certApprovalStatus === "issued";
              const isPendingAdmin = st === "attended" && !isIssued;
              return `
                <div class="attendance-row ${isIssued ? "attended" : st === "absent" ? "absent" : ""}">
                  <div class="applicant-head">
                    <div>
                      <div style="font-weight:800;color:var(--navy)">👤 ${escapeHtml(b.studentNameAr || b.userName)}</div>
                      <div class="muted-xs" dir="ltr" style="text-align:start">EN: <b>${escapeHtml(b.studentNameEn || "-")}</b></div>
                      <div class="muted-xs">${escapeHtml(b.userEmail || "")}${b.phone ? ` • 📞 ${escapeHtml(b.phone)}` : ""}${b.onlineAttendanceMins ? ` • ⏱️ حضور أونلاين: <b>${b.onlineAttendanceMins} دقيقة</b>` : ""}</div>
                    </div>
                    ${isIssued ? `<span class="status-badge status-approved">🏅 صدرت الشهادة</span>` : isPendingAdmin ? `<span class="status-badge status-interview">⏳ حضر — بانتظار موافقة آفاق</span>` : st === "absent" ? `<span class="status-badge status-rejected">✕ غائب</span>` : `<span class="status-badge status-pending">قيد الانتظار</span>`}
                  </div>
                  ${b.certificateCode ? `
                    <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                      <span class="muted-xs" style="color:#15803D;font-weight:800">🏅 ${escapeHtml(b.certificateCode)}</span>
                      <button type="button" class="btn-outline btn-sm btn-preview-issued-cert" data-code="${escapeHtml(b.certificateCode)}">👁️ معاينة / طباعة A4</button>
                    </div>
                  ` : `
                    <div class="actions-row" style="margin-top:6px;flex-wrap:wrap">
                      ${adminFlag
                        ? `<button class="btn-success btn-sm btn-admin-issue-cert" data-bid="${b.id}">✅ اعتماد وإصدار الشهادة (QR)</button>`
                        : (!isPendingAdmin ? `<button class="btn-success btn-sm btn-mark-attend" data-bid="${b.id}">✓ تأكيد الحضور ورفع طلب الشهادة لآفاق</button>` : `<span class="muted-xs" style="color:#1D4ED8;font-weight:700">✓ تم رفع طلب الشهادة للإدارة</span>`)}
                      ${st !== "absent" && !isIssued ? `<button class="btn-danger-outline btn-sm btn-mark-absent" data-bid="${b.id}">✕ غائب</button>` : ""}
                    </div>
                  `}
                </div>
              `;
            }).join("")}
      </div>
    `;

    const launchLecByIndex = async (idx) => {
      const lec = sched[idx] || {};
      const sid = lec.sessionId || `course_${liveCourse.id}_lec_${idx + 1}`;
      const lecStartMs = Number(lec.startAtMs || parseCairoDateTimeMs(lec.date || liveCourse.startDate, lec.timeFrom || liveCourse.timeFrom || "20:00"));
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=31"));
      document.getElementById("attendanceModal").classList.add("hidden");

      await mod.launchCourseLiveSession({
        sessionId: sid,
        courseId: liveCourse.id,
        courseTitle: titleAr,
        lectureTitle: lec.title || `المحاضرة ${idx + 1}`,
        lectureNumber: idx + 1,
        scheduledDate: lec.date || liveCourse.startDate || "",
        startTime: lec.timeFrom || liveCourse.timeFrom || "20:00",
        endTime: lec.timeTo || liveCourse.timeTo || "22:00",
        startAtMs: lecStartMs,
        trainerId: liveCourse.trainerId || state.user.uid,
        trainerName: liveCourse.providerName || state.userData?.name || "المحاضر",
        trainerPhone: liveCourse.trainerPhone || state.userData?.portfolio?.phone || "",
        presentationUrl: liveCourse.presentationUrl || "",
        status: "live"
      });

      // إشعار فوري لكل المتدربين المؤكدين يفتح لهم القاعة اللايف بضغطة واحدة
      bookings.forEach((b) => {
        if (!b.userId) return;
        sendNotification({
          userId: b.userId,
          type: "live_started",
          titleAr: `🔴 بدأت محاضرة (${titleAr}) الآن!`,
          titleEn: `🔴 Live Session Started: ${titleAr}`,
          bodyAr: `دخل المحاضر إلى القاعة اللايف (${lec.title || `المحاضرة ${idx + 1}`}) — اضغط هنا للدخول فوراً.`,
          bodyEn: `Instructor is live now — tap to join the classroom.`,
          route: { liveSessionId: sid, tab: "requests" }
        });
      });
    };

    body.querySelectorAll(".btn-dash-launch-lec").forEach((b) => b.addEventListener("click", () => launchLecByIndex(Number(b.dataset.lecIdx || 0))));
    document.getElementById("btnDashLaunchMainLive")?.addEventListener("click", () => launchLecByIndex(0));
    document.getElementById("btnDashOpenOffMedia")?.addEventListener("click", () => window.AfaqOfflineMedia?.open(liveCourse.id, titleAr, { isAdmin: adminFlag }));

    document.getElementById("btnDashTestBroadcast")?.addEventListener("click", async () => {
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=31"));
      document.getElementById("attendanceModal").classList.add("hidden");
      await mod.launchCourseLiveSession({
        sessionId: `test_rehearsal_${state.user.uid}`, courseId: "test_mode",
        courseTitle: `🧪 وضع تجريبي للبث — ${titleAr}`,
        lectureTitle: "تجربة الكاميرا والمايك والبرزنتيشن (خاص بالمدرب ولا يظهر للطلاب)",
        lectureNumber: 0, status: "test"
      });
    });

    document.getElementById("inpOfflineBannerProof")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showToast("جاري رفع صورة إثبات البنر في القاعة...");
        const dataUrl = await compressUploadImage(file, 960, 0.76);
        await updateDoc(doc(db, "home_posts", liveCourse.id), { offlineBannerProofImg: dataUrl, offlineBannerProofAtMs: Date.now() });
        sendNotification({
          userId: "ADMIN", type: "offline_media_uploaded",
          titleAr: `📸 تم رفع إثبات بنر قاعة أوفلاين (${titleAr})`,
          titleEn: "Offline Banner Proof Uploaded",
          bodyAr: `رفع ${liveCourse.providerName || "المركز"} صورة إثبات تعليق بنر آفاق في القاعة.`,
          bodyEn: titleAr,
          route: { tab: "account", subTab: "admin", adminTab: "courses" }
        });
        showToast("تم حفظ صورة إثبات البنر بنجاح ✓");
        await openTrainerAttendanceDashboard(liveCourse, ctx);
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnReleasePendingDash")?.addEventListener("click", async () => { await releaseCoursePendingFunds(liveCourse, ctx); await openTrainerAttendanceDashboard(liveCourse, ctx); });
    document.getElementById("btnToggleFreezeDash")?.addEventListener("click", async () => { await toggleCourseFundsFreeze(liveCourse.id, !isFrozen, "تجميد إداري للمراجعة", ctx); await openTrainerAttendanceDashboard(liveCourse, ctx); });
    document.getElementById("btnDownloadBrandKit")?.addEventListener("click", () => openBrandAssetsDownloadModal(ctx));

    document.getElementById("btnSubmitDeckLink")?.addEventListener("click", async () => {
      const url = (document.getElementById("inpDeckLink")?.value || "").trim();
      if (!url) return showToast("يرجى إدخال رابط البريزنتيشن أولاً.");
      await updateDoc(doc(db, "home_posts", liveCourse.id), { presentationUrl: url, presentationName: "عرض تقديمي مرفوع", presentationSubmittedAtMs: Date.now(), presentationApproved: adminFlag });
      showToast("تم رفع البريزنتيشن بنجاح ✓");
      await openTrainerAttendanceDashboard(liveCourse, ctx);
    });

    document.getElementById("btnAdminApproveDeck")?.addEventListener("click", async () => {
      await updateDoc(doc(db, "home_posts", liveCourse.id), { presentationApproved: true, presentationApprovedAtMs: Date.now() });
      showToast("تم اعتماد البريزنتيشن ✓");
      await openTrainerAttendanceDashboard(liveCourse, ctx);
    });

    body.querySelectorAll(".btn-preview-issued-cert").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const snapCert = await getDoc(doc(db, "certificates", btn.dataset.code));
        if (snapCert.exists()) openCertificateA4Modal(snapCert.data(), ctx);
      });
    });

    document.getElementById("btnOpenCrsGroupFromDash")?.addEventListener("click", async () => {
      const chatId = await ensureCourseGroupAndJoin(liveCourse, state.user.uid, state.userData?.name || "المدرب", true);
      if (chatId) {
        document.getElementById("attendanceModal").classList.add("hidden");
        if (typeof openChatThread === "function") { openChatThread(chatId, `🎓 جروب: ${titleAr}`); core().openTab("chat"); }
        else window.AfaqStep3?.openChatById?.(chatId, `🎓 جروب: ${titleAr}`);
      }
    });

    document.getElementById("btnReqPostponeCrs")?.addEventListener("click", () => openCourseChangeRequestModal(liveCourse, "postpone", ctx));
    document.getElementById("btnReqCancelCrs")?.addEventListener("click", () => openCourseChangeRequestModal(liveCourse, "cancel", ctx));

    body.querySelectorAll(".btn-mark-attend").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "wallet_requests", b.id), {
            attendanceStatus: "attended", certApprovalStatus: "pending_admin",
            attendanceConfirmedByUid: state.user.uid,
            attendanceConfirmedByName: state.userData?.name || state.user.email || "المركز/المدرب",
            attendanceConfirmedAtMs: Date.now()
          });
          sendNotification({
            userId: "ADMIN", type: "cert_approval_pending",
            titleAr: `🏅 طلب اعتماد شهادة بعد تأكيد الحضور (${titleAr})`, titleEn: `Certificate Approval Needed`,
            bodyAr: `أكّد ${state.userData?.name || "المركز"} حضور المتدرب (${b.studentNameAr || b.userName}) — راجع واعتمد من تبويب الشهادات.`,
            bodyEn: `Attendance confirmed for ${b.studentNameEn || b.userName}.`,
            route: { tab: "account", subTab: "admin", adminTab: "certs" }
          });
          showToast("تم تأكيد الحضور وإرسال طلب اعتماد الشهادة لإدارة آفاق ✓");
          await loadAllData();
          await openTrainerAttendanceDashboard(liveCourse, ctx);
        } catch (err) { showToast(err.message); btn.disabled = false; }
      });
    });

    body.querySelectorAll(".btn-admin-issue-cert").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          await approveAndIssueCertificateFromBooking(b, liveCourse, ctx);
          await openTrainerAttendanceDashboard(liveCourse, ctx);
        } catch (err) { showToast(err.message); btn.disabled = false; }
      });
    });

    body.querySelectorAll(".btn-mark-absent").forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        await updateDoc(doc(db, "wallet_requests", btn.dataset.bid), { attendanceStatus: "absent", certApprovalStatus: "none" });
        showToast("تم تسجيل الغياب.");
        await openTrainerAttendanceDashboard(liveCourse, ctx);
      });
    });
  } catch (err) { body.innerHTML = `<p class="error-msg">${err.message}</p>`; }
}

// ===== 5. طلب تأجيل أو إلغاء الكورس (مع تحذير واضح للمدرب/الأكاديمية بخصم الجدية 100% + تقييم 1★) =====
export function openCourseChangeRequestModal(course, kind, ctx) {
  const { core, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const isPostpone = kind === "postpone";
  const dep = Number(course.depositPaidEGP || ctx?.s?.transferSettings?.courseDepositEGP || 100);

  document.getElementById("courseChangeReqTitle").textContent = isPostpone ? "📅 طلب تأجيل موعد الكورس" : "⛔ طلب إلغاء الكورس";
  document.getElementById("courseChangeReqBody").innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:10px">الكورس: <strong>${escapeHtml(titleAr)}</strong> (الموعد الحالي: ${escapeHtml(course.startDate || "-")})</div>
    ${!isPostpone ? `
      <div class="expiry-banner danger" style="margin-bottom:10px">
        ⚠️ <b>تنبيه هام قبل الإلغاء:</b><br/>
        في حال إلغاء الكورس من قِبل المدرب أو الأكاديمية في أي وقت بعد طرحه:<br/>
        1) <b>يُخصم مبلغ الجدية بالكامل 100% (${dep} ${cur})</b> ولا يُرد منه شيء.<br/>
        2) <b>ينزل تقييم إداري تلقائي (نجمة واحدة 1★)</b> من منصة آفاق يقلل من تقييم حسابك في الدليل.<br/>
        3) يُرد 100% من قيمة الاشتراك لمحافظ جميع المتدربين.
      </div>
    ` : ""}
    <form id="courseChangeReqForm">
      ${isPostpone ? `<div class="form-group"><label class="form-label">تاريخ البدء الجديد المقترح *</label><input type="date" id="inpNewCourseDate" class="input" required value="${escapeHtml(course.startDate || "2027-02-01")}" /></div>` : ""}
      <div class="form-group"><label class="form-label">سبب ${isPostpone ? "التأجيل" : "الإلغاء"} *</label><textarea id="inpChangeReason" class="textarea" required></textarea></div>
      <button type="submit" id="btnSendCourseChangeReq" class="${isPostpone ? "btn-gold" : "btn-danger"} full-width">إرسال الطلب لإدارة آفاق</button>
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
        userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || state.user.email,
        courseId: course.id, courseTitle: titleAr, oldStartDate: course.startDate || "", newStartDate, reason,
        depositPaidEGP: Number(course.depositPaidEGP || 0),
        status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN",
        type: isPostpone ? "course_postpone_req" : "course_cancel_req",
        titleAr: isPostpone ? `📅 طلب تأجيل كورس: ${titleAr}` : `⛔ طلب إلغاء كورس من المدرب: ${titleAr}`,
        titleEn: "Course Change Request",
        bodyAr: reason, bodyEn: reason,
        route: { tab: "account", subTab: "admin", adminTab: "courses" }
      });
      document.getElementById("courseChangeReqModal").classList.add("hidden");
      showToast("تم إرسال الطلب لإدارة آفاق ✓");
      await loadAllData();
    } catch (err) { showToast(err.message); btn.disabled = false; }
  });
}

// ===== 6. تنفيذ موافقة الإدارة على إلغاء الكورس من المدرب/الأكاديمية (مصادرة 100% جدية + تقييم 1★ تلقائي + رد 100% للمتدربين) =====
export async function handleAdminApproveCourseCancel(req, ctx) {
  const { core, loadAllData } = ctx;
  const { showToast, sendNotification } = core();
  const commPct = getCommissionPct(ctx);
  const cur = getCur(ctx);
  try {
    const courseRef = doc(db, "home_posts", req.courseId);
    const courseSnap = await getDoc(courseRef).catch(() => null);
    const courseData = courseSnap?.exists() ? courseSnap.data() : {};
    const trainerId = courseData.trainerId || req.userId || "";
    const depositForfeitedAmt = Number(courseData.depositPaidEGP || req.depositPaidEGP || ctx?.s?.transferSettings?.courseDepositEGP || 100);

    await updateDoc(courseRef, {
      cancelled: true,
      cancelledByHost: true,
      cancelReason: req.reason || "",
      depositForfeited: true,
      depositRefunded: false,
      depositForfeitedAtMs: Date.now()
    });

    // رد 100% لمحافظ المتدربين وخصم المعلّق من المدرب
    const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", req.courseId)));
    let totalPendingDeduct = 0;

    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      const amt = Number(b.amountEGP || 0);
      if (b.paidFromWallet && b.status === "approved" && amt > 0) {
        const uSnap = await getDoc(doc(db, "users", b.userId));
        if (uSnap.exists()) await updateDoc(doc(db, "users", b.userId), { balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt });
        if (b.payoutStatus === "pending") {
          const split = calculateCourseSplit(amt, b.commissionPct ?? commPct);
          totalPendingDeduct += Number(b.trainerNetEGP ?? split.trainerNetEGP);
        }
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", payoutStatus: "refunded", cancelledByHost: true, refundedEGP: amt });
        sendNotification({
          userId: b.userId, type: "course_cancelled_admin",
          titleAr: `⛔ إلغاء كورس (${req.courseTitle}) — تم رد المبلغ 100% لمحفظتك`,
          titleEn: "Course Cancelled — 100% Refund Issued",
          bodyAr: `تم إلغاء الكورس من جهة التدريب ونزل المبلغ كاملاً (${amt} ${cur}) في محفظتك فوراً.`,
          bodyEn: `${amt} returned 100% to your wallet.`,
          route: { tab: "account", subTab: "wallet" }
        });
      } else {
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", payoutStatus: "refunded", cancelledByHost: true });
      }
    }

    if (trainerId && totalPendingDeduct > 0) {
      await deductTrainerPendingBalance(trainerId, totalPendingDeduct);
    }

    // تطبيق عقوبة الإلغاء على المدرب / الأكاديمية: مصادرة الجدية 100% + تقييم إداري تلقائي (1★) + زيادة عداد الإلغاءات
    if (trainerId && trainerId !== "ADMIN") {
      try {
        const tRef = doc(db, "users", trainerId);
        const tSnap = await getDoc(tRef);
        if (tSnap.exists()) {
          const td = tSnap.data() || {};
          const prevCount = Number(td.ratingCount || 0);
          const prevSum = Number(td.ratingSum ?? (Number(td.ratingAvg || 0) * prevCount));
          const newCount = prevCount + 1;
          const newSum = prevSum + 1; // نجمة واحدة 1★
          const newAvg = Number((newSum / newCount).toFixed(2));
          await updateDoc(tRef, {
            cancelledCoursesCount: Number(td.cancelledCoursesCount || 0) + 1,
            ratingCount: newCount,
            ratingSum: newSum,
            ratingAvg: newAvg
          });
        }

        await addDoc(collection(db, "reviews"), {
          officeId: trainerId,
          officeType: courseData.providerType === "center" ? "center" : "trainer",
          reviewerId: "ADMIN",
          reviewerName: "تقييم التزام منصة آفاق",
          rating: 1,
          isAdminPenalty: true,
          comment: `تقييم إداري تلقائي (1★) نتيجة إلغاء كورس «${req.courseTitle}» بعد طرحه على المنصة.`,
          courseId: req.courseId,
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        });

        sendNotification({
          userId: trainerId,
          type: "trainer_penalty",
          titleAr: `⚠️ تم إلغاء كورس (${req.courseTitle}) — خصم الجدية وتقييم 1★`,
          titleEn: `Course Cancelled — Deposit Forfeited & 1★ Penalty`,
          bodyAr: `تم اعتماد طلب إلغاء الكورس، وبموجب شروط المنصة تم خصم مبلغ الجدية بالكامل (${depositForfeitedAmt} ${cur}) ونزول تقييم إداري (1★) على حسابك، مع رد 100% للمتدربين.`,
          bodyEn: `100% deposit forfeited and 1★ penalty applied per platform policy.`,
          route: { tab: "account", subTab: "wallet" }
        });
      } catch (penErr) {
        console.error("Penalty rating apply error:", penErr);
      }
    }

    await updateDoc(doc(db, "agency_requests", req.id), { status: "approved", penaltyApplied: true });
    window.AfaqRBAC?.logAction("اعتماد إلغاء كورس + مصادرة جدية وتقييم 1★", req.courseTitle, `خصم ${depositForfeitedAmt} ${cur}`);
    showToast("تم اعتماد الإلغاء، مصادرة مبلغ الجدية 100%، إنزال تقييم 1★، ورد 100% للمتدربين ✓");
    await loadAllData();
  } catch (err) { showToast(err.message); }
}

export async function handleAdminApproveCoursePostpone(req, ctx) {
  const { core, loadAllData } = ctx;
  const { showToast, sendNotification } = core();
  try {
    const newDate = req.newStartDate || req.oldStartDate;
    const newStartAtMs = parseCairoDateTimeMs(newDate, "20:00");
    await updateDoc(doc(db, "home_posts", req.courseId), {
      startDate: newDate,
      ...(newStartAtMs ? { startAtMs: newStartAtMs } : {}),
      postponedFrom: req.oldStartDate || "",
      postponeReason: req.reason || ""
    });
    try { await updateDoc(doc(db, "chats", `course_${req.courseId}`), { courseStartDate: newDate, lastMessage: `📅 تم تأجيل موعد بدء الكورس إلى ${newDate}`, updatedAtMs: Date.now() }); } catch (_) {}
    const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", req.courseId)));
    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      await updateDoc(doc(db, "wallet_requests", d.id), { courseStartDate: newDate });
      sendNotification({
        userId: b.userId, type: "course_booked",
        titleAr: `📅 تم تأجيل كورس (${req.courseTitle})`, titleEn: `Course Postponed`,
        bodyAr: `الموعد الجديد: ${newDate}`, bodyEn: `New date: ${newDate}`,
        route: { tab: "requests" }
      });
    }
    await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
    window.AfaqRBAC?.logAction("اعتماد تأجيل كورس", req.courseTitle, newDate);
    showToast(`تم اعتماد التأجيل إلى ${newDate} ✓`);
    await loadAllData();
  } catch (err) { showToast(err.message); }
}

// ===== 7. الشهادة الاحترافية A4 باللوجو الرسمي والختم والتوقيع والـ QR =====
export function buildProfessionalCertA4Html(cert, escapeHtml, paperPrintMode = false) {
  const code = escapeHtml(cert.code || "AFAQ-2026-0000");
  const studentEn = escapeHtml(cert.studentNameEn || cert.studentName || "TRAINEE NAME");
  const courseEn = escapeHtml(cert.courseTitleEn || cert.courseTitle || "Professional Training Program");
  const issueDate = escapeHtml(cert.issueDate || new Date().toISOString().slice(0, 10));
  const duration = escapeHtml(cert.duration || "");
  const modeLabel = cert.deliveryMode === "offline" ? `Offline — ${escapeHtml(cert.location || "Egypt")}` : "Online Live Training";
  const isPartnerCenter = cert.providerType === "center" || cert.providerType === "academy";
  const partnerName = isPartnerCenter ? escapeHtml(cert.partnerName || cert.providerName || "") : "";
  const partnerBadgeHtml = partnerName ? `<div class="cert-partner-pill">In Partnership with ${partnerName}</div>` : "";
  const verifyUrl = `${window.location.origin}${window.location.pathname}?cert=${encodeURIComponent(cert.code || "")}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(verifyUrl)}`;

  return `
    <div class="cert-a4-sheet ${paperPrintMode ? "paper-print-mode" : ""}">
      <div class="cert-watermark"><div class="cert-watermark-text">AFAQ • VERIFIED</div></div>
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
          <div class="cert-body-text">for successfully attending and completing all training requirements of the professional program:</div>
          <div class="cert-course-name">${courseEn}</div>
          ${partnerBadgeHtml}
          <div class="cert-provider-line">Trained by Afaq Training Platform &bull; ${modeLabel}${duration ? ` &bull; Duration: ${duration}` : ""}</div>
        </div>
        <div class="cert-footer-grid">
          <div class="cert-sig-col">
            <img src="${AFAQ_CERT_ASSETS.signature}" alt="Adel Nabil Signature" class="cert-sig-real" />
            <div class="cert-sig-line"></div>
            <div class="cert-sig-name">Adel Nabil</div>
            <div class="cert-sig-label">Founder &amp; CEO — Afaq</div>
          </div>
          <div class="cert-stamp-col"><img src="${AFAQ_CERT_ASSETS.stamp}" alt="Afaq Official Stamp" class="cert-stamp-real" /></div>
          <div class="cert-qr-col"><img src="${qrSrc}" class="cert-qr-img" alt="QR Verification" /><div class="cert-qr-caption">Scan to Verify</div></div>
        </div>
      </div>
    </div>
  `;
}

export function openCertificateA4Modal(cert, ctx) {
  injectCourseModals();
  const { core, isSuperAdmin } = ctx;
  const { escapeHtml, showToast } = core();
  const cur = getCur(ctx);
  const adminFlag = Boolean((isSuperAdmin && isSuperAdmin()) || window.AfaqRBAC?.can("certs"));
  const certHtml = buildProfessionalCertA4Html(cert, escapeHtml, false);
  const price = getHardcopyPrice(ctx);

  document.getElementById("certA4ModalBody").innerHTML = `
    <div class="cert-preview-scroll" id="certA4PreviewBox">${certHtml}</div>
    <div class="actions-row" style="margin-top:14px;flex-wrap:wrap;gap:8px">
      <button id="btnPrintCertA4Now" class="btn-primary full-width">🖨️ طباعة / حفظ الشهادة PDF (نسخة إلكترونية بالختم)</button>
      ${adminFlag ? `
        <button id="btnPrintPaperNoStamp" class="btn-gold full-width">🖨️ طباعة النسخة الورقية (بالإمضاء بدون ختم — للختم اليدوي)</button>
        <button id="btnToggleCertPaperFlag" class="btn-outline full-width">${cert.isPrintedPaper ? "✅ مسجّلة في QR كـ (رقمية + ورقية مختومة)" : "📄 اعتمادها في QR كورقية مختومة"}</button>
      ` : `<button id="btnRequestHardcopyCert" class="btn-gold full-width">📦 طلب الشهادة ورقياً بالختم الحقيقي والعلامة المائية (${price} ${cur})</button>`}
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
    const nextVal = !cert.isPrintedPaper;
    await updateDoc(doc(db, "certificates", cert.code), { isPrintedPaper: nextVal, paperStatusUpdatedAtMs: Date.now() });
    cert.isPrintedPaper = nextVal;
    showToast("تم تحديث حالة الشهادة في QR ✓");
    openCertificateA4Modal(cert, ctx);
  });
  document.getElementById("btnRequestHardcopyCert")?.addEventListener("click", () => openHardcopyCertModal(cert, ctx));
}

export function openHardcopyCertModal(cert, ctx) {
  const { core, loadAllData } = ctx;
  const { state, escapeHtml, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  const price = getHardcopyPrice(ctx);
  const bal = Number(state.userData?.balanceEGP || 0);
  const hasBalance = bal >= price;
  const deficit = Math.max(0, price - bal);

  document.getElementById("hardcopyCertModalBody").innerHTML = `
    <div class="note-box" style="margin-top:0;margin-bottom:10px">
      <strong>🏅 الشهادة:</strong> ${escapeHtml(cert.courseTitleEn || cert.courseTitle)} (${escapeHtml(cert.code)})<br/>
      <strong>💰 التكلفة:</strong> ${price} ${cur} • <strong>💳 رصيدك:</strong> <b style="color:${hasBalance ? "#15803D" : "#DC2626"}">${bal} ${cur}</b>
    </div>
    ${!hasBalance ? `
      <div class="expiry-banner warn" style="margin-bottom:10px">⚠️ رصيدك غير كافٍ (المتبقي للشحن ${deficit} ${cur}) — اشحن محفظتك أولاً ثم أكمل الطلب.</div>
      <button type="button" id="btnHcGoWallet" class="btn-gold full-width">💳 شحن المحفظة الآن (${deficit} ${cur}) ←</button>
    ` : `
      <form id="hardcopyCertForm">
        <div class="form-group"><label class="form-label">الاسم المستلم *</label><input type="text" id="inpHcName" class="input" required value="${escapeHtml(cert.studentNameAr || state.userData?.name || "")}" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">الهاتف *</label><input type="tel" id="inpHcPhone" class="input" required value="${escapeHtml(state.userData?.portfolio?.phone || "")}" /></div>
          <div class="form-group"><label class="form-label">المحافظة / المدينة *</label><input type="text" id="inpHcCity" class="input" required value="${escapeHtml(core().getLocalizedText(state.userData?.portfolio?.city) || "")}" /></div>
        </div>
        <div class="form-group"><label class="form-label">العنوان التفصيلي *</label><textarea id="inpHcAddress" class="textarea" required></textarea></div>
        <div class="form-group"><label class="form-label">ملاحظات (اختياري)</label><input type="text" id="inpHcNotes" class="input" /></div>
        <button type="submit" id="btnSubmitHardcopy" class="btn-primary full-width">تأكيد الطلب وخصم ${price} ${cur} ✓</button>
      </form>
    `}
  `;
  document.getElementById("hardcopyCertModal").classList.remove("hidden");

  document.getElementById("btnHcGoWallet")?.addEventListener("click", () => {
    document.getElementById("hardcopyCertModal").classList.add("hidden");
    document.getElementById("certA4Modal")?.classList.add("hidden");
    redirectToWalletWithAmount(deficit, `شهادة ورقية مختومة (${cert.code})`, ctx);
  });

  document.getElementById("hardcopyCertForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSubmitHardcopy");
    btn.disabled = true;
    try {
      const receiverName = document.getElementById("inpHcName").value.trim();
      const phone = document.getElementById("inpHcPhone").value.trim();
      const city = document.getElementById("inpHcCity").value.trim();
      const address = document.getElementById("inpHcAddress").value.trim();
      const notes = document.getElementById("inpHcNotes").value.trim();

      const uRef = doc(db, "users", state.user.uid);
      const uSnap = await getDoc(uRef);
      const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : bal);
      if (liveBal < price) {
        document.getElementById("hardcopyCertModal").classList.add("hidden");
        redirectToWalletWithAmount(Math.max(1, price - liveBal), `شهادة ورقية (${cert.code})`, ctx);
        return;
      }

      const newBal = liveBal - price;

      const hcBatch = writeBatch(db); // v31: الخصم والطلب في عملية واحدة
      hcBatch.update(uRef, { balanceEGP: newBal });
      hcBatch.set(doc(collection(db, "wallet_requests")), {
        requestType: "cert_hardcopy", userId: state.user.uid, userEmail: state.user.email, userName: receiverName,
        certCode: cert.code, courseTitle: cert.courseTitleEn || cert.courseTitle || "", studentNameEn: cert.studentNameEn || "",
        phone, city, address, notes, amountEGP: price, paidFromWallet: true,
        shippingStatus: "paid_preparing", status: "approved",
        createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      await hcBatch.commit();
      state.userData.balanceEGP = newBal;
      if (cert.code) { try { await updateDoc(doc(db, "certificates", cert.code), { isPrintedPaper: true }); } catch (_) {} }
      sendNotification({
        userId: "ADMIN", type: "wallet_topup",
        titleAr: `📦 طلب شهادة ورقية مدفوع (${cert.code})`, titleEn: "Hardcopy Certificate Request",
        bodyAr: `${receiverName} (${city}) — مدفوع ${price} ${cur}`, bodyEn: receiverName,
        route: { tab: "account", subTab: "admin", adminTab: "wallet" }
      });
      document.getElementById("hardcopyCertModal").classList.add("hidden");
      document.getElementById("certA4Modal").classList.add("hidden");
      showToast("تم تأكيد طلب الشهادة الورقية ✓");
      core().refreshAccountUI();
      await loadAllData();
    } catch (err) { showToast(err.message); btn.disabled = false; }
  });
}

export async function payPendingHardcopyRequest(req, ctx) {
  const { core, loadAllData } = ctx;
  const { state, showToast, sendNotification } = core();
  const cur = getCur(ctx);
  const price = Number(req.amountEGP || getHardcopyPrice(ctx));
  const bal = Number(state.userData?.balanceEGP || 0);
  if (bal < price) {
    redirectToWalletWithAmount(Math.max(1, price - bal), `شهادة ورقية (${req.certCode})`, ctx);
    return;
  }
  const ok = await core().showConfirm({ title: "دفع وتأكيد الشهادة الورقية", bodyHtml: `سيتم خصم <b>${price} ${cur}</b> من محفظتك للشهادة (<b>${core().escapeHtml(req.certCode)}</b>).` });
  if (!ok) return;
  try {
    const uRef = doc(db, "users", state.user.uid);
    const uSnap = await getDoc(uRef);
    const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : bal);
    if (liveBal < price) {
      redirectToWalletWithAmount(Math.max(1, price - liveBal), `شهادة ورقية (${req.certCode})`, ctx);
      return;
    }
    const newBal = liveBal - price;
    const hcPayBatch = writeBatch(db); // v31
    hcPayBatch.update(uRef, { balanceEGP: newBal });
    hcPayBatch.update(doc(db, "wallet_requests", req.id), { paidFromWallet: true, shippingStatus: "paid_preparing", status: "approved", paidAtMs: Date.now() });
    await hcPayBatch.commit();
    state.userData.balanceEGP = newBal;
    if (req.certCode) { try { await updateDoc(doc(db, "certificates", req.certCode), { isPrintedPaper: true }); } catch (_) {} }
    sendNotification({
      userId: "ADMIN", type: "wallet_topup",
      titleAr: `📦 تم دفع طلب الشهادة الورقية (${req.certCode}) ✓`, titleEn: "Hardcopy Paid ✓",
      bodyAr: `${req.userName} دفع ${price} ${cur}`, bodyEn: req.userName,
      route: { tab: "account", subTab: "admin", adminTab: "wallet" }
    });
    showToast("تم الدفع وتأكيد طلب الشهادة الورقية ✓");
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) { showToast(err.message); }
}
