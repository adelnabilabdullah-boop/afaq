/* ===== Afaq PRO Studios + Real-Time In-App Support Chat + Course Group Chat + Auto-Preservation Guard ===== */
import { db, auth, SUPER_ADMIN_EMAIL } from "../config/firebase.js";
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

const ENTITY_BUSINESS_ROLES = ["agency", "tourism", "company", "service"];
const TRAINER_ROLES = ["trainer", "center"];

let activeChatUnsub = null;
let supportInboxUnsub = null;
let mySupportDocUnsub = null;
let currentUserDoc = null;
let activeOpenThread = null; // { type: 'support' | 'course', id, title }
let isMountingChatHub = false;
let isMountingStudio = false;
let guardsInstalled = false;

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
  clearTimeout(window.__studioToast);
  window.__studioToast = setTimeout(() => el.classList.add("hidden"), 2500);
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

function generateSchedule(startDateStr, weeks, selectedDayIndices, timeFrom, timeTo) {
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
      schedule.push({
        number: num,
        title: `المحاضرة ${num} (${dayObj ? dayObj.label : ""})`,
        date: iso,
        dayName: dayObj ? dayObj.label : "",
        timeFrom: timeFrom || "20:00",
        timeTo: timeTo || "22:00",
        status: "scheduled"
      });
    }
  }
  const endDate = schedule.length ? schedule[schedule.length - 1].date : startDateStr;
  return { schedule, endDate };
}

// ===== حارس الترابط مع الملفات القديمة (يمنع مسح شات الدعم أو الاستوديو + يغلق الكاميرا مع زر الرجوع) =====
function installIntegrationGuards() {
  if (guardsInstalled) return;
  guardsInstalled = true;

  // 1) إغلاق اللايت بوكس عند الضغط على X أو الخلفية
  const lb = document.getElementById("afaqLightboxModal");
  if (lb) {
    lb.querySelector(".close-modal")?.addEventListener("click", () => lb.classList.add("hidden"));
    lb.addEventListener("click", (e) => {
      if (e.target === lb) lb.classList.add("hidden");
    });
  }

  // 2) مراقبة قاعة اللايف: لو أُغلقت بزر الرجوع في أندرويد نقفل الكاميرا والاتصال فوراً
  const liveModal = document.getElementById("liveClassroomModal");
  if (liveModal) {
    new MutationObserver(() => {
      const shell = document.getElementById("liveClassroomShell");
      if (liveModal.classList.contains("hidden") && shell && shell.innerHTML.trim() !== "") {
        window.AfaqLiveRoom?.closeLiveClassroom();
      }
    }).observe(liveModal, { attributes: true, attributeFilter: ["class"] });
  }

  // 3) حماية شات الدعم وجروبات الكورسات داخل #tab-chat لو app.js أعاد رسم التبويب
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

  // 4) حماية استوديو المكاتب/المدربين داخل #step3AccountExtra لو step3.js أعاد رسمه
  const accExtra = document.getElementById("step3AccountExtra");
  if (accExtra) {
    let accRemountTimer = null;
    new MutationObserver(() => {
      if (isMountingStudio || !auth.currentUser) return;
      if (!document.getElementById("afaqProStudioMount")) {
        clearTimeout(accRemountTimer);
        accRemountTimer = setTimeout(() => renderAccountStudio(auth.currentUser), 120);
      }
    }).observe(accExtra, { childList: true });
  }

  // 5) إعادة فحص خفيفة عند الضغط على تبويب الدردشة أو حسابي في الشريط السفلي
  document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      if (!auth.currentUser) return;
      if (tab === "chat") {
        setTimeout(() => {
          if (!document.getElementById("afaqProChatHub")) renderInAppChatHub(auth.currentUser);
        }, 120);
      } else if (tab === "account") {
        setTimeout(() => {
          if (!document.getElementById("afaqProStudioMount")) renderAccountStudio(auth.currentUser);
        }, 150);
      }
    });
  });
}

// ===== 1. استوديو مخصص في تبويب «حسابي» حسب نوع الحساب =====
async function renderAccountStudio(user) {
  const host = document.getElementById("step3AccountExtra");
  if (!host) return;

  let studioBox = document.getElementById("afaqProStudioMount");
  if (!user) {
    studioBox?.remove();
    return;
  }

  isMountingStudio = true;
  try {
    if (!studioBox) {
      studioBox = document.createElement("div");
      studioBox.id = "afaqProStudioMount";
      host.prepend(studioBox);
    }

    const uSnap = await getDoc(doc(db, "users", user.uid)).catch(() => null);
    const uData = uSnap?.exists() ? uSnap.data() : { name: user.displayName || "", role: "seeker" };
    currentUserDoc = { id: user.uid, ...uData };
    const role = uData.role || "seeker";

    if (ENTITY_BUSINESS_ROLES.includes(role)) {
      renderBusinessPageStudio(studioBox, user, uData);
    } else if (TRAINER_ROLES.includes(role)) {
      renderTrainerAcademyStudio(studioBox, user, uData);
    } else {
      await renderSeekerProHub(studioBox, user, uData);
    }
  } finally {
    setTimeout(() => { isMountingStudio = false; }, 100);
  }
}

