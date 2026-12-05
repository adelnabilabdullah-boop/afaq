// ===== نظام الكورسات المتكامل الموحّد (v26): الحجز، الرصيد المعلّق، الشات الجماعي، داشبورد حضور الأوفلاين + إثبات البنر، اعتماد الشهادة بواسطة الإدارة، وجدول المحاضرات اللايف =====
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
  return Math.max(0, Number(ctx?.s?.transferSettings?.hardcopyCertPriceEGP ?? DEFAULT_HARDCOPY_PRICE));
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

function compressUploadImage(file, maxWidth = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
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
}

// ===== دوال الرصيد المعلّق =====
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

    window.AfaqRBAC?.logAction("فك وتحويل رصيد كورس", titleAr, `${totalNetToRelease} ج.م`);
    showToast(`تم تحويل ${totalNetToRelease} ج.م إلى الرصيد القابل للسحب للمدرب/المركز ✓`);
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

// ===== دالة موحّدة لاعتماد وإصدار شهادة المتدرب (تُستدعى بعد موافقة الإدارة فقط) =====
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

  // إضافة الشهادة مباشرة في حساب المتدرب ليراها في البورتفوليو فوراً
  if (booking.userId) {
    try {
      const uRef = doc(db, "users", booking.userId);
      const uSnap = await getDoc(uRef);
      if (uSnap.exists()) {
        const existingCerts = Array.isArray(uSnap.data().afaqCertificates) ? uSnap.data().afaqCertificates : [];
        if (!existingCerts.some((c) => c.code === code)) {
          existingCerts.unshift({
            code,
            studentNameEn: certObj.studentNameEn,
            courseTitleEn: titleEn,
            courseTitle: titleAr,
            partnerName,
            providerType,
            isPrintedPaper: false,
            issueDate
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
    userId: booking.userId,
    type: "cert_issued",
    titleAr: "مبروك! اعتمدت إدارة آفاق شهادتك الرسمية 🏅",
    titleEn: "Official Afaq Certificate Approved & Issued 🏅",
    bodyAr: `تمت مراجعة حضورك وإصدار شهادة (${titleAr}) بكود (${code}) في بورتفوليوك للطباعة A4 أو طلبها ورقياً مختومة.`,
    bodyEn: `Your certificate (${code}) for ${titleEn} has been approved and added to your portfolio.`,
    route: { tab: "account", subTab: "portfolio" }
  });

  if (trainerId) {
    sendNotification({
      userId: booking.userId,
      type: "new_review",
      titleAr: "⭐ قيّم تجربتك في الكورس الآن",
      titleEn: "⭐ Rate Your Course Trainer / Center",
      bodyAr: `بعد إتمامك كورس (${titleAr})، اضغط هنا لتقييم المدرب أو مركز التدريب ومساعدة غيرك.`,
      bodyEn: `Tap here to rate your experience in ${titleEn}.`,
      route: rateRoute
    });
  }

  window.AfaqRBAC?.logAction("اعتماد وإصدار شهادة QR", code, `${certObj.studentNameEn} — ${titleAr}`);
  showToast(`تم اعتماد وإصدار الشهادة الرسمية (${code}) بنجاح 🏅`);
  if (typeof loadAllData === "function") await loadAllData();
  return certObj;
}

// ===== جلب ملفات الهوية (لوجو الأونلاين + بنر قاعات الأوفلاين) =====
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

// ===== نافذة تحميل لوجو الأونلاين وبنر قاعات الأوفلاين (متاحة للإدارة وللمدربين والمراكز) =====
export async function openBrandAssetsDownloadModal(ctx) {
  injectCourseModals();
  const isAr = (ctx?.core?.()?.state?.lang || "ar") === "ar";
  const body = document.getElementById("brandKitModalBody");
  const title = document.getElementById("brandKitModalTitle");
  if (title) {
    title.textContent = isAr
      ? "📥 تحميل لوجو الأونلاين وبنر قاعات الأوفلاين — منصة آفاق"
      : "📥 Download Afaq Official Logo & Offline Banner";
  }
  if (body) body.innerHTML = `<p class="muted-sm">${isAr ? "جاري تحميل الملفات المعتمدة..." : "Loading official assets..."}</p>`;
  document.getElementById("brandKitModal")?.classList.remove("hidden");

  const assets = await fetchBrandAssets();
  const bannerHtml = assets.offlineBannerUrl
    ? `
      <img src="${assets.offlineBannerUrl}" alt="Afaq Offline Banner" class="brand-kit-preview-banner" />
      <a href="${assets.offlineBannerUrl}" download="afaq-offline-banner.jpg" class="btn-gold btn-sm" style="display:inline-block;text-decoration:none">
        📥 ${isAr ? "تحميل بنر قاعات الأوفلاين للطباعة والتعليق" : "Download Offline Hall Banner"}
      </a>
    `
    : `
      <div class="note-box" style="margin:0">
        ${isAr
          ? "⏳ سيتم إتاحة تصميم بنر قاعات الأوفلاين هنا فور رفعه من إدارة منصة آفاق (مضافاً إليه كود QR ولينك التطبيق)."
          : "⏳ The official offline hall banner will appear here once uploaded by Afaq Management."}
      </div>
    `;

  if (body) {
    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:12px">
        ${isAr
          ? "<strong>📌 التزام إجباري للمدربين والأكاديميات:</strong><br/>• <b>أونلاين:</b> يُدمج لوجو منصة آفاق تلقائياً وإجبارياً على شرائح البريزنتيشن داخل القاعة.<br/>• <b>أوفلاين:</b> حمّل البنر الرسمي أدناه واطبعه وعلّقه داخل قاعة التدريب وارفع صورته في داشبورد الحضور قبل اعتماد الشهادات."
          : "<strong>📌 Mandatory for Trainers &amp; Academies:</strong><br/>• Online slides automatically carry Afaq Logo.<br/>• Offline halls must print and hang the official Afaq Banner."}
      </div>

      <div class="brand-kit-section">
        <h4>1. ${isAr ? "لوجو منصة آفاق الرسمي (لشرائح الأونلاين)" : "Official Afaq Logo (Online Slides)"}</h4>
        <img src="${assets.onlineLogoUrl}" alt="Afaq Logo" class="brand-kit-preview-logo" />
        <a href="${assets.onlineLogoUrl}" download="afaq-logo.jpg" class="btn-primary btn-sm" style="display:inline-block;text-decoration:none">
          📥 ${isAr ? "تحميل اللوجو الرسمي" : "Download Official Logo"}
        </a>
      </div>

      <div class="brand-kit-section">
        <h4>2. ${isAr ? "بنر منصة آفاق الرسمي (لقاعات الأوفلاين — للطباعة والتعليق)" : "Official Afaq Banner (Offline Halls)"}</h4>
        ${bannerHtml}
      </div>
    `;
  }
}

// ===== نافذة رفع/تحديث وتحميل اللوجو وبنر الأوفلاين في الإدارة =====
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
      <div class="form-group">
        <label class="form-label">1. لوجو البريزنتيشن الإجباري (للأونلاين):</label>
        <input type="file" id="inpAdminOnlineLogo" class="input" accept="image/*" />
      </div>
      <div class="form-group">
        <label class="form-label">2. بنر قاعات الأوفلاين (بالـ QR ولينك Google Play):</label>
        <input type="file" id="inpAdminOfflineBanner" class="input" accept="image/*" />
      </div>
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
      if (!logoFile && !bannerFile) {
        showToast("اختر صورة واحدة على الأقل للرفع.");
        btn.disabled = false;
        return;
      }
      const payload = { updatedAtMs: Date.now() };
      if (logoFile) payload.onlineLogoUrl = await compressUploadImage(logoFile, 600, 0.88);
      if (bannerFile) payload.offlineBannerUrl = await compressUploadImage(bannerFile, 1150, 0.82);

      await setDoc(doc(db, "settings", "brand_assets"), payload, { merge: true });
      window.AfaqRBAC?.logAction("تحديث اللوجو وبنر قاعات الأوفلاين", "settings/brand_assets");
      document.getElementById("brandKitModal")?.classList.add("hidden");
      showToast("تم حفظ وتحديث اللوجو وبنر الأوفلاين وظهرا فوراً للجميع ✓");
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

  return { canSend: canControl || isOpenForStudents, canControl, isOpenForStudents, mode, statusText };
}

export async function toggleCourseGroupLock(chat, newMode, ctx) {
  const { core } = ctx;
  try {
    await updateDoc(doc(db, "chats", chat.id), { chatManualMode: newMode, updatedAtMs: Date.now() });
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

// ===== 3. نافذة حجز الكورس + عرض الجدول التفصيلي =====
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
  const sched = Array.isArray(course.schedule) ? course.schedule : [];

  const pf = state.userData?.portfolio || {};
  const defaultAr = pf.fullName?.ar || state.userData?.name || "";
  const defaultEn = pf.fullName?.en || "";

  document.getElementById("courseBookingTitle").textContent = t("bookCourseModalTitle");
  document.getElementById("courseBookingBody").innerHTML = `
    <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:12px;padding:13px;margin-bottom:12px">
      <div style="font-size:15.5px;font-weight:800;color:var(--navy);margin-bottom:5px">${escapeHtml(getLocalizedText(course.title))}</div>
      <div class="muted-xs">📅 ${t("courseStarts")} <b>${escapeHtml(course.startDate || "2027-01-15")}</b>${course.endDate ? ` ← ${escapeHtml(course.endDate)}` : ""}${course.duration ? ` • ⏱ ${escapeHtml(getLocalizedText(course.duration))}` : ""}</div>
      ${course.days?.length ? `<div class="muted-xs" style="margin-top:3px">🗓️ الأيام: <b>${escapeHtml(Array.isArray(course.days) ? course.days.join("، ") : course.days)}</b> • ⏰ ${escapeHtml(course.timeFrom || "")} - ${escapeHtml(course.timeTo || "")}</div>` : ""}
      <div class="muted-xs" style="margin-top:4px;font-weight:800;color:var(--navy)">👨‍🏫 ${escapeHtml(provLine)}</div>
      <div class="muted-xs" style="margin-top:3px;font-weight:700;color:#1D4ED8">${escapeHtml(modeLine)}${course.location ? ` • 📍 ${escapeHtml(course.location)}` : ""}</div>
      <div class="muted-xs" style="margin-top:5px">💰 ${t("afaqPriceLabel")} <b>${price} ${t("egp")}</b> • ${t("walletBalance")}: <b style="color:${hasBalance ? "#15803D" : "#DC2626"}">${bal} ${t("egp")}</b></div>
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
      <div class="expiry-banner warn" style="margin-bottom:10px">
        ⚠️ <b>ليس لديك رصيد كافٍ في المحفظة</b> (مطلوب ${price} ج.م، رصيدك ${bal} ج.م).<br/>
        سيتم تسجيل <b>حجز مبدئي لحين الشحن</b>؛ اشحن محفظتك ثم أكّد الحجز من «طلباتي» لتنضم فوراً للشات الجماعي والمحاضرة.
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
        • جميع شهادات آفاق تصدر <b>باللغة الإنجليزية</b> بعد تأكيد حضورك وموافقة إدارة آفاق.<br/>
        • الدفع يتم عبر <b>منصة آفاق فقط</b>؛ ويظل مبلغ الكورس محفوظاً كـ <b>رصيد معلّق</b> لضمان حقك حتى انتهاء الكورس.
      </div>
      <div class="actions-row" style="margin-top:0">
        ${hasBalance
          ? `<button type="submit" id="btnBookConfirmPay" class="btn-primary full-width">تأكيد الحجز والدفع (${price} ج.م) والانضمام للجروب والمحاضرات ✓</button>`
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
        certApprovalStatus: "none",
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
          ? `تم تأكيد حجزك في (${titleAr}) وانضمامك للشات الجماعي وقاعة المحاضرات.`
          : `ليس لديك رصيد كافٍ؛ تم تسجيل حجز مبدئي في (${titleAr}) — اشحن المحفظة وأكّد الحجز من «طلباتي».`,
        bodyEn: `${titleEn} — ${payNow ? "Confirmed" : "Pending wallet top-up"}`,
        route: payNow ? { tab: "chat" } : { tab: "account", subTab: "wallet" }
      });

      sendNotification({
        userId: "ADMIN",
        type: "course_booked",
        titleAr: "حجز كورس جديد",
        titleEn: "New Course Booking",
        bodyAr: `${quadAr} حجز كورس (${titleAr}) — ${payNow ? `مدفوع ${price} ج.م` : "مبدئي لحين الشحن ⏳"}`,
        bodyEn: `${quadEn} booked (${titleEn})`
      });

      document.getElementById("courseBookingModal").classList.add("hidden");
      showToast(payNow ? "تم تأكيد الحجز وانضمامك للشات الجماعي والمحاضرات ✓" : "تم تسجيل حجز مبدئي لحين شحن المحفظة ⏳");
      core().refreshAccountUI();
      await loadAllData();
      if (!payNow) ctx.openAccountWithTab("wallet");
    } catch (err) {
      showToast(err.message);
    }
  });
}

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

