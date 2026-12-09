/* ===== Afaq Unified Studios (v32): Course Builder (100 EGP Deposit + Instant Wallet Redirect + WhatsApp Course Group + No Live Stream) + Support Chat with Profile Inspect ===== */
import { db, auth } from "../config/firebase.js?v=32";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const DAY_LIST = [
  { idx: 6, label: "السبت" },
  { idx: 0, label: "الأحد" },
  { idx: 1, label: "الاثنين" },
  { idx: 2, label: "الثلاثاء" },
  { idx: 3, label: "الأربعاء" },
  { idx: 4, label: "الخميس" },
  { idx: 5, label: "الجمعة" }
];

let activeChatUnsub = null;
let supportInboxUnsub = null;
let mySupportDocUnsub = null;
let currentUserDoc = null;
let activeOpenThread = null;
let isMountingChatHub = false;
let guardsInstalled = false;

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCur() {
  return window.AfaqStep3?.getCurrency?.() || window.AfaqCore?.getCurrency?.() || "ج.م";
}

function getDepositEGP() {
  const cfg = window.AfaqStep3?.getTransferSettings?.() || {};
  return Math.max(0, Number(cfg.courseDepositEGP ?? 100));
}

function toast(msg) {
  if (window.AfaqUX?.showToast) return window.AfaqUX.showToast(msg);
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__studioToast);
  window.__studioToast = setTimeout(() => el.classList.add("hidden"), 2800);
}

function toMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  const d = Date.parse(ts);
  return Number.isNaN(d) ? 0 : d;
}

function fmtTime(ts) {
  const ms = toMs(ts);
  if (!ms) return "الآن";
  try {
    return new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
  } catch (_) {
    return new Date(ms).toLocaleTimeString();
  }
}

export function parseCairoDateTimeMs(dateStr, timeStr = "20:00") {
  const d = String(dateStr || "").trim();
  if (!d) return 0;
  const t = /^\d{2}:\d{2}$/.test(String(timeStr || "").trim()) ? String(timeStr).trim() : "20:00";
  const ms = Date.parse(`${d}T${t}:00+02:00`);
  return Number.isNaN(ms) ? 0 : ms;
}

function compressImg(file, maxW = 900, quality = 0.72) {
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

function showZoomImg(title, src) {
  const lb = document.getElementById("afaqLightboxModal");
  const lbT = document.getElementById("afaqLightboxTitle");
  const lbB = document.getElementById("afaqLightboxBody");
  if (!lb || !lbB) return;
  if (lbT) lbT.textContent = title || "معاينة الصورة";
  lbB.innerHTML = `<img src="${esc(src)}" style="max-width:100%;max-height:76vh;border-radius:12px" />`;
  lb.classList.remove("hidden");
}

export function generateCourseSchedule(startDateStr, weeks, selectedDayIndices, timeFrom, timeTo) {
  if (!startDateStr || !selectedDayIndices.length) return { schedule: [], endDate: startDateStr || "" };
  const start = new Date(startDateStr + "T00:00:00");
  if (Number.isNaN(start.getTime())) return { schedule: [], endDate: startDateStr };

  const totalDays = Math.max(1, Number(weeks || 1)) * 7;
  const schedule = [];
  let num = 0;

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dayIdx = d.getDay();
    if (selectedDayIndices.includes(dayIdx)) {
      num += 1;
      const iso = d.toISOString().slice(0, 10);
      const dayObj = DAY_LIST.find((x) => x.idx === dayIdx);
      const tf = timeFrom || "20:00";
      const tt = timeTo || "22:00";
      schedule.push({
        number: num,
        title: `المحاضرة ${num} (${dayObj ? dayObj.label : ""})`,
        date: iso,
        dayName: dayObj ? dayObj.label : "",
        timeFrom: tf,
        timeTo: tt,
        startAtMs: parseCairoDateTimeMs(iso, tf),
        endAtMs: parseCairoDateTimeMs(iso, tt),
        status: "scheduled"
      });
    }
  }
  const endDate = schedule.length ? schedule[schedule.length - 1].date : startDateStr;
  return { schedule, endDate };
}

// ===== حراس الترابط =====
function installIntegrationGuards() {
  if (guardsInstalled) return;
  guardsInstalled = true;

  const lb = document.getElementById("afaqLightboxModal");
  if (lb) {
    lb.querySelector(".close-modal")?.addEventListener("click", () => lb.classList.add("hidden"));
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.classList.add("hidden"); });
  }

  const chatTab = document.getElementById("tab-chat");
  if (chatTab) {
    let chatRemountTimer = null;
    new MutationObserver(() => {
      if (isMountingChatHub || !auth.currentUser) return;
      if (!document.getElementById("afaqProChatHub")) {
        clearTimeout(chatRemountTimer);
        chatRemountTimer = setTimeout(() => renderInAppChatHub(auth.currentUser), 90);
      }
    }).observe(chatTab, { childList: true });
  }

  document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.tab === "chat" && auth.currentUser) {
        setTimeout(() => {
          if (!document.getElementById("afaqProChatHub")) renderInAppChatHub(auth.currentUser);
        }, 120);
      }
    });
  });
}