// أ) استوديو مكاتب إلحاق العمالة والسياحة والشركات وخدمات السفر
function renderBusinessPageStudio(box, user, uData) {
  let coverData = uData.coverData || "";
  let logoData = uData.logoData || "";

  box.innerHTML = `
    <div class="card" style="border:1.5px solid #0B1F3A;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <div style="font-weight:800;font-size:15px;color:#0B1F3A">🏢 استوديو صفحتك الرسمية (نظام فيسبوك)</div>
          <div class="muted-sm">جهّز غلاف ولوجو وخدمات مكتبك وانشر منشوراتك وعروضك على صفحتك مباشرة.</div>
        </div>
        <button type="button" id="stOpenMyFbPage" class="btn-primary btn-sm">🚀 فتح صفحتي والنشر الآن</button>
      </div>

      <div class="pro-studio-cover" id="stCoverPrev" style="${coverData ? `background-image:url('${esc(coverData)}');color:#fff;text-shadow:0 1px 4px #000` : ""}">
        ${coverData ? "غلاف الصفحة محمّل ✅" : "صورة غلاف الصفحة (Cover) — اضغط الزر بالأسفل للرفع"}
      </div>

      <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <label class="btn-outline btn-sm" style="cursor:pointer;flex:1;text-align:center">🖼️ رفع صورة الغلاف (Cover)<input type="file" id="stCoverFile" accept="image/*" style="display:none" /></label>
        <label class="btn-outline btn-sm" style="cursor:pointer;flex:1;text-align:center">🏷️ رفع لوجو المكتب/الشركة<input type="file" id="stLogoFile" accept="image/*" style="display:none" /></label>
      </div>

      <input type="text" id="stEntName" class="input" value="${esc(uData.name || user.displayName || "")}" placeholder="الاسم الرسمي للمكتب أو الشركة" />
      <input type="text" id="stEntTagline" class="input" value="${esc(uData.tagline || "")}" placeholder="شعار مختصر جذاب (مثلاً: ترخيص وزارة العمل رقم ... خبرة 12 عاماً)" />
      <textarea id="stEntBio" class="input" rows="2" placeholder="نبذة رسمية عن المكتب وخدماته...">${esc(uData.bio || "")}</textarea>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <input type="text" id="stEntCity" class="input" value="${esc(uData.city || "")}" placeholder="المحافظة / المدينة" />
        <input type="text" id="stEntLic" class="input" value="${esc(uData.licenseNumber || "")}" placeholder="رقم الترخيص / السجل" />
      </div>
      <input type="text" id="stEntAddr" class="input" value="${esc(uData.address || "")}" placeholder="العنوان التفصيلي للمقر" />
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <input type="tel" id="stEntPhone" class="input" value="${esc(uData.phone || "")}" placeholder="رقم الهاتف" />
        <input type="tel" id="stEntWa" class="input" value="${esc(uData.whatsapp || "")}" placeholder="واتساب (مع كود الدولة مثلاً 2010...)" />
      </div>
      <input type="text" id="stEntHours" class="input" value="${esc(uData.workingHours || "")}" placeholder="مواعيد العمل (مثلاً: السبت - الخميس، 10 ص إلى 6 م)" />
      <input type="text" id="stEntServices" class="input" value="${esc((uData.services || []).join("، "))}" placeholder="الخدمات (افصل بفاصلة: عقود عمل، تأشيرات عمرة، حجز طيران)" />
      <input type="text" id="stEntCountries" class="input" value="${esc((uData.countries || []).join("، "))}" placeholder="الدول المتاحة (افصل بفاصلة: السعودية، الإمارات، الكويت)" />

      <button type="button" id="stSaveBusinessBtn" class="btn-primary full-width">حفظ بيانات الصفحة الرسمية ✅</button>
    </div>

    ${buildAfaqRequestCardHtml("طلب توفير عمالة / نشر إعلان باسم آفاق")}
  `;

  box.querySelector("#stOpenMyFbPage")?.addEventListener("click", () => window.AfaqProHome?.openEntityPage(user.uid));
  box.querySelector("#stCoverFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    coverData = await compressImg(f, 950, 0.72);
    const p = box.querySelector("#stCoverPrev");
    p.style.backgroundImage = `url('${coverData}')`;
    p.style.color = "#fff";
    p.textContent = "تم تجهيز الغلاف — اضغط حفظ بالأسفل ✅";
  });
  box.querySelector("#stLogoFile")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    logoData = await compressImg(f, 360, 0.78);
    toast("تم تجهيز اللوجو — اضغط حفظ بالأسفل ✅");
  });

  box.querySelector("#stSaveBusinessBtn")?.addEventListener("click", async () => {
    const splitList = (v) => v.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    await setDoc(doc(db, "users", user.uid), {
      name: box.querySelector("#stEntName").value.trim() || uData.name || "جهة رسمية",
      tagline: box.querySelector("#stEntTagline").value.trim(),
      bio: box.querySelector("#stEntBio").value.trim(),
      city: box.querySelector("#stEntCity").value.trim(),
      licenseNumber: box.querySelector("#stEntLic").value.trim(),
      address: box.querySelector("#stEntAddr").value.trim(),
      phone: box.querySelector("#stEntPhone").value.trim(),
      whatsapp: box.querySelector("#stEntWa").value.trim(),
      workingHours: box.querySelector("#stEntHours").value.trim(),
      services: splitList(box.querySelector("#stEntServices").value),
      countries: splitList(box.querySelector("#stEntCountries").value),
      coverData,
      logoData,
      updatedAt: serverTimestamp()
    }, { merge: true });
    toast("تم حفظ وتحديث صفحتك الرسمية بنجاح ✅");
    window.AfaqProHome?.refreshHomeWidgets();
  });

  bindAfaqRequestForm(box, user, uData);
}

// ب) استوديو المدربين ومراكز التدريب والأكاديميات (مع وضع تجريبي معزول تماماً + جدول المحاضرات التلقائي)
function renderTrainerAcademyStudio(box, user, uData) {
  let coverData = uData.coverData || "";
  let logoData = uData.logoData || "";

  box.innerHTML = `
    <div class="card" style="border:1.5px solid #5B21B6;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <div style="font-weight:800;font-size:15px;color:#0B1F3A">🎓 استوديو المدرب والأكاديمية</div>
          <div class="muted-sm">أدر صفحتك التدريبية، جرّب قاعة البث قبل المحاضرة، وأضف كورساتك بجدول مواعيد كامل.</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" id="trOpenPageBtn" class="btn-outline btn-sm">📄 صفحتي الرسمية</button>
          <button type="button" id="trTestBroadcastBtn" class="btn-primary btn-sm" style="background:#7C3AED">🧪 تجربة البث والبرزنتيشن (وضع تجريبي)</button>
        </div>
      </div>

      <div style="background:#F5F3FF;border:1px solid #DDD6FE;border-radius:11px;padding:9px;font-size:12px;color:#4C1D95;margin-bottom:10px">
        💡 <strong>الوضع التجريبي للبث:</strong> قاعة خاصة بيك لوحدك (معزولة تماماً عن الطلاب) لتجربة الكاميرا، المايك، مشاركة الشاشة، وتقليب شرائح الـ Presentation قبل ميعاد المحاضرة الرسمي.
      </div>

      <details style="margin-bottom:10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:10px">
        <summary style="cursor:pointer;font-weight:800;color:#0B1F3A">⚙️ إعدادات بروفايل المدرب / الأكاديمية (غلاف ولوجو واعتمادات)</summary>
        <div style="margin-top:10px">
          <div style="display:flex;gap:7px;margin-bottom:8px">
            <label class="btn-outline btn-sm" style="flex:1;text-align:center;cursor:pointer">🖼️ غلاف الأكاديمية<input type="file" id="trCoverFile" accept="image/*" style="display:none" /></label>
            <label class="btn-outline btn-sm" style="flex:1;text-align:center;cursor:pointer">🏷️ لوجو / صورة المدرب<input type="file" id="trLogoFile" accept="image/*" style="display:none" /></label>
          </div>
          <input type="text" id="trName" class="input" value="${esc(uData.name || user.displayName || "")}" placeholder="اسم المدرب أو الأكاديمية" />
          <input type="text" id="trTagline" class="input" value="${esc(uData.tagline || "")}" placeholder="اللقب التدريبي / التخصص" />
          <textarea id="trBio" class="input" rows="2" placeholder="نبذة عن الخبرات والاعتمادات...">${esc(uData.bio || "")}</textarea>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <input type="text" id="trCity" class="input" value="${esc(uData.city || "")}" placeholder="المدينة / مقر القاعات" />
            <input type="tel" id="trWa" class="input" value="${esc(uData.whatsapp || "")}" placeholder="واتساب للتواصل" />
          </div>
          <input type="text" id="trServices" class="input" value="${esc((uData.services || []).join("، "))}" placeholder="التخصصات والاعتمادات (افصل بفاصلة)" />
          <button type="button" id="trSaveProfileBtn" class="btn-primary btn-sm full-width">حفظ بروفايل المدرب/الأكاديمية ✅</button>
        </div>
      </details>

      <div style="border-top:1.5px solid #E2E8F0;padding-top:12px">
        <div style="font-weight:800;font-size:14px;color:#0B1F3A;margin-bottom:8px">➕ إضافة كورس جديد بجدول محاضرات (يرسل للاعتماد باسم آفاق)</div>
        <input type="text" id="crTitle" class="input" placeholder="عنوان الكورس" />
        <textarea id="crDesc" class="input" rows="2" placeholder="محاور الكورس ومخرجات التدريب..."></textarea>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <input type="number" id="crPrice" class="input" placeholder="سعر الكورس (ج.م) — 0 للمجاني" />
          <select id="crMode" class="select-input">
            <option value="online">🎥 أونلاين (قاعة آفاق اللايف)</option>
            <option value="offline">📍 أوفلاين (حضوري في المقر)</option>
            <option value="hybrid">🔄 هجين (أونلاين + حضوري)</option>
          </select>
        </div>

        <input type="text" id="crLocation" class="input hidden" placeholder="عنوان ومكان انعقاد الكورس (للحضوري / الهجين)" />

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <div>
            <label class="muted-sm">تاريخ بداية الكورس</label>
            <input type="date" id="crStartDate" class="input" value="${new Date().toISOString().slice(0, 10)}" />
          </div>
          <div>
            <label class="muted-sm">مدة الكورس</label>
            <select id="crWeeks" class="select-input">
              <option value="1">أسبوع واحد</option>
              <option value="2" selected>أسبوعين</option>
              <option value="3">3 أسابيع</option>
              <option value="4">شهر (4 أسابيع)</option>
              <option value="6">6 أسابيع</option>
              <option value="8">شهران (8 أسابيع)</option>
            </select>
          </div>
        </div>

        <div style="font-size:12px;font-weight:800;color:#0B1F3A;margin:6px 0 4px">اختر أيام المحاضرات في الأسبوع:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px" id="crDaysWrap">
          ${DAY_LIST.map((d) => `
            <label style="display:inline-flex;align-items:center;gap:4px;background:#F1F5F9;padding:5px 9px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer">
              <input type="checkbox" class="cr-day-cb" value="${d.idx}" data-label="${d.label}" ${d.idx === 6 || d.idx === 1 ? "checked" : ""} />
              <span>${d.label}</span>
            </label>
          `).join("")}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <div>
            <label class="muted-sm">من الساعة</label>
            <input type="time" id="crTimeFrom" class="input" value="20:00" />
          </div>
          <div>
            <label class="muted-sm">إلى الساعة</label>
            <input type="time" id="crTimeTo" class="input" value="22:00" />
          </div>
        </div>

        <div id="crSchedulePreview" style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:8px;font-size:12px;color:#1E3A8A;margin-bottom:8px"></div>
        <button type="button" id="crSubmitBtn" class="btn-primary full-width">إرسال الكورس والجدول للاعتماد باسم آفاق 🚀</button>
      </div>
    </div>
  `;

  function updateSchedPreview() {
    const start = box.querySelector("#crStartDate").value;
    const weeks = Number(box.querySelector("#crWeeks").value || 2);
    const days = Array.from(box.querySelectorAll(".cr-day-cb:checked")).map((c) => Number(c.value));
    const tf = box.querySelector("#crTimeFrom").value;
    const tt = box.querySelector("#crTimeTo").value;
    const { schedule, endDate } = generateSchedule(start, weeks, days, tf, tt);
    const prev = box.querySelector("#crSchedulePreview");
    if (!schedule.length) {
      prev.innerHTML = "⚠️ اختر يوماً واحداً على الأقل في الأسبوع لتوليد جدول المحاضرات.";
      return;
    }
    prev.innerHTML = `
      <strong>📅 جدول المحاضرات المُولّد تلقائياً (${schedule.length} محاضرة — حتى ${esc(endDate)}):</strong><br/>
      ${schedule.slice(0, 6).map((l) => `• ${esc(l.title)}: ${esc(l.date)} (${esc(l.timeFrom)} - ${esc(l.timeTo)})`).join("<br/>")}
      ${schedule.length > 6 ? `<br/>... وعدد ${schedule.length - 6} محاضرات أخرى.` : ""}
    `;
  }

  box.querySelector("#crMode")?.addEventListener("change", (e) => {
    box.querySelector("#crLocation")?.classList.toggle("hidden", e.target.value === "online");
  });
  ["#crStartDate", "#crWeeks", "#crTimeFrom", "#crTimeTo"].forEach((sel) => {
    box.querySelector(sel)?.addEventListener("change", updateSchedPreview);
  });
  box.querySelectorAll(".cr-day-cb").forEach((cb) => cb.addEventListener("change", updateSchedPreview));
  updateSchedPreview();

  box.querySelector("#trOpenPageBtn")?.addEventListener("click", () => window.AfaqProHome?.openEntityPage(user.uid));

  // تشغيل الوضع التجريبي المعزول تماماً عن الطلاب
  box.querySelector("#trTestBroadcastBtn")?.addEventListener("click", async () => {
    const testId = `test_rehearsal_${user.uid}`;
    const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
    toast("جاري فتح قاعة البث التجريبية الخاصة بك... 🧪");
    await setDoc(doc(db, "live_sessions", testId), { status: "test" }, { merge: true }).catch(() => {});
    await mod.launchCourseLiveSession({
      sessionId: testId,
      courseId: "test_mode",
      courseTitle: "🧪 وضع تجريبي للبث (خاص بالمدرب)",
      lectureTitle: "اختبار الكاميرا والمايك والبرزنتيشن — لا يظهر للطلاب",
      lectureNumber: 0,
      scheduledDate: new Date().toISOString().slice(0, 10),
      status: "test"
    });
    // إخفاء زر التحويل للايف العام داخل غرفة التجربة
    setTimeout(() => {
      const startLiveBtn = document.getElementById("lrStartLiveBtn");
      if (startLiveBtn) startLiveBtn.style.display = "none";
      const badge = document.getElementById("lrStatusBadge");
      if (badge) badge.textContent = "🧪 وضع تجريبي خاص";
    }, 350);
  });

  box.querySelector("#trCoverFile")?.addEventListener("change", async (e) => {
    if (e.target.files?.[0]) {
      coverData = await compressImg(e.target.files[0], 950, 0.72);
      toast("تم تجهيز غلاف الأكاديمية ✅");
    }
  });
  box.querySelector("#trLogoFile")?.addEventListener("change", async (e) => {
    if (e.target.files?.[0]) {
      logoData = await compressImg(e.target.files[0], 360, 0.78);
      toast("تم تجهيز اللوجو ✅");
    }
  });

  box.querySelector("#trSaveProfileBtn")?.addEventListener("click", async () => {
    const splitList = (v) => v.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    await setDoc(doc(db, "users", user.uid), {
      name: box.querySelector("#trName").value.trim() || uData.name || "مدرب معتمد",
      tagline: box.querySelector("#trTagline").value.trim(),
      bio: box.querySelector("#trBio").value.trim(),
      city: box.querySelector("#trCity").value.trim(),
      whatsapp: box.querySelector("#trWa").value.trim(),
      services: splitList(box.querySelector("#trServices").value),
      coverData,
      logoData,
      updatedAt: serverTimestamp()
    }, { merge: true });
    toast("تم حفظ بروفايل المدرب والأكاديمية ✅");
    window.AfaqProHome?.refreshHomeWidgets();
  });

  box.querySelector("#crSubmitBtn")?.addEventListener("click", async () => {
    const title = box.querySelector("#crTitle").value.trim();
    if (!title) return toast("اكتب عنوان الكورس أولاً");
    const start = box.querySelector("#crStartDate").value;
    const weeks = Number(box.querySelector("#crWeeks").value || 2);
    const checkedDays = Array.from(box.querySelectorAll(".cr-day-cb:checked"));
    if (!checkedDays.length) return toast("اختر أيام المحاضرات في الأسبوع");

    const dayIndices = checkedDays.map((c) => Number(c.value));
    const dayLabels = checkedDays.map((c) => c.dataset.label);
    const timeFrom = box.querySelector("#crTimeFrom").value;
    const timeTo = box.querySelector("#crTimeTo").value;
    const mode = box.querySelector("#crMode").value;
    const location = box.querySelector("#crLocation").value.trim();
    if (mode !== "online" && !location) return toast("أدخل عنوان ومكان الكورس الحضوري");

    const { schedule, endDate } = generateSchedule(start, weeks, dayIndices, timeFrom, timeTo);
    const durationSelect = box.querySelector("#crWeeks");
    const durationLabel = durationSelect.options[durationSelect.selectedIndex]?.text || `${weeks} أسابيع`;

    const cRef = await addDoc(collection(db, "courses"), {
      title,
      description: box.querySelector("#crDesc").value.trim(),
      price: Number(box.querySelector("#crPrice").value || 0),
      mode,
      location,
      startDate: start,
      endDate,
      weeks,
      durationLabel,
      days: dayLabels,
      timeFrom,
      timeTo,
      schedule,
      trainerUid: user.uid,
      trainerName: uData.name || user.displayName || "مدرب آفاق",
      trainerEmail: user.email || "",
      status: "pending",
      publishedAsAfaq: false,
      createdAt: serverTimestamp()
    });

    const enrichedSched = schedule.map((lec) => ({ ...lec, sessionId: `course_${cRef.id}_lec_${lec.number}` }));
    await updateDoc(cRef, { schedule: enrichedSched });

    await addDoc(collection(db, "course_chats", cRef.id, "messages"), {
      uid: user.uid,
      name: uData.name || user.displayName || "المحاضر",
      role: "trainer",
      text: `مرحباً بكم في الشات الجماعي الرسمي لكورس «${title}» على منصة آفاق! سيتم هنا متابعة الجدول والملفات وروابط المحاضرات المباشرة.`,
      createdAt: serverTimestamp()
    }).catch(() => {});

    box.querySelector("#crTitle").value = "";
    box.querySelector("#crDesc").value = "";
    toast("تم إرسال الكورس والجدول لإدارة آفاق للاعتماد والنشر ✅");
  });
}

// ج) قسم الباحث عن عمل (مع الحفاظ الكامل على البورتفوليو والـ CV الأصلي)
async function renderSeekerProHub(box, user, uData) {
  const enSnap = await getDocs(query(collection(db, "course_enrollments"), where("uid", "==", user.uid))).catch(() => null);
  const myCourses = enSnap ? enSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];

  box.innerHTML = `
    <div class="card" style="margin-bottom:12px;border:1.5px solid #BFDBFE">
      <div style="font-weight:800;font-size:14.5px;color:#0B1F3A;margin-bottom:8px">🎓 كورساتي المسجّل بها (${myCourses.length})</div>
      ${myCourses.length ? myCourses.map((c) => `
        <div style="border:1px solid #E2E8F0;border-radius:11px;padding:9px;margin-bottom:7px;background:#F8FAFC">
          <div style="font-weight:800;font-size:13.5px;color:#0B1F3A">${esc(c.courseTitle || "كورس آفاق")}</div>
          <div style="font-size:11.5px;color:#64748B;margin:2px 0 7px">المدرب: ${esc(c.trainerName || "مدرب آفاق")}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-primary btn-sm" data-open-course-chat="${esc(c.courseId)}" data-course-title="${esc(c.courseTitle || "")}">💬 الشات الجماعي للكورس</button>
            <button type="button" class="btn-outline btn-sm" data-open-course-live="${esc(c.courseId)}">🎥 دخول المحاضرة</button>
          </div>
        </div>
      `).join("") : `<div class="muted-sm">لم تنضم إلى أي كورس بعد — تصفح الكورسات المعتمدة من الرئيسية للانضمام المباشر للشات الجماعي والمحاضرة.</div>`}
    </div>

    ${buildAfaqRequestCardHtml("📋 التقديم السريع لخلاصة طلبات آفاق والعمالة")}
  `;

  box.querySelectorAll("[data-open-course-chat]").forEach((b) => {
    b.addEventListener("click", () => openCourseGroupChat(b.dataset.openCourseChat, b.dataset.courseTitle));
  });
  box.querySelectorAll("[data-open-course-live]").forEach((b) => {
    b.addEventListener("click", () => enterLatestCourseLecture(b.dataset.openCourseLive));
  });

  bindAfaqRequestForm(box, user, uData);
}

function buildAfaqRequestCardHtml(title) {
  return `
    <div class="card" style="margin-bottom:12px">
      <div style="font-weight:800;font-size:14px;color:#0B1F3A;margin-bottom:6px">${title}</div>
      <div class="muted-sm" style="margin-bottom:8px">بيوصل طلبك ملخص ومرتب مباشرة لفريق فرز آفاق لسرعة الاختيار والترشيح.</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <input type="text" id="arProf" class="input" placeholder="المهنة / التخصص المطلوب" />
        <input type="text" id="arCountry" class="input" placeholder="الدولة / المكان" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <input type="text" id="arExp" class="input" placeholder="سنوات الخبرة أو العدد المطلوب" />
        <input type="text" id="arBudget" class="input" placeholder="الراتب / الميزانية المتوقعة" />
      </div>
      <input type="tel" id="arPhone" class="input" placeholder="رقم الهاتف / واتساب للتواصل" />
      <textarea id="arDetails" class="input" rows="2" placeholder="تفاصيل إضافية مختصرة..."></textarea>
      <button type="button" id="arSendBtn" class="btn-primary btn-sm full-width">إرسال الطلب لخلاصة آفاق ✅</button>
    </div>
  `;
}

function bindAfaqRequestForm(box, user, uData) {
  box.querySelector("#arSendBtn")?.addEventListener("click", async () => {
    const profession = box.querySelector("#arProf").value.trim();
    const country = box.querySelector("#arCountry").value.trim();
    if (!profession) return toast("اكتب المهنة أو التخصص أولاً");
    await addDoc(collection(db, "afaq_requests"), {
      uid: user.uid,
      name: uData.name || user.displayName || "عضو آفاق",
      email: user.email || "",
      role: uData.role || "seeker",
      profession,
      country: country || "مصر / الخليج",
      experience: box.querySelector("#arExp").value.trim(),
      budget: box.querySelector("#arBudget").value.trim(),
      phone: box.querySelector("#arPhone").value.trim() || uData.phone || "",
      details: box.querySelector("#arDetails").value.trim(),
      status: "pending",
      shortlisted: false,
      createdAt: serverTimestamp()
    });
    box.querySelector("#arProf").value = "";
    box.querySelector("#arDetails").value = "";
    toast("تم إرسال طلبك بنجاح وسيظهر فوراً في خلاصة إدارة آفاق ✅");
  });
}

// ===== 2. عرض الكورسات المعتمدة في الرئيسية =====
async function renderApprovedCoursesShowcase() {
  const homeTab = document.getElementById("tab-home");
  if (!homeTab) return;

  let wrap = document.getElementById("afaqApprovedCoursesSection");
  const footer = document.getElementById("afaqHomeFooter");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "afaqApprovedCoursesSection";
    if (footer) homeTab.insertBefore(wrap, footer);
    else homeTab.appendChild(wrap);
  }

  const snap = await getDocs(collection(db, "courses")).catch(() => null);
  const courses = snap
    ? snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((c) => c.status === "approved")
        .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt))
    : [];

  if (!courses.length) {
    wrap.innerHTML = "";
    return;
  }

  wrap.innerHTML = `
    <div class="pro-section-head">
      <div class="pro-section-title">🎓 كورسات آفاق المعتمدة بالجدول (${courses.length})</div>
    </div>
    <div class="pro-hscroll" style="margin-bottom:14px">
      ${courses.slice(0, 12).map((c) => {
        const modeTag = c.mode === "offline" ? `📍 أوفلاين (${esc(c.location || "")})` : c.mode === "hybrid" ? "🔄 هجين" : "🎥 أونلاين لايف";
        return `
          <div class="pro-mini-entity" style="flex:0 0 265px;border-color:#C7D2FE">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
              <span style="font-size:10.5px;font-weight:800;background:#EEF2FF;color:#3730A3;padding:2px 8px;border-radius:999px">${modeTag}</span>
              <span style="font-size:11.5px;font-weight:800;color:#15803D">${Number(c.price || 0) > 0 ? `${esc(c.price)} ج.م` : "مجاني"}</span>
            </div>
            <div style="font-weight:800;font-size:13.5px;color:#0B1F3A;margin-bottom:3px">${esc(c.title)}</div>
            <div style="font-size:11.5px;color:#475569;line-height:1.55;margin-bottom:8px">
              👤 ${esc(c.trainerName || "مدرب آفاق")} • بختم آفاق ✅<br/>
              📅 ${esc(c.startDate || "")} • ${esc(Array.isArray(c.days) ? c.days.join("، ") : "")} (${esc(c.timeFrom || "")})
            </div>
            <button type="button" class="btn-primary btn-sm full-width" data-enroll-course="${esc(c.id)}">✅ انضمام (شات الكورس + المحاضرات)</button>
          </div>
        `;
      }).join("")}
    </div>
  `;

  wrap.querySelectorAll("[data-enroll-course]").forEach((btn) => {
    btn.addEventListener("click", () => enrollInCourse(btn.dataset.enrollCourse));
  });
}

export async function enrollInCourse(courseId) {
  const user = auth.currentUser;
  if (!user) {
    toast("يرجى تسجيل الدخول أولاً للانضمام إلى الكورس");
    document.getElementById("btnAuthHeader")?.click();
    return;
  }

  const cSnap = await getDoc(doc(db, "courses", courseId)).catch(() => null);
  if (!cSnap || !cSnap.exists()) return toast("لم يتم العثور على الكورس");
  const c = { id: cSnap.id, ...cSnap.data() };

  const enId = `${courseId}_${user.uid}`;
  const enRef = doc(db, "course_enrollments", enId);
  const existing = await getDoc(enRef).catch(() => null);

  if (!existing || !existing.exists()) {
    await setDoc(enRef, {
      courseId,
      courseTitle: c.title || "كورس آفاق",
      trainerUid: c.trainerUid || "",
      trainerName: c.trainerName || "مدرب آفاق",
      uid: user.uid,
      userName: currentUserDoc?.name || user.displayName || user.email || "متدرب",
      userEmail: user.email || "",
      joinedAt: serverTimestamp()
    });
    await addDoc(collection(db, "course_chats", courseId, "messages"), {
      uid: "system",
      name: "منصة آفاق",
      role: "system",
      text: `🎉 انضم المتدرب «${currentUserDoc?.name || user.displayName || "عضو جديد"}» إلى الشات الجماعي للكورس.`,
      createdAt: serverTimestamp()
    }).catch(() => {});
    toast("تم انضمامك للكورس والشات الجماعي بنجاح ✅");
  }

  await openCourseGroupChat(courseId, c.title);
}

async function enterLatestCourseLecture(courseId) {
  const cSnap = await getDoc(doc(db, "courses", courseId)).catch(() => null);
  if (!cSnap || !cSnap.exists()) return toast("الكورس غير موجود");
  const c = { id: cSnap.id, ...cSnap.data() };
  const firstLec = Array.isArray(c.schedule) && c.schedule.length ? c.schedule[0] : {};
  const sid = firstLec.sessionId || `course_${courseId}_lec_1`;

  const sSnap = await getDoc(doc(db, "live_sessions", sid)).catch(() => null);
  const mod = window.AfaqLiveRoom || (await import("./live-classroom.js"));
  const me = auth.currentUser;
  const isOwnerOrAdmin = me && (me.uid === c.trainerUid || (me.email || "").toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());

  if (sSnap && sSnap.exists()) {
    await mod.openLiveClassroom(sid, isOwnerOrAdmin ? { mode: "host" } : {});
  } else if (isOwnerOrAdmin) {
    await mod.launchCourseLiveSession({
      sessionId: sid,
      courseId,
      courseTitle: c.title,
      lectureTitle: firstLec.title || "المحاضرة المباشرة",
      lectureNumber: 1,
      scheduledDate: firstLec.date || "",
      startTime: firstLec.timeFrom || c.timeFrom || "",
      endTime: firstLec.timeTo || c.timeTo || "",
      status: "live"
    });
  } else {
    toast("لم يبدأ المحاضر البث المباشر بعد — ستظهر القاعة هنا فور بدء الميعاد 🕒");
  }
}

// ===== 3. شات الدعم الفني المباشر (لحظي ثنائي الاتجاه) + الشات الجماعي للكورسات داخل تبويب «الدردشة» =====
function cleanupChatListener() {
  if (activeChatUnsub) {
    try { activeChatUnsub(); } catch (_) {}
    activeChatUnsub = null;
  }
}

function cleanupInboxListeners() {
  if (supportInboxUnsub) {
    try { supportInboxUnsub(); } catch (_) {}
    supportInboxUnsub = null;
  }
  if (mySupportDocUnsub) {
    try { mySupportDocUnsub(); } catch (_) {}
    mySupportDocUnsub = null;
  }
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

    const access = window.AfaqAdmin ? await window.AfaqAdmin.getAdminAccess(user) : { isSuper: false, isStaff: false, perms: [] };
    const isSupportStaff = access.isSuper || (access.isStaff && access.perms.includes("tickets"));

    const [enSnap, myCoursesSnap] = await Promise.all([
      getDocs(query(collection(db, "course_enrollments"), where("uid", "==", user.uid))).catch(() => null),
      getDocs(query(collection(db, "courses"), where("trainerUid", "==", user.uid))).catch(() => null)
    ]);

    const groupMap = new Map();
    enSnap?.docs.forEach((d) => {
      const x = d.data();
      if (x.courseId) groupMap.set(x.courseId, { id: x.courseId, title: x.courseTitle || "كورس آفاق", isTrainer: false });
    });
    myCoursesSnap?.docs.forEach((d) => {
      const x = d.data();
      groupMap.set(d.id, { id: d.id, title: x.title || "كورس آفاق", isTrainer: true });
    });
    const courseGroups = Array.from(groupMap.values());

    hub.innerHTML = `
      <div class="card" style="border:1.5px solid #0B1F3A;margin-bottom:12px">
        <div style="font-weight:800;font-size:14.5px;color:#0B1F3A;margin-bottom:8px">💬 مركز محادثات آفاق (الدعم الفني + جروبات الكورسات)</div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" id="chatOpenLiveSupportBtn" class="btn-primary btn-sm">
            🎧 تواصل مع الدعم الفني الآن <span id="mySupportUnreadPill" style="display:none;background:#DC2626;color:#fff;padding:1px 6px;border-radius:999px;font-size:10px;margin-inline-start:4px">جديد</span>
          </button>
          <button type="button" id="chatOpenAiSupportBtn" class="btn-outline btn-sm">🤖 مساعد آفاق AI</button>
        </div>

        ${courseGroups.length ? `
          <div style="font-size:12px;font-weight:800;color:#1E3A8A;margin-bottom:5px">🎓 الشات الجماعي لكورساتك (${courseGroups.length}):</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
            ${courseGroups.map((g) => `
              <button type="button" class="btn-outline btn-sm" data-hub-course-chat="${esc(g.id)}" data-hub-course-title="${esc(g.title)}">
                💬 ${esc(g.title)} ${g.isTrainer ? "(محاضر)" : ""}
              </button>
            `).join("")}
          </div>
        ` : ""}

        ${isSupportStaff ? `
          <div style="border-top:1px dashed #CBD5E1;padding-top:8px;margin-top:6px">
            <div style="font-size:12.5px;font-weight:800;color:#B91C1C;margin-bottom:6px">🛡️ صندوق محادثات العملاء المباشر (تحديث لحظي):</div>
            <div id="adminSupportInboxList" style="display:flex;flex-direction:column;gap:6px;max-height:210px;overflow-y:auto">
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
    hub.querySelectorAll("[data-hub-course-chat]").forEach((b) => {
      b.addEventListener("click", () => openCourseGroupChat(b.dataset.hubCourseChat, b.dataset.hubCourseTitle));
    });

    // متابعة رد الدعم الفني للمستخدم لحظياً
    mySupportDocUnsub = onSnapshot(doc(db, "support_chats", user.uid), (s) => {
      const pill = hub.querySelector("#mySupportUnreadPill");
      if (!pill) return;
      pill.style.display = s.exists() && s.data().unreadByUser ? "inline-block" : "none";
    }, () => {});

    // صندوق وارد العملاء اللحظي للإدارة وخدمة العملاء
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
          <button type="button" data-admin-support-uid="${esc(th.id)}" data-admin-support-name="${esc(th.userName || th.userEmail || "عميل آفاق")}"
            style="text-align:start;width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;border:1.5px solid ${th.unreadByAdmin ? "#EF4444" : "#E2E8F0"};background:${th.unreadByAdmin ? "#FEF2F2" : "#F8FAFC"};cursor:pointer;font-family:inherit">
            <div style="min-width:0">
              <div style="font-weight:800;font-size:12.5px;color:#0B1F3A">
                ${th.unreadByAdmin ? "🔴 " : "👤 "}${esc(th.userName || th.userEmail || "عميل آفاق")}
              </div>
              <div style="font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px">
                ${esc(th.lastMessage || "محادثة دعم فني")}
              </div>
            </div>
            <span style="font-size:10.5px;font-weight:800;color:#1E3A8A;flex-shrink:0">رد الآن ←</span>
          </button>
        `).join("");

        listEl.querySelectorAll("[data-admin-support-uid]").forEach((b) => {
          b.addEventListener("click", () => openSupportChatThread(b.dataset.adminSupportUid, b.dataset.adminSupportName));
        });
      }, () => {});
    }

    // لو كان فيه محادثة مفتوحة قبل إعادة رسم التبويب نعيد فتحها تلقائياً
    if (activeOpenThread) {
      const saved = activeOpenThread;
      if (saved.type === "support") openSupportChatThread(saved.id, saved.title, true);
      else if (saved.type === "course") openCourseGroupChat(saved.id, saved.title, true);
    }
  } finally {
    setTimeout(() => { isMountingChatHub = false; }, 100);
  }
}