// ===== 4. داشبورد الحضور (أوفلاين + أونلاين) + جدول المحاضرات + إثبات تعليق البنر + طلب اعتماد الشهادة للإدارة =====
export async function openTrainerAttendanceDashboard(course, ctx) {
  injectCourseModals();
  const { core, isSuperAdmin, openChatThread, loadAllData } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title);
  const titleEn = getLocalizedText(course.title, "en") || titleAr;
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

    const startMs = parseDateStartMs(liveCourse.startDate);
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
        : `<div class="deck-status-pill warn">⏳ يُدمج لوجو آفاق تلقائياً داخل شرائح القاعة الأونلاين؛ ويمكنك رفع رابط العرض هنا للمراجعة قبل الموعد بـ 48 ساعة.</div>`;

    const isFrozen = Boolean(liveCourse.fundsFrozen);

    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:10px">
        <strong>📅 البداية:</strong> ${escapeHtml(liveCourse.startDate || "-")}${liveCourse.endDate ? ` ← ${escapeHtml(liveCourse.endDate)}` : ""}
        ${liveCourse.days?.length ? ` • 🗓️ ${escapeHtml(Array.isArray(liveCourse.days) ? liveCourse.days.join("، ") : liveCourse.days)} (${escapeHtml(liveCourse.timeFrom || "")} - ${escapeHtml(liveCourse.timeTo || "")})` : ""}
        <br/><strong>👥 المتدربون المؤكدون:</strong> ${bookings.length}
        ${liveCourse.location ? ` • 📍 <b>${escapeHtml(liveCourse.location)}</b>` : ""}
      </div>

      <!-- ملخص مالية الكورس -->
      <div class="deck-compliance-box" style="border-inline-start-color:${isFrozen ? "#dc2626" : "#15803D"}">
        <div class="deck-compliance-head">
          <strong>💰 مستحقات الكورس والرصيد المعلّق (عمولة آفاق ${commPct}%)</strong>
          ${isFrozen ? `<span class="status-badge status-rejected">🔒 مجمّد لبلاغ</span>` : (pendingNetTotal > 0 ? `<span class="status-badge status-pending">⏳ معلّق حتى الانتهاء</span>` : `<span class="status-badge status-approved">✓ مُسوّى</span>`)}
        </div>
        <div class="muted-xs" style="line-height:1.85">
          • إجمالي الحجوزات المدفوعة: <b>${grossTotal} ج.م</b> &bull; عمولة آفاق (${commPct}%): <b>${commissionTotal} ج.م</b><br/>
          • صافي معلّق للمدرب/المركز: <b style="color:#b45309">${pendingNetTotal} ج.م</b> &bull; تم تحويله للقابل للسحب: <b style="color:#15803D">${releasedNetTotal} ج.م</b>
        </div>
        ${adminFlag && liveCourse.trainerId ? `
          <div class="actions-row" style="margin-top:8px;flex-wrap:wrap">
            ${!isFrozen && pendingNetTotal > 0 ? `<button type="button" id="btnReleasePendingDash" class="btn-success btn-sm">💸 تحويل المعلّق (${pendingNetTotal} ج.م)</button>` : ""}
            <button type="button" id="btnToggleFreezeDash" class="${isFrozen ? "btn-gold" : "btn-danger-outline"} btn-sm">
              ${isFrozen ? "🔓 فك التجميد" : "🔒 تجميد الرصيد"}
            </button>
          </div>
        ` : ""}
      </div>

      <!-- صندوق جدول المحاضرات والقاعة اللايف (أونلاين / هجين) -->
      ${isOnlineOrHybrid ? `
        <div class="deck-compliance-box" style="border-inline-start-color:#5B21B6">
          <div class="deck-compliance-head">
            <strong>🎥 قاعة المحاضرات اللايف (زي Zoom — بلوجو آفاق الإجباري)</strong>
            <button type="button" id="btnDashTestBroadcast" class="btn-outline btn-sm">🧪 بث تجريبي خاص</button>
          </div>
          ${sched.length ? `
            <div style="margin-top:6px">
              ${sched.map((lec, idx) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px dashed #E2E8F0;font-size:12px">
                  <span><b>${idx + 1}.</b> ${escapeHtml(lec.title || `المحاضرة ${idx + 1}`)} — ${escapeHtml(lec.date || "")} (${escapeHtml(lec.timeFrom || liveCourse.timeFrom || "")})</span>
                  <button type="button" class="btn-primary btn-sm btn-dash-launch-lec" style="padding:3px 9px;font-size:11px" data-lec-idx="${idx}">🔴 بدء / دخول لايف</button>
                </div>
              `).join("")}
            </div>
          ` : `
            <button type="button" id="btnDashLaunchMainLive" class="btn-primary btn-sm" style="margin-top:6px">🔴 فتح قاعة المحاضرة اللايف الآن</button>
          `}
        </div>
      ` : ""}

      <!-- صندوق الهوية البصرية وبنر الأوفلاين وإثبات التعليق في القاعة -->
      <div class="deck-compliance-box">
        <div class="deck-compliance-head">
          <strong>🎨 الهوية البصرية: لوجو الأونلاين وبنر قاعات الأوفلاين</strong>
          <button type="button" id="btnDownloadBrandKit" class="btn-gold btn-sm">📥 تحميل اللوجو والبنر للطباعة</button>
        </div>
        ${deckStatusHtml}
        ${isOfflineOrHybrid ? `
          <div style="margin-top:8px;padding:9px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px">
            <div style="font-weight:800;font-size:12.5px;color:#92400E;margin-bottom:5px">🖼️ إثبات تعليق بنر منصة آفاق داخل قاعة الأوفلاين:</div>
            ${liveCourse.offlineBannerProofImg
              ? `<img src="${liveCourse.offlineBannerProofImg}" alt="Banner Proof" style="width:100%;max-height:170px;object-fit:cover;border-radius:9px;margin-bottom:6px;border:1px solid #E2E8F0" />`
              : `<div class="muted-xs" style="margin-bottom:6px">يرجى طباعة بنر آفاق وتعليقه في القاعة ثم رفع صورة إثبات هنا لتراها الإدارة عند اعتماد الشهادات.</div>`}
            ${(isOwner || adminFlag) ? `
              <label class="btn-outline btn-sm" style="cursor:pointer;display:inline-block">
                📷 ${liveCourse.offlineBannerProofImg ? "تحديث صورة البنر في القاعة" : "رفع صورة البنر وهو معلّق في القاعة"}
                <input type="file" id="inpOfflineBannerProof" accept="image/*" style="display:none" />
              </label>
            ` : ""}
          </div>
        ` : ""}
        ${(isOwner || adminFlag) ? `
          <div class="search-row" style="margin-top:8px">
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
        <button id="btnOpenCrsGroupFromDash" class="btn-primary btn-sm">💬 الشات الجماعي للكورس</button>
        ${(isOwner || adminFlag) && !liveCourse.cancelled ? `
          <button id="btnReqPostponeCrs" class="btn-outline btn-sm">📅 طلب تأجيل</button>
          <button id="btnReqCancelCrs" class="btn-danger-outline btn-sm">⛔ طلب إلغاء</button>
        ` : ""}
      </div>

      <div class="form-label" style="margin-bottom:6px">📋 داشبورد كشف الحضور وطلب اعتماد الشهادات (${bookings.length}):</div>
      <div class="muted-xs" style="margin-bottom:8px">
        ${adminFlag
          ? "🛡️ بصفتك إدارة آفاق: يمكنك مراجعة تأكيد حضور المركز/المدرب ودقايق الأونلاين ثم الموافقة لإصدار الشهادة الرسمية بالـ QR."
          : "📌 عند تأكيد حضور المتدرب هنا يتم إرسال طلب اعتماد الشهادة تلقائياً لإدارة آفاق للمراجعة والإصدار الرسمي."}
      </div>
      <div id="attendanceListContainer">
        ${!bookings.length
          ? `<div class="card empty-state"><p>لا يوجد متدربون مؤكدون في هذا الكورس حتى الآن.</p></div>`
          : bookings.map((b) => {
              const st = b.attendanceStatus || "pending";
              const certSt = b.certApprovalStatus || (b.certificateCode ? "issued" : "none");
              const isIssued = Boolean(b.certificateCode) || certSt === "issued";
              const isPendingAdmin = st === "attended" && !isIssued;
              return `
                <div class="attendance-row ${isIssued ? "attended" : st === "absent" ? "absent" : ""}">
                  <div class="applicant-head">
                    <div>
                      <div style="font-weight:800;color:var(--navy)">👤 ${escapeHtml(b.studentNameAr || b.userName)}</div>
                      <div class="muted-xs" dir="ltr" style="text-align:start">EN: <b>${escapeHtml(b.studentNameEn || "-")}</b></div>
                      <div class="muted-xs">${escapeHtml(b.userEmail || "")}${b.phone ? ` • 📞 ${escapeHtml(b.phone)}` : ""}${b.onlineAttendanceMins ? ` • ⏱️ حضور أونلاين: <b>${b.onlineAttendanceMins} دقيقة</b>` : ""}</div>
                    </div>
                    ${isIssued
                      ? `<span class="status-badge status-approved">🏅 صدرت الشهادة</span>`
                      : isPendingAdmin
                        ? `<span class="status-badge status-interview">⏳ حضر — بانتظار موافقة آفاق للشهادة</span>`
                        : st === "absent"
                          ? `<span class="status-badge status-rejected">✕ غائب</span>`
                          : `<span class="status-badge status-pending">لم يُؤكَّد الحضور بعد</span>`}
                  </div>
                  ${b.certificateCode ? `
                    <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                      <span class="muted-xs" style="color:#15803D;font-weight:800">🏅 كود الشهادة: ${escapeHtml(b.certificateCode)}</span>
                      <button type="button" class="btn-outline btn-sm btn-preview-issued-cert" data-code="${escapeHtml(b.certificateCode)}">👁️ معاينة / طباعة A4</button>
                    </div>
                  ` : `
                    <div class="actions-row" style="margin-top:6px;flex-wrap:wrap">
                      ${adminFlag
                        ? `<button class="btn-success btn-sm btn-admin-issue-cert" data-bid="${b.id}">✅ اعتماد الحضور وإصدار الشهادة (QR)</button>`
                        : (!isPendingAdmin ? `<button class="btn-success btn-sm btn-mark-attend" data-bid="${b.id}">✓ تأكيد الحضور ورفع طلب الشهادة لآفاق</button>` : `<span class="muted-xs" style="color:#1D4ED8;font-weight:700">✓ تم رفع طلب الشهادة لإدارة آفاق للمراجعة</span>`)}
                      ${st !== "absent" && !isIssued ? `<button class="btn-danger-outline btn-sm btn-mark-absent" data-bid="${b.id}">✕ غائب</button>` : ""}
                    </div>
                  `}
                </div>
              `;
            }).join("")}
      </div>
    `;

    // ربط أزرار القاعة اللايف والوضع التجريبي
    const launchLecByIndex = async (idx) => {
      const lec = sched[idx] || {};
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=26"));
      document.getElementById("attendanceModal").classList.add("hidden");
      await mod.launchCourseLiveSession({
        sessionId: lec.sessionId || `course_${liveCourse.id}_lec_${idx + 1}`,
        courseId: liveCourse.id,
        courseTitle: titleAr,
        lectureTitle: lec.title || `المحاضرة ${idx + 1}`,
        lectureNumber: idx + 1,
        scheduledDate: lec.date || liveCourse.startDate || "",
        startTime: lec.timeFrom || liveCourse.timeFrom || "",
        endTime: lec.timeTo || liveCourse.timeTo || "",
        status: "live"
      });
    };

    body.querySelectorAll(".btn-dash-launch-lec").forEach((b) => {
      b.addEventListener("click", () => launchLecByIndex(Number(b.dataset.lecIdx || 0)));
    });
    document.getElementById("btnDashLaunchMainLive")?.addEventListener("click", () => launchLecByIndex(0));

    document.getElementById("btnDashTestBroadcast")?.addEventListener("click", async () => {
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=26"));
      document.getElementById("attendanceModal").classList.add("hidden");
      await mod.launchCourseLiveSession({
        sessionId: `test_rehearsal_${state.user.uid}`,
        courseId: "test_mode",
        courseTitle: `🧪 وضع تجريبي للبث — ${titleAr}`,
        lectureTitle: "تجربة الكاميرا والمايك والبرزنتيشن (خاص بالمدرب ولا يظهر للطلاب)",
        lectureNumber: 0,
        status: "test"
      });
    });

    // رفع صورة إثبات تعليق بنر الأوفلاين في القاعة
    document.getElementById("inpOfflineBannerProof")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showToast("جاري تجهيز ورفع صورة إثبات البنر في القاعة...");
        const dataUrl = await compressUploadImage(file, 960, 0.76);
        await updateDoc(doc(db, "home_posts", liveCourse.id), {
          offlineBannerProofImg: dataUrl,
          offlineBannerProofAtMs: Date.now()
        });
        sendNotification({
          userId: "ADMIN",
          type: "trainer_course_pending",
          titleAr: `🖼️ تم رفع صورة بنر آفاق في قاعة (${titleAr})`,
          titleEn: `Offline Banner Proof Uploaded`,
          bodyAr: `قام ${state.userData?.name || "المركز"} برفع صورة تعليق بنر آفاق داخل قاعة الأوفلاين.`,
          bodyEn: `Banner proof uploaded for ${titleEn}.`,
          route: { tab: "account", subTab: "admin", adminTab: "courses" }
        });
        showToast("تم حفظ صورة إثبات تعليق البنر في القاعة بنجاح ✓");
        await openTrainerAttendanceDashboard(liveCourse, ctx);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById("btnReleasePendingDash")?.addEventListener("click", async () => {
      await releaseCoursePendingFunds(liveCourse, ctx);
      await openTrainerAttendanceDashboard(liveCourse, ctx);
    });

    document.getElementById("btnToggleFreezeDash")?.addEventListener("click", async () => {
      await toggleCourseFundsFreeze(liveCourse.id, !isFrozen, "تجميد إداري للمراجعة", ctx);
      await openTrainerAttendanceDashboard(liveCourse, ctx);
    });

    document.getElementById("btnDownloadBrandKit")?.addEventListener("click", () => openBrandAssetsDownloadModal(ctx));

    document.getElementById("btnSubmitDeckLink")?.addEventListener("click", async () => {
      const url = (document.getElementById("inpDeckLink")?.value || "").trim();
      if (!url) return showToast("يرجى إدخال رابط البريزنتيشن أولاً.");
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
          bodyAr: `قام ${state.userData?.name || "المدرب"} برفع البريزنتيشن للمراجعة.`,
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
            bodyAr: "تمت مراجعة البريزنتيشن واعتماده من إدارة منصة آفاق.",
            bodyEn: "Your course presentation has been approved."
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
        if (snapCert.exists()) openCertificateA4Modal(snapCert.data(), ctx);
        else showToast("تعذّر تحميل بيانات الشهادة.");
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

    document.getElementById("btnReqPostponeCrs")?.addEventListener("click", () => openCourseChangeRequestModal(liveCourse, "postpone", ctx));
    document.getElementById("btnReqCancelCrs")?.addEventListener("click", () => openCourseChangeRequestModal(liveCourse, "cancel", ctx));

    // للمدرب / المركز: تأكيد الحضور ورفع طلب اعتماد الشهادة للإدارة (لا يصدرها مباشرة بدون موافقة آفاق!)
    body.querySelectorAll(".btn-mark-attend").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "wallet_requests", b.id), {
            attendanceStatus: "attended",
            certApprovalStatus: "pending_admin",
            attendanceConfirmedByUid: state.user.uid,
            attendanceConfirmedByName: state.userData?.name || state.user.email || "المركز/المدرب",
            attendanceConfirmedAtMs: Date.now()
          });

          sendNotification({
            userId: "ADMIN",
            type: "cert_approval_pending",
            titleAr: `🏅 طلب اعتماد شهادة بعد تأكيد الحضور (${titleAr})`,
            titleEn: `Certificate Approval Needed: ${titleEn}`,
            bodyAr: `أكّد ${state.userData?.name || "المركز/المدرب"} حضور المتدرب (${b.studentNameAr || b.userName}) — راجع الحضور واعتمد إصدار الشهادة من تبويب الشهادات.`,
            bodyEn: `Attendance confirmed for ${b.studentNameEn || b.userName}. Ready for admin certificate approval.`,
            route: { tab: "account", subTab: "admin", adminTab: "certs" }
          });

          sendNotification({
            userId: b.userId,
            type: "course_booked",
            titleAr: `✓ تم تأكيد حضورك في (${titleAr})`,
            titleEn: `Attendance Confirmed: ${titleEn}`,
            bodyAr: "أكّد المدرب/المركز حضورك وتم رفع طلب شهادتك لإدارة منصة آفاق للمراجعة والاعتماد الرسمي.",
            bodyEn: "Your attendance was confirmed and sent to Afaq Management for final certificate issuance."
          });

          showToast("تم تأكيد حضور المتدرب وإرسال طلب اعتماد الشهادة لإدارة آفاق ✓");
          await loadAllData();
          await openTrainerAttendanceDashboard(liveCourse, ctx);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      });
    });

    // لإدارة آفاق فقط: اعتماد الحضور وإصدار الشهادة الرسمية بالـ QR
    body.querySelectorAll(".btn-admin-issue-cert").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bid);
        if (!b) return;
        btn.disabled = true;
        try {
          await approveAndIssueCertificateFromBooking(b, liveCourse, ctx);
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
            attendanceStatus: "absent",
            certApprovalStatus: "none"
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

// ===== 6. تنفيذ موافقة الإدارة على إلغاء الكورس أو تأجيله =====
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

    window.AfaqRBAC?.logAction("اعتماد إلغاء كورس", req.courseTitle);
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

    window.AfaqRBAC?.logAction("اعتماد تأجيل كورس", req.courseTitle, newDate);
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
  const adminFlag = Boolean((isSuperAdmin && isSuperAdmin()) || window.AfaqRBAC?.can("certs"));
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