// ===== 1. منشئ الكورسات الموحّد (خصم جدية 100 ج.م + تحويل مباشر للمحفظة + جروب واتساب الكورس) =====
export function renderUnifiedCourseBuilder(containerEl, user, userData, onSubmitted) {
  if (!containerEl || !user) return;
  const role = userData?.role || "trainer";
  const isCenter = role === "center";
  const isTrainerOnly = role === "trainer";
  const cur = getCur();
  const deposit = getDepositEGP();
  const currentBal = Number(window.AfaqCore?.state?.userData?.balanceEGP ?? userData?.balanceEGP ?? 0);

  containerEl.innerHTML = `
    <div class="section-card" style="margin-top:0;border:1.5px solid #5B21B6">
      <div style="margin-bottom:8px">
        <div class="section-title" style="margin:0">➕ إضافة كورس جديد بجدول محاضرات (يرسل لاعتماد آفاق)</div>
        <div class="muted-xs">
          ${isTrainerOnly
            ? "💻 نظام المدرب الفردي: <b>كورسات أونلاين</b> تُدار وتُتابع عبر <b>جروب واتساب الكورس الخاص</b> بإشراف منصة آفاق."
            : "🏫 نظام المراكز والأكاديميات: يمكنك إنشاء كورسات <b>أونلاين أو أوفلاين أو هجين</b> مع جروب واتساب خاص بالمتدربين."}
          • ⏰ يُغلق الاشتراك تلقائياً قبل البدء بـ <b>3 ساعات</b> (بتوقيت القاهرة).
        </div>
      </div>

      ${deposit > 0 ? `
        <div class="note-box" style="margin:0 0 10px;background:${currentBal >= deposit ? "#ECFDF5" : "#FEF2F2"};border-color:${currentBal >= deposit ? "#86EFAC" : "#FCA5A5"}">
          <strong>🛡️ مبلغ جدية طرح الكورس: ${deposit} ${esc(cur)}</strong> (رصيدك الحالي: <b>${currentBal} ${esc(cur)}</b>)<br/>
          <span style="font-size:11.5px">
            • يُخصم مبلغ الجدية من محفظتك عند إرسال الكورس. إذا ألغيت الكورس بنفسك في أي وقت <b>يُخصم مبلغ الجدية 100% وينزل تقييم إداري (1★)</b>؛ وإذا رفضت الإدارة الكورس يُرد 100% لمحفظتك.
          </span>
        </div>
      ` : ""}

      <input type="text" id="ucbTitle" class="input" placeholder="عنوان الكورس (مثلاً: دبلومة إدارة المشاريع الاحترافية)" />
      <textarea id="ucbDesc" class="textarea" rows="2" placeholder="محاور الكورس ومخرجات التدريب..."></textarea>

      <div class="form-row">
        <input type="number" id="ucbPrice" class="input" min="0" placeholder="سعر الكورس (${esc(cur)}) — 0 للمجاني" />
        ${isTrainerOnly ? `
          <select id="ucbMode" class="select-input" disabled style="background:#F1F5F9;font-weight:800;color:#1E3A8A">
            <option value="online" selected>💻 أونلاين (متابعة عبر جروب الواتساب)</option>
          </select>
        ` : `
          <select id="ucbMode" class="select-input">
            <option value="online">💻 أونلاين (متابعة عبر جروب الواتساب)</option>
            <option value="offline">📍 أوفلاين (حضوري في مقر المركز)</option>
            <option value="hybrid">🔄 هجين (أونلاين + حضوري)</option>
          </select>
        `}
      </div>

      <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:11px;padding:9px 10px;margin-bottom:10px">
        <label class="form-label" style="color:#065F46;font-size:12px">🟢 رابط جروب واتساب الكورس (يظهر للمتدربين بعد تأكيد حجزهم):</label>
        <input type="url" id="ucbWaGroup" class="input" dir="ltr" style="margin-bottom:3px" placeholder="https://chat.whatsapp.com/..." />
        <div class="muted-xs" style="color:#047857">يمكنك تركه فارغاً الآن وإضافته أو تعديله لاحقاً، أو ستقوم إدارة آفاق بإنشائه وإضافته عند الاعتماد.</div>
      </div>

      <div id="ucbOfflineFields" class="hidden" style="background:#FFFBEB;border:1.5px solid #F59E0B;border-radius:12px;padding:10px;margin-bottom:10px">
        <div class="form-label" style="color:#92400E">📍 بيانات قاعة الأوفلاين وشروط الرقابة الميدانية:</div>
        <input type="text" id="ucbCity" class="input" placeholder="المحافظة / المدينة (مثلاً: القاهرة - مدينة نصر)" />
        <input type="text" id="ucbLocation" class="input" placeholder="العنوان التفصيلي لقاعة التدريب + رابط لوكيشن اختياري" />

        <label class="checkbox-row" style="align-items:flex-start;margin-top:4px;font-size:12px;color:#78350F;line-height:1.6">
          <input type="checkbox" id="ucbObserverConsent" style="margin-top:3px" />
          <span>
            <b>إقرار إلزامي:</b> أوافق على حق إدارة منصة آفاق أو <b>أي مراقب جودة مفوّض من طرفها</b> في حضور المحاضرات الأوفلاين (بشكل معلن أو مفاجئ) بدون اعتراض، كما ألتزم بطباعة وتعليق <b>بنر آفاق الرسمي</b> في القاعة ورفع <b>صور وفيديوهات</b> من داخل المحاضرة لإدارة آفاق، وتأكيد حضور المتدربين قبل اعتماد شهاداتهم.
          </span>
        </label>
      </div>

      <div class="form-row">
        <div>
          <label class="form-label">تاريخ بداية الكورس</label>
          <input type="date" id="ucbStartDate" class="input" value="${new Date().toISOString().slice(0, 10)}" />
        </div>
        <div>
          <label class="form-label">مدة الكورس</label>
          <select id="ucbWeeks" class="select-input">
            <option value="1">أسبوع واحد</option>
            <option value="2" selected>أسبوعين</option>
            <option value="3">3 أسابيع</option>
            <option value="4">شهر (4 أسابيع)</option>
            <option value="6">6 أسابيع</option>
            <option value="8">شهران (8 أسابيع)</option>
          </select>
        </div>
      </div>

      <div class="form-label">اختر أيام المحاضرات في الأسبوع:</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
        ${DAY_LIST.map((d) => `
          <label style="display:inline-flex;align-items:center;gap:4px;background:#F1F5F9;padding:5px 9px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer">
            <input type="checkbox" class="ucb-day-cb" value="${d.idx}" data-label="${d.label}" ${d.idx === 6 || d.idx === 1 ? "checked" : ""} />
            <span>${d.label}</span>
          </label>
        `).join("")}
      </div>

      <div class="form-row">
        <div>
          <label class="form-label">من الساعة (توقيت القاهرة)</label>
          <input type="time" id="ucbTimeFrom" class="input" value="20:00" />
        </div>
        <div>
          <label class="form-label">إلى الساعة (توقيت القاهرة)</label>
          <input type="time" id="ucbTimeTo" class="input" value="22:00" />
        </div>
      </div>

      <div id="ucbSchedPreview" class="note-box" style="margin:6px 0 10px"></div>

      <button type="button" id="ucbSubmitBtn" class="btn-primary full-width">
        ${deposit > 0 ? `سداد الجدية (${deposit} ${esc(cur)}) وإرسال الكورس للاعتماد 🚀` : "إرسال الكورس والجدول لإدارة آفاق للاعتماد 🚀"}
      </button>
    </div>
  `;

  const modeSel = containerEl.querySelector("#ucbMode");
  const offWrap = containerEl.querySelector("#ucbOfflineFields");

  function syncModeUI() {
    const val = isTrainerOnly ? "online" : (modeSel?.value || "online");
    offWrap?.classList.toggle("hidden", val === "online");
  }
  modeSel?.addEventListener("change", syncModeUI);
  syncModeUI();

  function drawPreview() {
    const start = containerEl.querySelector("#ucbStartDate").value;
    const weeks = Number(containerEl.querySelector("#ucbWeeks").value || 2);
    const days = Array.from(containerEl.querySelectorAll(".ucb-day-cb:checked")).map((c) => Number(c.value));
    const tf = containerEl.querySelector("#ucbTimeFrom").value;
    const tt = containerEl.querySelector("#ucbTimeTo").value;
    const { schedule, endDate } = generateCourseSchedule(start, weeks, days, tf, tt);
    const prev = containerEl.querySelector("#ucbSchedPreview");
    if (!schedule.length) {
      prev.innerHTML = "⚠️ اختر يوماً واحداً على الأقل لتوليد جدول المحاضرات تلقائياً.";
      return;
    }
    prev.innerHTML = `
      <strong>📅 جدول المحاضرات التلقائي (${schedule.length} محاضرة — حتى ${esc(endDate)}):</strong><br/>
      ${schedule.slice(0, 6).map((l) => `• ${esc(l.title)}: ${esc(l.date)} (${esc(l.timeFrom)} - ${esc(l.timeTo)})`).join("<br/>")}
      ${schedule.length > 6 ? `<br/>... وعدد ${schedule.length - 6} محاضرات أخرى.` : ""}
    `;
  }
  ["#ucbStartDate", "#ucbWeeks", "#ucbTimeFrom", "#ucbTimeTo"].forEach((sel) => containerEl.querySelector(sel)?.addEventListener("change", drawPreview));
  containerEl.querySelectorAll(".ucb-day-cb").forEach((cb) => cb.addEventListener("change", drawPreview));
  drawPreview();

  containerEl.querySelector("#ucbSubmitBtn")?.addEventListener("click", async () => {
    const title = containerEl.querySelector("#ucbTitle").value.trim();
    const desc = containerEl.querySelector("#ucbDesc").value.trim();
    const whatsappGroupUrl = containerEl.querySelector("#ucbWaGroup")?.value.trim() || "";
    if (!title) return toast("اكتب عنوان الكورس أولاً");

    const finalMode = isTrainerOnly ? "online" : (modeSel?.value || "online");
    const isOfflineOrHybrid = finalMode === "offline" || finalMode === "hybrid";
    const city = containerEl.querySelector("#ucbCity")?.value.trim() || "";
    const location = containerEl.querySelector("#ucbLocation")?.value.trim() || "";

    if (isOfflineOrHybrid) {
      if (!location) return toast("أدخل عنوان ومكان قاعة التدريب الأوفلاين");
      if (!containerEl.querySelector("#ucbObserverConsent")?.checked) {
        return toast("يجب الموافقة على إقرار حضور مراقب الجودة من منصة آفاق ورفع صور المحاضرة الأوفلاين");
      }
    }

    const start = containerEl.querySelector("#ucbStartDate").value;
    const weeks = Number(containerEl.querySelector("#ucbWeeks").value || 2);
    const checkedDays = Array.from(containerEl.querySelectorAll(".ucb-day-cb:checked"));
    if (!checkedDays.length) return toast("اختر أيام المحاضرات في الأسبوع");

    const btn = containerEl.querySelector("#ucbSubmitBtn");
    btn.disabled = true;

    try {
      const uRef = doc(db, "users", user.uid);
      const uSnap = await getDoc(uRef);
      const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : currentBal);
      const reqDeposit = getDepositEGP();
      const isSuper = Boolean(window.AfaqRBAC?.getAccess?.()?.isSuper);

      if (!isSuper && reqDeposit > 0 && liveBal < reqDeposit) {
        const deficit = Math.max(1, reqDeposit - liveBal);
        toast(`رصيدك (${liveBal} ${cur}) غير كافٍ لسداد جدية الكورس (${reqDeposit} ${cur}) — جاري تحويلك لشحن المحفظة 💳`);
        btn.disabled = false;
        if (window.AfaqStep3?.openWalletWithPrefill) {
          window.AfaqStep3.openWalletWithPrefill(deficit, `جدية طرح كورس: ${title}`);
        } else {
          window.AfaqStep3?.openAccountWithTab?.("wallet");
        }
        return;
      }

      const dayIndices = checkedDays.map((c) => Number(c.value));
      const dayLabels = checkedDays.map((c) => c.dataset.label);
      const timeFrom = containerEl.querySelector("#ucbTimeFrom").value;
      const timeTo = containerEl.querySelector("#ucbTimeTo").value;
      const { schedule, endDate } = generateCourseSchedule(start, weeks, dayIndices, timeFrom, timeTo);
      const weeksSel = containerEl.querySelector("#ucbWeeks");
      const durationText = weeksSel.options[weeksSel.selectedIndex]?.text || `${weeks} أسابيع`;
      const priceEGP = Math.max(0, Number(containerEl.querySelector("#ucbPrice").value || 0));

      const paidDeposit = (!isSuper && reqDeposit > 0) ? reqDeposit : 0;
      if (paidDeposit > 0) {
        const newBal = liveBal - paidDeposit;
        await updateDoc(uRef, { balanceEGP: newBal });
        if (window.AfaqCore?.state?.userData) window.AfaqCore.state.userData.balanceEGP = newBal;
        window.AfaqCore?.refreshAccountUI?.();
      }

      const providerName = userData?.companyName?.ar || userData?.name || user.displayName || "مدرب آفاق";
      const trainerPhone = userData?.portfolio?.phone || userData?.phone || "";
      const locBi = { ar: location, en: location };
      const firstStartAtMs = schedule[0]?.startAtMs || parseCairoDateTimeMs(start, timeFrom);

      const docRef = await addDoc(collection(db, "home_posts"), {
        type: "course",
        category: "courses",
        approvalStatus: "pending",
        cancelled: false,
        isFull: false,
        title: { ar: title, en: title },
        body: { ar: desc || title, en: desc || title },
        duration: { ar: `${durationText} (${schedule.length} محاضرة)`, en: `${weeks} weeks (${schedule.length} lectures)` },
        priceEGP,
        deliveryMode: finalMode,
        whatsappGroupUrl,
        city: city || (finalMode === "online" ? "أونلاين" : "مصر"),
        location,
        trainingLocation: locBi,
        startDate: start,
        endDate,
        startAtMs: firstStartAtMs,
        weeks,
        days: dayLabels,
        timeFrom,
        timeTo,
        schedule,
        trainerId: user.uid,
        trainerEmail: user.email || "",
        trainerPhone,
        providerType: isCenter ? "center" : "trainer",
        providerName,
        providerDisplay: "",
        offlineObserverAgreed: isOfflineOrHybrid,
        brandingTermsAccepted: true,
        depositPaidEGP: paidDeposit,
        depositRefunded: false,
        depositForfeited: false,
        fundsFrozen: false,
        payoutCompleted: false,
        brandingTermText: isOfflineOrHybrid
          ? "ملتزم بتعليق بنر آفاق + رفع صور وفيديوهات المحاضرة + السماح بحضور مراقب جودة من منصة آفاق."
          : "ملتزم بمتابعة المتدربين عبر جروب واتساب الكورس الخاص بإشراف منصة آفاق.",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });

      if (paidDeposit > 0) {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "course_deposit",
          userId: user.uid,
          userEmail: user.email || "",
          userName: providerName,
          courseId: docRef.id,
          courseTitle: title,
          amountEGP: paidDeposit,
          status: "approved",
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        }).catch(() => {});
      }

      await addDoc(collection(db, "notifications"), {
        userId: "ADMIN",
        type: "trainer_course_pending",
        titleAr: `🎓 كورس جديد بانتظار اعتمادك (${finalMode === "offline" ? "أوفلاين" : finalMode === "hybrid" ? "هجين" : "أونلاين"})`,
        titleEn: `New Course Pending Approval`,
        bodyAr: `${providerName} رفع كورس «${title}» (${schedule.length} محاضرة)${paidDeposit > 0 ? ` — تم تحصيل جدية ${paidDeposit} ${cur}` : ""}.`,
        bodyEn: `${providerName} submitted "${title}".`,
        route: { tab: "account", subTab: "admin", adminTab: "courses" },
        read: false,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      }).catch(() => {});

      containerEl.querySelector("#ucbTitle").value = "";
      containerEl.querySelector("#ucbDesc").value = "";
      if (containerEl.querySelector("#ucbWaGroup")) containerEl.querySelector("#ucbWaGroup").value = "";
      toast("تم تحصيل الجدية وإرسال الكورس والجدول لإدارة آفاق للاعتماد ✅");
      if (typeof onSubmitted === "function") onSubmitted();
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
}