// فتح شات الدعم الفني المباشر (بإرسال نص + صور + تحديث حالة القراءة)
export async function openSupportChatThread(targetUid, titleName = "الدعم الفني المباشر — آفاق", silentSwitch = false) {
  const user = auth.currentUser;
  if (!user) {
    toast("يرجى تسجيل الدخول لفتح شات الدعم الفني");
    document.getElementById("btnAuthHeader")?.click();
    return;
  }

  const uid = targetUid || user.uid;
  activeOpenThread = { type: "support", id: uid, title: titleName };

  if (!silentSwitch) {
    document.getElementById("afaqAdminModal")?.classList.add("hidden");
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

  // تصفير علامة عدم القراءة عند فتح المحادثة
  updateDoc(doc(db, "support_chats", uid), isStaffReply ? { unreadByAdmin: false } : { unreadByUser: false }).catch(() => {});

  box.innerHTML = `
    <div style="border:1.5px solid #1E3A8A;border-radius:14px;overflow:hidden;margin-top:10px;background:#F8FAFC">
      <div style="background:linear-gradient(135deg,#0B1F3A,#163A6B);color:#fff;padding:10px 12px;display:flex;justify-content:space-between;align-items:center">
        <div>
          <strong style="font-size:13.5px">🎧 ${isStaffReply ? `تواصل مع العميل: ${esc(titleName)}` : "شات الدعم الفني المباشر — منصة آفاق"}</strong>
          <div style="font-size:11px;color:#CBD5E1">${isStaffReply ? "ردك يصل فوراً للعميل في شات التطبيق" : "رد مباشر من فريق خدمة عملاء وإدارة آفاق"}</div>
        </div>
        <button type="button" id="closeActiveSupportChat" class="btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,0.3);padding:3px 8px">✕</button>
      </div>
      <div id="scMsgs" style="height:270px;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px"></div>
      <div id="scImgPreviewRow" style="display:none;padding:6px 10px;background:#EFF6FF;border-top:1px solid #BFDBFE;font-size:11.5px;color:#1E3A8A;justify-content:space-between;align-items:center">
        <span>📷 تم إرفاق صورة وجاهزة للإرسال</span>
        <button type="button" id="scClearImg" class="btn-outline btn-sm" style="padding:2px 7px;font-size:11px">إلغاء</button>
      </div>
      <form id="scForm" style="display:flex;gap:6px;padding:8px;background:#fff;border-top:1px solid #E2E8F0;align-items:center">
        <label class="btn-outline btn-sm" style="cursor:pointer;padding:7px 9px;margin:0" title="إرفاق صورة أو لقطة شاشة">📷<input type="file" id="scImgFile" accept="image/*" style="display:none" /></label>
        <input type="text" id="scInput" class="input" style="margin:0;flex:1" placeholder="${isStaffReply ? "اكتب ردك للعميل..." : "اكتب استفسارك للدعم الفني..."}" autocomplete="off" />
        <button type="submit" class="btn-primary btn-sm">إرسال</button>
      </form>
    </div>
  `;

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
    const r = box.querySelector("#scImgPreviewRow");
    if (r) r.style.display = "none";

    // تحديث بيانات المحادثة بدون مسح اسم أو إيميل العميل
    if (isStaffReply) {
      await setDoc(threadRef, {
        uid,
        lastMessage: text || "📷 صورة مرفقة",
        lastSender: "staff",
        unreadByUser: true,
        unreadByAdmin: false,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } else {
      await setDoc(threadRef, {
        uid,
        userName: currentUserDoc?.name || user.displayName || (user.email ? user.email.split("@")[0] : "عضو آفاق"),
        userEmail: user.email || "",
        lastMessage: text || "📷 صورة مرفقة",
        lastSender: "user",
        unreadByAdmin: true,
        unreadByUser: false,
        updatedAt: serverTimestamp()
      }, { merge: true });
    }

    await addDoc(msgsCol, {
      uid: user.uid,
      name: isStaffReply ? "🛡️ دعم وإدارة آفاق" : (currentUserDoc?.name || user.displayName || "عضو آفاق"),
      isStaff: isStaffReply,
      text,
      imageData: imgToSend,
      createdAt: serverTimestamp()
    });
  });

  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// فتح الشات الجماعي للكورس + زر دخول المحاضرة المباشرة
export async function openCourseGroupChat(courseId, courseTitle = "الشات الجماعي للكورس", silentSwitch = false) {
  const user = auth.currentUser;
  if (!user) return toast("يرجى تسجيل الدخول أولاً");

  activeOpenThread = { type: "course", id: courseId, title: courseTitle };

  if (!silentSwitch) {
    document.querySelector('.bottom-nav .nav-item[data-tab="chat"]')?.click();
  }
  if (!document.getElementById("afaqProChatHub")) {
    await renderInAppChatHub(user);
  }
  const box = document.getElementById("afaqActiveChatBox");
  if (!box) return;

  cleanupChatListener();

  box.innerHTML = `
    <div style="border:1.5px solid #5B21B6;border-radius:14px;overflow:hidden;margin-top:10px;background:#F8FAFC">
      <div style="background:linear-gradient(135deg,#1E1B4B,#5B21B6);color:#fff;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <div>
          <strong style="font-size:13.5px">🎓 جروب كورس: ${esc(courseTitle)}</strong>
          <div style="font-size:11px;color:#DDD6FE">الشات الجماعي للمتدربين والمحاضر + دخول مباشر للقاعة اللايف</div>
        </div>
        <div style="display:flex;gap:5px">
          <button type="button" id="cgJoinLectureBtn" class="btn-primary btn-sm" style="background:#DC2626">🔴 دخول المحاضرة</button>
          <button type="button" id="cgCloseBtn" class="btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,0.3);padding:3px 8px">✕</button>
        </div>
      </div>
      <div id="cgMsgs" style="height:260px;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:7px"></div>
      <form id="cgForm" style="display:flex;gap:6px;padding:8px;background:#fff;border-top:1px solid #E2E8F0">
        <input type="text" id="cgInput" class="input" style="margin:0;flex:1" placeholder="اكتب رسالة لزملائك وللمحاضر في الكورس..." autocomplete="off" />
        <button type="submit" class="btn-primary btn-sm">إرسال</button>
      </form>
    </div>
  `;

  box.querySelector("#cgCloseBtn")?.addEventListener("click", () => {
    cleanupChatListener();
    activeOpenThread = null;
    box.innerHTML = "";
  });
  box.querySelector("#cgJoinLectureBtn")?.addEventListener("click", () => enterLatestCourseLecture(courseId));

  const msgsCol = collection(db, "course_chats", courseId, "messages");
  activeChatUnsub = onSnapshot(query(msgsCol, orderBy("createdAt", "asc")), (snap) => {
    const list = box.querySelector("#cgMsgs");
    if (!list) return;
    if (snap.empty) {
      list.innerHTML = `<div style="text-align:center;color:#64748B;font-size:12px;margin:auto">مرحباً بك في الشات الجماعي للكورس! ابدأ التفاعل الآن.</div>`;
      return;
    }
    list.innerHTML = snap.docs.map((d) => {
      const m = d.data();
      if (m.role === "system") {
        return `<div style="align-self:center;background:#EEF2FF;color:#3730A3;font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:999px">${esc(m.text)}</div>`;
      }
      const mine = m.uid === user.uid;
      return `
        <div style="align-self:${mine ? "flex-end" : "flex-start"};max-width:85%;background:${mine ? "#0B1F3A" : "#FFFFFF"};color:${mine ? "#fff" : "#0F172A"};border:1px solid ${mine ? "#0B1F3A" : "#E2E8F0"};padding:8px 11px;border-radius:12px;font-size:12.5px">
          <div style="font-size:10.5px;opacity:0.75;margin-bottom:2px"><strong>${esc(m.name || "")}</strong> ${m.role === "trainer" ? "👨‍🏫" : ""} • ${fmtTime(m.createdAt)}</div>
          <div>${esc(m.text || "")}</div>
        </div>
      `;
    }).join("");
    list.scrollTop = list.scrollHeight;
  });

  box.querySelector("#cgForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = box.querySelector("#cgInput");
    const text = inp.value.trim();
    if (!text) return;
    inp.value = "";
    await addDoc(msgsCol, {
      uid: user.uid,
      name: currentUserDoc?.name || user.displayName || "متدرب",
      role: TRAINER_ROLES.includes(currentUserDoc?.role) ? "trainer" : "student",
      text,
      createdAt: serverTimestamp()
    });
  });

  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// حقن زر «شات الدعم داخل التطبيق» في أعلى مساعد الذكاء الاصطناعي AI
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
  await renderApprovedCoursesShowcase();
  await renderAccountStudio(user);
  await renderInAppChatHub(user);
});

window.AfaqStudios = {
  enrollInCourse,
  openCourseGroupChat,
  openSupportChatThread,
  refreshCourses: renderApprovedCoursesShowcase
};