// ===== 2. شات الدعم الفني المباشر والاستفسار + جروبات واتساب الكورسات + إشعارات جرس =====
function cleanupChatListener() {
  if (activeChatUnsub) { try { activeChatUnsub(); } catch (_) {} activeChatUnsub = null; }
}
function cleanupInboxListeners() {
  if (supportInboxUnsub) { try { supportInboxUnsub(); } catch (_) {} supportInboxUnsub = null; }
  if (mySupportDocUnsub) { try { mySupportDocUnsub(); } catch (_) {} mySupportDocUnsub = null; }
}

async function renderInAppChatHub(user) {
  const chatTab = document.getElementById("tab-chat");
  if (!chatTab) return;

  cleanupInboxListeners();
  let hub = document.getElementById("afaqProChatHub");
  if (!user) {
    hub?.remove();
    return;
  }

  isMountingChatHub = true;
  try {
    if (!hub) {
      hub = document.createElement("div");
      hub.id = "afaqProChatHub";
      chatTab.prepend(hub);
    }

    const access = window.AfaqRBAC ? await window.AfaqRBAC.refresh(user) : { isSuper: false, isStaff: false, perms: [] };
    const isSupportStaff = access.isSuper || access.perms.includes("support_chat");

    const chatsSnap = await getDocs(query(collection(db, "chats"), where("participants", "array-contains", user.uid))).catch(() => null);
    const courseGroups = chatsSnap
      ? chatsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((c) => c.isCourseGroup)
      : [];

    // جلب روابط جروبات الواتساب للكورسات المشترك فيها المستخدم
    const courseWaButtons = [];
    for (const g of courseGroups) {
      let waLink = g.whatsappGroupUrl || "";
      if (!waLink && g.courseId) {
        const cSnap = await getDoc(doc(db, "home_posts", g.courseId)).catch(() => null);
        if (cSnap?.exists()) waLink = cSnap.data()?.whatsappGroupUrl || "";
      }
      courseWaButtons.push({
        courseId: g.courseId || "",
        courseTitle: g.courseTitle || "كورس آفاق",
        waLink
      });
    }

    hub.innerHTML = `
      <div class="card" style="border:1.5px solid #0B1F3A;margin-bottom:12px">
        <div style="font-weight:800;font-size:14.5px;color:#0B1F3A;margin-bottom:8px">💬 شات الدعم الفني والاستفسار وجروبات الكورسات</div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" id="chatOpenLiveSupportBtn" class="btn-primary btn-sm">
            🎧 تواصل مع الدعم الفني الآن <span id="mySupportUnreadPill" style="display:none;background:#DC2626;color:#fff;padding:1px 6px;border-radius:999px;font-size:10px;margin-inline-start:4px">رد جديد</span>
          </button>
          <button type="button" id="chatOpenAiSupportBtn" class="btn-outline btn-sm">🤖 مساعد آفاق AI</button>
        </div>

        ${courseWaButtons.length ? `
          <div style="font-size:12px;font-weight:800;color:#065F46;margin-bottom:5px">🟢 جروبات واتساب كورساتك المعتمدة:</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
            ${courseWaButtons.map((g) => g.waLink ? `
              <a href="${esc(g.waLink)}" target="_blank" rel="noopener" class="btn-sm" style="background:#16A34A;color:#fff;text-decoration:none;border-radius:8px;padding:5px 10px;font-weight:800;display:inline-flex;align-items:center;gap:4px">
                🟢 جروب واتساب: ${esc(g.courseTitle)}
              </a>
            ` : `
              <button type="button" class="btn-outline btn-sm" data-ask-wa-group="${esc(g.courseTitle)}">
                ⏳ جروب واتساب: ${esc(g.courseTitle)} (قيد الإضافة — استفسر)
              </button>
            `).join("")}
          </div>
        ` : ""}

        ${isSupportStaff ? `
          <div style="border-top:1px dashed #CBD5E1;padding-top:8px;margin-top:6px">
            <div style="font-size:12.5px;font-weight:800;color:#B91C1C;margin-bottom:6px">🛡️ محادثات العملاء مع الدعم الفني (تحديث لحظي):</div>
            <div id="adminSupportInboxList" style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto">
              <div class="muted-sm">جاري تحميل محادثات العملاء...</div>
            </div>
          </div>
        ` : ""}

        <div id="afaqActiveChatBox"></div>
      </div>
    `;

    hub.querySelector("#chatOpenLiveSupportBtn")?.addEventListener("click", () => {
      openSupportChatThread(user.uid, currentUserDoc?.name || user.displayName || "دعم آفاق");
    });
    hub.querySelector("#chatOpenAiSupportBtn")?.addEventListener("click", () => {
      window.AfaqUX?.openAiSupport();
    });

    hub.querySelectorAll("[data-ask-wa-group]").forEach((b) => {
      b.addEventListener("click", () => {
        openSupportChatThread(user.uid, currentUserDoc?.name || user.displayName || "دعم آفاق", false, `طلب رابط جروب الواتساب لكورس: ${b.dataset.askWaGroup}`);
      });
    });

    mySupportDocUnsub = onSnapshot(doc(db, "support_chats", user.uid), (s) => {
      const pill = hub.querySelector("#mySupportUnreadPill");
      if (!pill) return;
      pill.style.display = s.exists() && s.data().unreadByUser ? "inline-block" : "none";
    }, () => {});

    if (isSupportStaff) {
      supportInboxUnsub = onSnapshot(collection(db, "support_chats"), (snap) => {
        const listEl = hub.querySelector("#adminSupportInboxList");
        if (!listEl) return;
        const threads = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.unreadByAdmin ? 1 : 0) - (a.unreadByAdmin ? 1 : 0) || toMs(b.updatedAt) - toMs(a.updatedAt));

        if (!threads.length) {
          listEl.innerHTML = `<div class="muted-sm">لا توجد محادثات دعم فني من العملاء بعد.</div>`;
          return;
        }
        listEl.innerHTML = threads.slice(0, 30).map((th) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 9px;border-radius:10px;border:1.5px solid ${th.unreadByAdmin ? "#EF4444" : "#E2E8F0"};background:${th.unreadByAdmin ? "#FEF2F2" : "#F8FAFC"}">
            <button type="button" data-admin-support-uid="${esc(th.id)}" data-admin-support-name="${esc(th.userName || th.userEmail || "عميل آفاق")}"
              style="text-align:start;flex:1;min-width:0;background:none;border:none;cursor:pointer;font-family:inherit;padding:0">
              <div style="font-weight:800;font-size:12.5px;color:#0B1F3A">${th.unreadByAdmin ? "🔴 " : "👤 "}${esc(th.userName || th.userEmail || "عميل آفاق")}</div>
              <div style="font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(th.lastMessage || "محادثة دعم فني")}</div>
            </button>
            <div style="display:flex;gap:4px;flex-shrink:0">
              <button type="button" class="btn-outline btn-xs" data-inspect-sup-uid="${esc(th.id)}" data-inspect-sup-name="${esc(th.userName || th.userEmail || "عميل")}" style="padding:3px 7px;font-size:10.5px">👤 بروفايل</button>
              <button type="button" class="btn-primary btn-xs" data-admin-support-uid="${esc(th.id)}" data-admin-support-name="${esc(th.userName || th.userEmail || "عميل آفاق")}" style="padding:3px 8px;font-size:10.5px">رد ←</button>
            </div>
          </div>
        `).join("");

        listEl.querySelectorAll("[data-admin-support-uid]").forEach((b) => {
          b.addEventListener("click", () => openSupportChatThread(b.dataset.adminSupportUid, b.dataset.adminSupportName));
        });
        listEl.querySelectorAll("[data-inspect-sup-uid]").forEach((b) => {
          b.addEventListener("click", () => window.AfaqStep3?.openUserProfileInspectModal?.(b.dataset.inspectSupUid, b.dataset.inspectSupName));
        });
      }, () => {});
    }

    if (activeOpenThread?.type === "support") {
      openSupportChatThread(activeOpenThread.id, activeOpenThread.title, true, activeOpenThread.prefill || "");
    }
  } finally {
    setTimeout(() => { isMountingChatHub = false; }, 100);
  }
}

export async function openSupportChatThread(targetUid, titleName = "الدعم الفني المباشر — آفاق", silentSwitch = false, prefillTopic = "") {
  const user = auth.currentUser;
  if (!user) {
    toast("يرجى تسجيل الدخول لفتح شات الدعم الفني");
    document.getElementById("btnAuthHeader")?.click();
    return;
  }

  const uid = targetUid || user.uid;
  activeOpenThread = { type: "support", id: uid, title: titleName, prefill: prefillTopic || "" };

  if (!silentSwitch) {
    document.querySelector('.bottom-nav .nav-item[data-tab="chat"]')?.click();
  }
  if (!document.getElementById("afaqProChatHub")) {
    await renderInAppChatHub(user);
  }
  const box = document.getElementById("afaqActiveChatBox");
  if (!box) return;

  cleanupChatListener();
  const isStaffReply = uid !== user.uid;
  let pendingImg = "";

  updateDoc(doc(db, "support_chats", uid), isStaffReply ? { unreadByAdmin: false } : { unreadByUser: false }).catch(() => {});

  box.innerHTML = `
    <div style="border:1.5px solid #1E3A8A;border-radius:14px;overflow:hidden;margin-top:10px;background:#F8FAFC">
      <div style="background:linear-gradient(135deg,#0B1F3A,#163A6B);color:#fff;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:6px">
        <div>
          <strong style="font-size:13.5px">🎧 ${isStaffReply ? `تواصل مع العميل: ${esc(titleName)}` : "شات الدعم الفني والاستفسار — منصة آفاق"}</strong>
          <div style="font-size:11px;color:#CBD5E1">${isStaffReply ? "ردك يصل فوراً للعميل مع إشعار جرس" : "رد مباشر من فريق خدمة عملاء وإدارة آفاق"}</div>
        </div>
        <div style="display:flex;gap:5px;align-items:center">
          ${isStaffReply ? `<button type="button" id="inspectOpenChatUserBtn" class="btn-gold btn-sm" style="padding:3px 8px;font-size:11px">👤 بروفايل</button>` : ""}
          <button type="button" id="closeActiveSupportChat" class="btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,0.3);padding:3px 8px">✕</button>
        </div>
      </div>
      ${prefillTopic && !isStaffReply ? `
        <div style="background:#EFF6FF;border-bottom:1px solid #BFDBFE;padding:7px 10px;font-size:11.5px;color:#1E3A8A;font-weight:700">
          📌 موضوع الاستفسار: ${esc(prefillTopic)} — اضغط إرسال أو أضف سؤالك بالأسفل.
        </div>
      ` : ""}
      <div id="scMsgs" style="height:265px;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px"></div>
      <div id="scImgPreviewRow" style="display:none;padding:6px 10px;background:#EFF6FF;border-top:1px solid #BFDBFE;font-size:11.5px;color:#1E3A8A;justify-content:space-between;align-items:center">
        <span>📷 تم إرفاق صورة وجاهزة للإرسال</span>
        <button type="button" id="scClearImg" class="btn-outline btn-sm" style="padding:2px 7px;font-size:11px">إلغاء</button>
      </div>
      <form id="scForm" style="display:flex;gap:6px;padding:8px;background:#fff;border-top:1px solid #E2E8F0;align-items:center">
        <label class="btn-outline btn-sm" style="cursor:pointer;padding:7px 9px;margin:0" title="إرفاق صورة">📷<input type="file" id="scImgFile" accept="image/*" style="display:none" /></label>
        <input type="text" id="scInput" class="input" style="margin:0;flex:1" value="${esc(prefillTopic ? `${prefillTopic} — ` : "")}" placeholder="${isStaffReply ? "اكتب ردك للعميل..." : "اكتب استفسارك للدعم الفني..."}" autocomplete="off" />
        <button type="submit" class="btn-primary btn-sm">إرسال</button>
      </form>
    </div>
  `;

  box.querySelector("#inspectOpenChatUserBtn")?.addEventListener("click", () => {
    window.AfaqStep3?.openUserProfileInspectModal?.(uid, titleName);
  });

  box.querySelector("#closeActiveSupportChat")?.addEventListener("click", () => {
    cleanupChatListener();
    activeOpenThread = null;
    box.innerHTML = "";
  });

  box.querySelector("#scImgFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    pendingImg = await compressImg(f, 850, 0.72);
    const r = box.querySelector("#scImgPreviewRow");
    if (r) r.style.display = "flex";
    e.target.value = "";
  });

  box.querySelector("#scClearImg")?.addEventListener("click", () => {
    pendingImg = "";
    const r = box.querySelector("#scImgPreviewRow");
    if (r) r.style.display = "none";
  });

  const threadRef = doc(db, "support_chats", uid);
  const msgsCol = collection(db, "support_chats", uid, "messages");

  activeChatUnsub = onSnapshot(query(msgsCol, orderBy("createdAt", "asc")), (snap) => {
    const list = box.querySelector("#scMsgs");
    if (!list) return;
    if (snap.empty) {
      list.innerHTML = `<div style="text-align:center;color:#64748B;font-size:12px;margin:auto">أهلاً بك في شات الدعم الفني المباشر! اكتب رسالتك أو أرفق صورة وسنتواصل معك هنا فوراً.</div>`;
      return;
    }
    list.innerHTML = snap.docs.map((d) => {
      const m = d.data();
      const mine = m.uid === user.uid;
      return `
        <div style="align-self:${mine ? "flex-end" : "flex-start"};max-width:86%;background:${mine ? "#0B1F3A" : "#FFFFFF"};color:${mine ? "#fff" : "#0F172A"};border:1px solid ${mine ? "#0B1F3A" : "#E2E8F0"};padding:8px 11px;border-radius:12px;font-size:12.5px;line-height:1.55">
          <div style="font-size:10.5px;opacity:0.78;margin-bottom:3px"><strong>${esc(m.name || "")}</strong> • ${fmtTime(m.createdAt)}</div>
          ${m.text ? `<div style="white-space:pre-line">${esc(m.text)}</div>` : ""}
          ${m.imageData ? `<img src="${esc(m.imageData)}" data-sc-zoom="${esc(m.imageData)}" style="max-width:100%;max-height:190px;border-radius:9px;margin-top:6px;cursor:pointer;display:block" />` : ""}
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-sc-zoom]").forEach((im) => {
      im.addEventListener("click", () => showZoomImg("مرفق شات الدعم", im.dataset.scZoom));
    });
    list.scrollTop = list.scrollHeight;
  });

  box.querySelector("#scForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = box.querySelector("#scInput");
    const text = inp.value.trim();
    if (!text && !pendingImg) return;
    const imgToSend = pendingImg;
    inp.value = "";
    pendingImg = "";
    if (activeOpenThread) activeOpenThread.prefill = "";
    const r = box.querySelector("#scImgPreviewRow");
    if (r) r.style.display = "none";

    const senderDisplay = currentUserDoc?.name || user.displayName || (user.email ? user.email.split("@")[0] : "عضو آفاق");

    if (isStaffReply) {
      await setDoc(threadRef, {
        uid, lastMessage: text || "📷 صورة مرفقة", lastSender: "staff",
        unreadByUser: true, unreadByAdmin: false, updatedAt: serverTimestamp()
      }, { merge: true });

      window.AfaqCore?.sendNotification?.({
        userId: uid,
        type: "support_chat_message",
        titleAr: "🎧 رد جديد من دعم منصة آفاق",
        titleEn: "New Reply from Afaq Support",
        bodyAr: (text || "📷 أرسل فريق الدعم صورة مرفقة").slice(0, 120),
        bodyEn: (text || "📷 Support sent an image").slice(0, 120),
        route: { tab: "chat", supportUid: uid, supportName: "دعم وإدارة آفاق" }
      });
    } else {
      await setDoc(threadRef, {
        uid, userName: senderDisplay, userEmail: user.email || "",
        lastMessage: text || "📷 صورة مرفقة", lastSender: "user",
        unreadByAdmin: true, unreadByUser: false, updatedAt: serverTimestamp()
      }, { merge: true });

      window.AfaqCore?.sendNotification?.({
        userId: "ADMIN",
        type: "support_chat_message",
        titleAr: `🎧 رسالة دعم فني من ${senderDisplay}`,
        titleEn: `Support message from ${senderDisplay}`,
        bodyAr: (text || "📷 صورة مرفقة").slice(0, 120),
        bodyEn: (text || "📷 Image attached").slice(0, 120),
        route: { tab: "chat", supportUid: uid, supportName: senderDisplay }
      });
    }

    await addDoc(msgsCol, {
      uid: user.uid,
      name: isStaffReply ? "🛡️ دعم وإدارة آفاق" : senderDisplay,
      isStaff: isStaffReply,
      text,
      imageData: imgToSend,
      createdAt: serverTimestamp()
    });
  });

  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  if (prefillTopic) box.querySelector("#scInput")?.focus();
}

function attachSupportChatChipToAi() {
  const chips = document.getElementById("afaqAiChips");
  if (!chips || document.getElementById("afaqAiDirectChatChip")) return;
  const btn = document.createElement("button");
  btn.id = "afaqAiDirectChatChip";
  btn.type = "button";
  btn.className = "afaq-ai-chip";
  btn.style.cssText = "background:#0B1F3A;color:#fff;border-color:#0B1F3A";
  btn.textContent = "💬 شات الدعم داخل التطبيق";
  btn.addEventListener("click", () => {
    document.getElementById("afaqAiDrawer")?.classList.remove("open");
    openSupportChatThread(auth.currentUser?.uid || "");
  });
  chips.prepend(btn);
}

onAuthStateChanged(auth, async (user) => {
  installIntegrationGuards();
  attachSupportChatChipToAi();
  if (user) {
    const uSnap = await getDoc(doc(db, "users", user.uid)).catch(() => null);
    currentUserDoc = uSnap?.exists() ? { id: user.uid, ...uSnap.data() } : { id: user.uid, name: user.displayName || "" };
  } else {
    currentUserDoc = null;
  }
  await renderInAppChatHub(user);
});

window.AfaqStudios = {
  renderCourseBuilder: renderUnifiedCourseBuilder,
  openSupportChatThread,
  generateCourseSchedule,
  parseCairoDateTimeMs
};
