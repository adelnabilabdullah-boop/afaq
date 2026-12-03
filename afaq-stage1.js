/* =========================================================
   منصة آفاق (Afaq) — المرحلة 1
   كاميرا QR أصلية بدون اعتماد على unpkg + الشهادات + البلاغات + الشروط
   ========================================================= */

const AFAQ_ASSETS = {
  logo: "logo.jpg",
  stamp: "stamp.jpg",
  signature: "signature.jpg",
  trainerOnlineLogoUrl: localStorage.getItem("afaq_online_logo_url") || "logo.jpg",
  trainerOfflineBannerUrl: localStorage.getItem("afaq_offline_banner_url") || ""
};

const AFAQ_CERTS_STORE = [
  {
    id: "AFAQ-2026-0001",
    studentNameEn: "MOHAMED AHMED HASSAN ALI",
    courseTitle: "Project Management & Site Supervision",
    providerType: "academy",
    partnerName: "Nile Engineering Academy",
    attendanceMode: "Offline",
    location: "Cairo",
    duration: "4 Weeks",
    attendancePercent: 100,
    issuedDate: "2026-12-03",
    approvalStatus: "approved",
    isPrintedPaper: true
  },
  {
    id: "AFAQ-2026-0002",
    studentNameEn: "SARA MAHMOUD IBRAHIM HASSAN",
    courseTitle: "Digital Marketing & Growth Strategy",
    providerType: "trainer",
    partnerName: "",
    attendanceMode: "Online",
    location: "Online",
    duration: "18 Hours (Live)",
    attendancePercent: 92,
    issuedDate: "2026-12-03",
    approvalStatus: "pending",
    isPrintedPaper: false
  }
];

const AFAQ_REPORTS_LOG = [];
let activeQrStream = null;
let activeQrTimer = null;

/* ---------- 1. التنقل بين شاشات المرحلة 1 ---------- */
function switchStage1View(viewName, btnEl) {
  document.querySelectorAll(".stage-view").forEach(v => v.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  if (btnEl) {
    document.querySelectorAll(".nav-item, .m-nav-btn").forEach(b => b.classList.remove("active"));
    btnEl.classList.add("active");
  }
  if (viewName === "certs") renderAdminCertsList();
}

/* ---------- 2. أيقونات المعلومات والاستفسار (ⓘ) ---------- */
const AFAQ_INFO_TIPS = {
  pending_balance: "الرصيد المعلّق: هي مستحقات الكورس بعد خصم عمولة آفاق (15%)، وتتحول تلقائياً إلى رصيد قابل للسحب بعد انتهاء الكورس بالكامل (ما لم توجد شكوى مفتوحة قيد الفحص).",
  withdrawal: "السحب متاح حصرياً للمدربين والأكاديميات ومراكز التدريب فقط عبر حساب بنكي أو محفظة إلكترونية بنفس اسم صاحب الحساب المسجل على آفاق، ويتم التحويل خلال يوم عمل واحد.",
  presentation_48h: "يُفضّل رفع البريزنتيشن قبل المحاضرة بـ 3 إلى 7 أيام (والحد الأقصى الإجباري 48 ساعة). في حال التأخر يصل إشعار لإدارة آفاق لاتخاذ القرار، مع التزام وضع اللوجو في الأونلاين والبنر في الأوفلاين.",
  paper_cert: "النسخة الورقية (300 ج.م): تُطبع بإمضاء الإدارة وتُختم بختم آفاق الحبر الحقيقي وتُحدَّث حالتها في نظام التحقق (QR) إلى (نسخة رقمية + مطبوعة ورقياً ومختومة).",
  featured_ad: "الإعلان المميز (100 ج.م لمدة 7 أيام): يثبّت إعلانك في أعلى القائمة بشارة (مميز) تلقائياً لمدة 7 أيام.",
  verification: "شارة موثّق ✓: تُمنح للشركات ومكاتب إلحاق العمالة والسياحة والأكاديميات بعد رفع السجل التجاري أو الترخيص وموافقة الإدارة."
};

function showInfoTip(key) {
  const text = AFAQ_INFO_TIPS[key] || "معلومة توضيحية من منصة آفاق.";
  openAfaqModal("ℹ️ معلومة توضيحية", `<p style="line-height:1.9;font-size:15px;margin:0;">${text}</p>`);
}

/* ---------- 3. محرك الشهادة A4 + اعتماد الإدارة + الطباعة الورقية ---------- */
function getCertById(certId) {
  return AFAQ_CERTS_STORE.find(c => c.id.toUpperCase() === String(certId).toUpperCase());
}

function buildAfaqCertificateHTML(cert, paperPrintMode = false) {
  const isAcademy = cert.providerType === "academy" || cert.providerType === "center";
  const partnerHTML = isAcademy && cert.partnerName
    ? `<div class="cert-partner-line">In Partnership with ${cert.partnerName} &bull; بالشراكة مع ${cert.partnerName}</div>`
    : "";

  const modeText = cert.attendanceMode === "Online"
    ? "Online Live Training"
    : `Offline — ${cert.location || "Egypt"}`;

  const verifyUrl = `${window.location.origin}${window.location.pathname}?verify=${encodeURIComponent(cert.id)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(verifyUrl)}`;

  return `
    <div id="afaqCertPrintTarget" class="afaq-cert-a4 ${paperPrintMode ? "paper-print-mode" : ""}">
      <div class="cert-top">
        <div class="cert-brand">
          <img src="${AFAQ_ASSETS.logo}" alt="Afaq Logo" />
          <div>
            <h2>AFAQ TRAINING</h2>
            <p>Verified Career &amp; Training Platform</p>
          </div>
        </div>
        <div class="cert-meta">
          <div><strong>Certificate ID:</strong> ${cert.id}</div>
          <div><strong>Issued:</strong> ${cert.issuedDate}</div>
        </div>
      </div>

      <div class="cert-body">
        <div class="cert-badge">OFFICIAL ACCREDITED CREDENTIAL</div>
        <h1 class="cert-title">CERTIFICATE OF COMPLETION</h1>
        <div class="cert-presented">This is proudly presented to</div>
        <div class="cert-student-name">${cert.studentNameEn}</div>
        <p class="cert-desc">for successfully attending and completing all training requirements of the professional program:</p>
        <div class="cert-course-title">${cert.courseTitle}</div>
        ${partnerHTML}
        <div class="cert-details-line">
          Trained by Afaq Training Platform &bull; ${modeText} &bull; Duration: ${cert.duration}
        </div>
      </div>

      <div class="cert-footer">
        <div class="cert-sig-col">
          <img class="cert-sig-img" src="${AFAQ_ASSETS.signature}" alt="Adel Nabil Signature" />
          <div class="cert-sig-line"></div>
          <div class="cert-sig-name">Adel Nabil</div>
          <div class="cert-sig-role">Founder &amp; CEO — Afaq</div>
        </div>

        <div class="cert-stamp-col">
          <img class="cert-stamp-img" src="${AFAQ_ASSETS.stamp}" alt="Afaq Stamp" />
        </div>

        <div class="cert-qr-col">
          <img src="${qrSrc}" alt="QR Verify" />
          <div class="cert-qr-label">Scan to Verify</div>
        </div>
      </div>
    </div>
  `;
}

function renderAdminCertsList() {
  const container = document.getElementById("adminCertsList");
  if (!container) return;

  container.innerHTML = AFAQ_CERTS_STORE.map(cert => {
    const statusMap = {
      approved: `<span class="status-chip status-approved">✅ معتمدة ومنشورة</span>`,
      pending: `<span class="status-chip status-pending">⏳ بانتظار موافقة الإدارة</span>`,
      rejected: `<span class="status-chip status-rejected">❌ مرفوضة</span>`
    };

    const providerLabel = cert.providerType === "academy"
      ? `أكاديمية شريكة: <strong>${cert.partnerName}</strong>`
      : `مدرب فردي (لا يُكتب اسمه في الشهادة)`;

    const paperLabel = cert.isPrintedPaper
      ? "نسخة رقمية + مطبوعة ورقياً ومختومة"
      : "نسخة رقمية فقط";

    const attendBadge = cert.attendanceMode === "Online"
      ? `الحضور الأونلاين التلقائي: <strong style="color:${cert.attendancePercent >= 75 ? '#1b7a46' : '#c62828'}">${cert.attendancePercent}%</strong>`
      : `حضور أوفلاين (مؤكد من المركز)`;

    return `
      <div class="info-card">
        ${statusMap[cert.approvalStatus]}
        <h4>${cert.studentNameEn}</h4>
        <p style="margin-bottom:6px;"><strong>الكورس:</strong> ${cert.courseTitle}</p>
        <p style="margin-bottom:6px;"><strong>الجهة:</strong> ${providerLabel}</p>
        <p style="margin-bottom:6px;"><strong>الكود:</strong> ${cert.id} | ${attendBadge}</p>
        <p style="margin-bottom:12px;"><strong>حالة النسخة في QR:</strong> ${paperLabel}</p>

        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button class="afaq-btn afaq-btn-primary" onclick="previewAfaqCertificate('${cert.id}', true)">👁️ معاينة وطباعة</button>
          <button class="afaq-btn afaq-btn-success" onclick="setCertApproval('${cert.id}', 'approved')">✅ موافقة</button>
          <button class="afaq-btn afaq-btn-danger" onclick="setCertApproval('${cert.id}', 'rejected')">❌ رفض</button>
          <button class="afaq-btn afaq-btn-outline" onclick="togglePaperStatus('${cert.id}')">🖨️ تبديل حالة الورقية</button>
        </div>
      </div>
    `;
  }).join("");
}

function setCertApproval(certId, newStatus) {
  const cert = getCertById(certId);
  if (!cert) return;
  cert.approvalStatus = newStatus;
  renderAdminCertsList();
}

function togglePaperStatus(certId) {
  const cert = getCertById(certId);
  if (!cert) return;
  cert.isPrintedPaper = !cert.isPrintedPaper;
  renderAdminCertsList();
}

function previewAfaqCertificate(certId, isAdmin = false) {
  const cert = getCertById(certId);
  if (!cert) return;

  const adminPaperBtn = isAdmin
    ? `<button class="afaq-btn afaq-btn-gold" onclick="printAfaqCert('${cert.id}', true)">🖨️ طباعة النسخة الورقية (بالإمضاء بدون ختم)</button>`
    : "";

  const html = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
      <button class="afaq-btn afaq-btn-primary" onclick="printAfaqCert('${cert.id}', false)">🖨️ طباعة / حفظ PDF (نسخة إلكترونية بالختم)</button>
      ${adminPaperBtn}
    </div>
    <div class="cert-wrapper" id="certModalWrapper">${buildAfaqCertificateHTML(cert, false)}</div>
  `;
  openAfaqModal(`🎓 معاينة الشهادة — ${cert.id}`, html);
}

function printAfaqCert(certId, paperMode) {
  const cert = getCertById(certId);
  if (!cert) return;
  const wrapper = document.getElementById("certModalWrapper");
  if (wrapper) wrapper.innerHTML = buildAfaqCertificateHTML(cert, paperMode);
  setTimeout(() => window.print(), 250);
}

/* ---------- 4. التحقق من الشهادات: كاميرا أصلية + مسح من صورة + كود يدوي ---------- */
function extractCertCodeFromQr(decodedText) {
  const text = String(decodedText || "").trim();
  try {
    const url = new URL(text);
    const v = url.searchParams.get("verify");
    if (v) return v.trim().toUpperCase();
  } catch (e) {}
  return text.toUpperCase();
}

// تحميل مكتبة jsQR كاحتياطي للمتصفحات التي لا تدعم BarcodeDetector (مثل Safari)
function loadJsQrFallback() {
  if (typeof window.jsQR === "function") return Promise.resolve(true);
  const urls = [
    "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js"
  ];
  return new Promise(resolve => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= urls.length) return resolve(false);
      const s = document.createElement("script");
      s.src = urls[idx++];
      s.onload = () => resolve(typeof window.jsQR === "function");
      s.onerror = tryNext;
      document.head.appendChild(s);
    };
    tryNext();
  });
}

async function decodeQrFromCanvas(canvas, ctx) {
  // 1) المحرك الأصلي المدمج في Chrome على الموبايل (بدون إنترنت أو مكتبات)
  if ("BarcodeDetector" in window) {
    try {
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(canvas);
      if (codes && codes.length && codes[0].rawValue) {
        return codes[0].rawValue;
      }
    } catch (e) {}
  }
  // 2) المحرك الاحتياطي jsQR
  if (typeof window.jsQR === "function") {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = window.jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: "attemptBoth"
    });
    if (code && code.data) return code.data;
  }
  return null;
}

function stopQrCamera() {
  if (activeQrTimer) {
    clearInterval(activeQrTimer);
    activeQrTimer = null;
  }
  if (activeQrStream) {
    activeQrStream.getTracks().forEach(track => track.stop());
    activeQrStream = null;
  }
  const video = document.getElementById("afaqQrVideo");
  if (video) video.srcObject = null;
  const box = document.getElementById("afaqQrCameraBox");
  const stopBtn = document.getElementById("afaqStopCamBtn");
  const startBtn = document.getElementById("afaqStartCamBtn");
  if (box) box.style.display = "none";
  if (stopBtn) stopBtn.style.display = "none";
  if (startBtn) startBtn.style.display = "inline-block";
}

function openCertVerifyModal(prefillCode = "") {
  const html = `
    <p style="margin-top:0;color:#556;">امسح كود الـ QR بالكاميرا مباشرة، أو اختار صورة شهادة من جهازك، أو اكتب الكود يدوياً:</p>

    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
      <button class="afaq-btn afaq-btn-gold" id="afaqStartCamBtn">📷 فتح الكاميرا لمسح QR</button>
      <button class="afaq-btn afaq-btn-danger" id="afaqStopCamBtn" style="display:none;">⏹️ إغلاق الكاميرا</button>
      <button class="afaq-btn afaq-btn-outline" id="afaqScanFileBtn">🖼️ مسح QR من صورة محفوظة</button>
      <input type="file" id="afaqQrFileInput" accept="image/*" style="display:none;" />
    </div>

    <div id="afaqQrCameraBox" style="display:none;position:relative;margin-bottom:14px;border:2px solid #0f2544;border-radius:12px;overflow:hidden;background:#000;">
      <video id="afaqQrVideo" playsinline autoplay muted style="width:100%;max-height:320px;object-fit:cover;display:block;"></video>
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;">
        <div style="width:200px;height:200px;border:3px solid #c89d3c;border-radius:14px;box-shadow:0 0 0 9999px rgba(0,0,0,0.35);"></div>
      </div>
    </div>

    <div style="display:flex;gap:8px;margin-bottom:14px;">
      <input id="afaqVerifyInput" type="text" value="${prefillCode}" placeholder="أو اكتب الكود يدوياً: AFAQ-2026-0001"
        style="flex:1;padding:10px 12px;border:1.5px solid #cbd4e1;border-radius:10px;font-family:inherit;" />
      <button class="afaq-btn afaq-btn-primary" id="afaqVerifyRunBtn">تحقق</button>
    </div>

    <div id="afaqVerifyResult"></div>
  `;
  openAfaqModal("🔍 التحقق الرسمي من شهادات منصة آفاق", html);

  const runSearch = async () => {
    const code = document.getElementById("afaqVerifyInput").value.trim().toUpperCase();
    const box = document.getElementById("afaqVerifyResult");
    if (!code) {
      box.innerHTML = `<p style="color:#c62828;font-weight:700;">يرجى مسح كود QR أو إدخال رقم الشهادة.</p>`;
      return;
    }

    const cert = window.afaqFetchCertFromFirebase
      ? await window.afaqFetchCertFromFirebase(code)
      : getCertById(code);

    if (!cert || cert.approvalStatus !== "approved") {
      box.innerHTML = `
        <div style="padding:14px;border-radius:10px;background:#fdecea;color:#b71c1c;font-weight:700;">
          ❌ لا توجد شهادة معتمدة بهذا الكود (${code})، أو الشهادة ما زالت قيد المراجعة.
        </div>`;
      return;
    }

    const copyStatus = cert.isPrintedPaper
      ? `<span style="background:#e6f4ea;color:#1b7a46;padding:4px 10px;border-radius:8px;font-weight:700;">✅ نسخة رقمية + مطبوعة ورقياً ومختومة</span>`
      : `<span style="background:#eaf1fb;color:#0f2544;padding:4px 10px;border-radius:8px;font-weight:700;">📄 نسخة رقمية فقط</span>`;

    const partnerRow = (cert.providerType === "academy" || cert.providerType === "center") && cert.partnerName
      ? `<div><strong>الجهة الشريكة:</strong> بالشراكة مع ${cert.partnerName}</div>`
      : "";

    box.innerHTML = `
      <div style="padding:16px;border-radius:12px;border:1.5px solid #1b7a46;background:#f7fcf9;line-height:1.9;">
        <div style="color:#1b7a46;font-weight:800;font-size:16px;margin-bottom:8px;">✅ شهادة صحيحة ومعتمدة من منصة آفاق</div>
        <div><strong>الاسم:</strong> ${cert.studentNameEn}</div>
        <div><strong>البرنامج التدريبي:</strong> ${cert.courseTitle}</div>
        ${partnerRow}
        <div><strong>تاريخ الإصدار:</strong> ${cert.issuedDate}</div>
        <div style="margin-top:8px;"><strong>حالة النسخة:</strong> ${copyStatus}</div>
      </div>
    `;
  };

  // تشغيل الكاميرا الحية مباشرة
  document.getElementById("afaqStartCamBtn").onclick = async () => {
    const resBox = document.getElementById("afaqVerifyResult");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      resBox.innerHTML = `<div style="padding:12px;border-radius:10px;background:#fff4db;color:#8a5a00;font-weight:700;">⚠️ هذا المتصفح لا يدعم فتح الكاميرا مباشرة. استخدم زر «مسح QR من صورة».</div>`;
      return;
    }

    stopQrCamera();
    resBox.innerHTML = `<p style="color:#556;">جاري فتح الكاميرا...</p>`;

    // لو المتصفح ما فيهوش BarcodeDetector نحمّل jsQR الاحتياطي؛ ولو فيه نحمّله في الخلفية بدون انتظار
    if (!("BarcodeDetector" in window)) {
      await loadJsQrFallback();
    } else {
      loadJsQrFallback();
    }

    try {
      try {
        activeQrStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false
        });
      } catch (e) {
        activeQrStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      const video = document.getElementById("afaqQrVideo");
      video.srcObject = activeQrStream;
      await video.play();

      document.getElementById("afaqQrCameraBox").style.display = "block";
      document.getElementById("afaqStartCamBtn").style.display = "none";
      document.getElementById("afaqStopCamBtn").style.display = "inline-block";
      resBox.innerHTML = `<p style="color:#0f2544;font-weight:700;">وجّه المربع الذهبي نحو كود الـ QR الموجود على الشهادة...</p>`;

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      let busy = false;

      activeQrTimer = setInterval(async () => {
        if (busy || !video.videoWidth || !video.videoHeight) return;
        busy = true;
        try {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const raw = await decodeQrFromCanvas(canvas, ctx);
          if (raw) {
            stopQrCamera();
            document.getElementById("afaqVerifyInput").value = extractCertCodeFromQr(raw);
            runSearch();
          }
        } catch (e) {}
        busy = false;
      }, 220);
    } catch (err) {
      stopQrCamera();
      resBox.innerHTML = `
        <div style="padding:12px;border-radius:10px;background:#fff4db;color:#8a5a00;font-weight:700;">
          ⚠️ لم يتم السماح بفتح الكاميرا. اسمح للمتصفح باستخدام الكاميرا من إعدادات الموقع (أيقونة القفل بجانب الرابط)، أو استخدم زر «مسح QR من صورة».
        </div>`;
    }
  };

  document.getElementById("afaqStopCamBtn").onclick = stopQrCamera;

  // مسح QR من صورة محفوظة في الموبايل
  document.getElementById("afaqScanFileBtn").onclick = () => {
    document.getElementById("afaqQrFileInput").click();
  };

  document.getElementById("afaqQrFileInput").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const resBox = document.getElementById("afaqVerifyResult");
    stopQrCamera();
    resBox.innerHTML = `<p style="color:#556;">جاري قراءة كود الـ QR من الصورة...</p>`;

    if (!("BarcodeDetector" in window)) await loadJsQrFallback();
    else loadJsQrFallback();

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = async () => {
      try {
        const maxDim = 1200;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);

        let raw = await decodeQrFromCanvas(canvas, ctx);
        if (!raw) {
          await loadJsQrFallback();
          raw = await decodeQrFromCanvas(canvas, ctx);
        }
        URL.revokeObjectURL(objectUrl);

        if (raw) {
          document.getElementById("afaqVerifyInput").value = extractCertCodeFromQr(raw);
          runSearch();
        } else {
          resBox.innerHTML = `<div style="padding:12px;border-radius:10px;background:#fdecea;color:#b71c1c;font-weight:700;">❌ لم يتم العثور على كود QR واضح في هذه الصورة.</div>`;
        }
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        resBox.innerHTML = `<div style="padding:12px;border-radius:10px;background:#fdecea;color:#b71c1c;font-weight:700;">❌ تعذر قراءة الصورة، جرّب صورة أوضح لكود الـ QR.</div>`;
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resBox.innerHTML = `<div style="padding:12px;border-radius:10px;background:#fdecea;color:#b71c1c;font-weight:700;">❌ الملف المختار ليس صورة صالحة.</div>`;
    };
    img.src = objectUrl;
    e.target.value = "";
  };

  document.getElementById("afaqVerifyRunBtn").onclick = runSearch;
  if (prefillCode) runSearch();
}

/* ---------- 5. نظام البلاغات المصنّف حسب الفئة (3 قوائم منفصلة) ---------- */
const AFAQ_REPORT_REASONS = {
  course: [
    "طلب دفع أموال خارج منصة آفاق / تحايل على الدفع",
    "إلغاء أو تأجيل محاضرة بدون إخطار مسبق",
    "المحتوى العلمي مخالف لوصف الكورس المعلن",
    "عدم الالتزام بوضع لوجو آفاق في الأونلاين أو البنر في الأوفلاين",
    "سوء معاملة أو إساءة داخل القاعة الأونلاين أو الشات الجماعي"
  ],
  company: [
    "طلب رسوم أو أموال غير معلنة / شبهة نصب",
    "وظيفة أو عرض سفر وهمي أو بيانات مضللة",
    "عدم الالتزام بميعاد المقابلة أو تفاصيل العرض",
    "إساءة استخدام بيانات المتقدمين (الـ CV / رقم الهاتف)",
    "مخالفة معايير وضوابط منصة آفاق"
  ],
  person: [
    "بيانات مزورة أو انتحال صفة في الـ CV",
    "إزعاج أو إساءة لفظية في الشات أو المحاضرة",
    "عدم حضور مقابلات متكرر بعد تأكيد الحضور",
    "نشر محتوى غير لائق أو إعلانات مخالفة"
  ]
};

function openReportModal({ targetType, targetId, targetName, courseId = null, onSubmit }) {
  const reasons = AFAQ_REPORT_REASONS[targetType] || AFAQ_REPORT_REASONS.person;
  const typeLabel = targetType === "course"
    ? "بلاغ على كورس / مدرب / أكاديمية"
    : targetType === "company"
      ? "بلاغ على شركة / مكتب إلحاق عمالة / سياحة"
      : "بلاغ على مستخدم";

  const freezeNote = targetType === "course"
    ? `<div style="background:#fff8e1;border:1px solid #f0c36d;padding:10px;border-radius:10px;font-size:13px;margin-bottom:12px;">
         ⚠️ الدفع يتم عبر منصة آفاق فقط. عند إرسال بلاغ على كورس، يتم <strong>تجميد مبلغ الكورس المعلّق مؤقتاً</strong> لحين مراجعة الإدارة للسجلات والشات والفصل في البلاغ.
       </div>`
    : "";

  const html = `
    ${freezeNote}
    <p style="margin-top:0;"><strong>الجهة المُبلَّغ عنها:</strong> ${targetName}</p>
    <label style="display:block;font-weight:700;margin-bottom:6px;">اختر سبب البلاغ:</label>
    <select id="afaqReportReason" style="width:100%;padding:10px;border:1.5px solid #cbd4e1;border-radius:10px;margin-bottom:12px;font-family:inherit;">
      ${reasons.map(r => `<option value="${r}">${r}</option>`).join("")}
      <option value="سبب آخر">سبب آخر (يرجى التوضيح بالأسفل)</option>
    </select>
    <label style="display:block;font-weight:700;margin-bottom:6px;">تفاصيل إضافية (اختياري):</label>
    <textarea id="afaqReportDetails" rows="4" placeholder="اكتب تفاصيل المشكلة بوضوح..."
      style="width:100%;padding:10px;border:1.5px solid #cbd4e1;border-radius:10px;margin-bottom:14px;font-family:inherit;"></textarea>
    <button class="afaq-btn afaq-btn-danger" id="afaqReportSubmitBtn">🚨 إرسال البلاغ لإدارة منصة آفاق</button>
  `;

  openAfaqModal(`🚩 ${typeLabel}`, html);

  document.getElementById("afaqReportSubmitBtn").onclick = async () => {
    const payload = {
      id: "REP-" + Date.now().toString().slice(-5),
      targetType,
      targetId,
      targetName,
      courseId,
      reason: document.getElementById("afaqReportReason").value,
      details: document.getElementById("afaqReportDetails").value.trim(),
      autoFreezePendingCourseFunds: targetType === "course",
      status: "open",
      createdAt: new Date().toLocaleString("ar-EG")
    };
    AFAQ_REPORTS_LOG.unshift(payload);
    if (onSubmit) await onSubmit(payload);
    closeAfaqModal();
    renderReportsLog();
  };
}

function demoOpenReport(type) {
  const names = {
    course: "كورس إدارة المواقع — أكاديمية النيل",
    company: "مكتب الرواد لإلحاق العمالة بالخارج",
    person: "حساب مستخدم: أحمد محمود"
  };
  openReportModal({ targetType: type, targetId: "demo-" + type, targetName: names[type] });
}

function renderReportsLog() {
  const box = document.getElementById("reportsLogBox");
  if (!box || !AFAQ_REPORTS_LOG.length) return;
  box.innerHTML = `<h3 class="section-title">سجل البلاغات المرسلة (معاينة لوحة الإدارة)</h3>` +
    AFAQ_REPORTS_LOG.map(r => `
      <div class="info-card" style="margin-bottom:10px;border-inline-start:4px solid #c62828;">
        <strong>${r.id} — ${r.targetName}</strong>
        <p style="margin:6px 0;"><strong>السبب:</strong> ${r.reason}</p>
        ${r.details ? `<p style="margin:0 0 6px;"><strong>التفاصيل:</strong> ${r.details}</p>` : ""}
        ${r.autoFreezePendingCourseFunds ? `<span class="status-chip status-pending">🔒 تم تجميد الرصيد المعلّق للكورس تلقائياً</span>` : ""}
      </div>
    `).join("");
}

/* ---------- 6. الشروط والأحكام وجدول الرسوم وسياسة الاسترداد ---------- */
const AFAQ_TERMS_SECTIONS = {
  trainers: `
    <h4>شروط المدربين والأكاديميات ومراكز التدريب</h4>
    <ul>
      <li><strong>اعتماد الكورسات:</strong> لا يُنشر أي كورس (أونلاين مباشر أو أوفلاين) إلا بعد مراجعة وموافقة إدارة منصة آفاق.</li>
      <li><strong>تسليم البريزنتيشن:</strong> يُفضّل رفعه قبل المحاضرة بـ <strong>3 إلى 7 أيام</strong>، والحد الأقصى الإجباري <strong>48 ساعة</strong> قبل البدء (أونلاين وأوفلاين). عند التأخر يظهر إشعار فوري للإدارة لتقرير الاستمرار أو الإيقاف.</li>
      <li><strong>الهوية البصرية (إجباري):</strong> وضع <strong>لوجو منصة آفاق الرسمي</strong> داخل شرائح البريزنتيشن في الأونلاين، ووضع <strong>بنر آفاق الرسمي</strong> في قاعة التدريب للأوفلاين.</li>
      <li><strong>الشهادات:</strong> تصدر باسم منصة آفاق؛ ويُذكر <em>«بالشراكة مع [اسم المركز]»</em> للأكاديميات ومراكز التدريب فقط، ولا يُذكر اسم المدرب الفردي نهائياً.</li>
      <li><strong>العمولة والسحب:</strong> عمولة آفاق <strong>15%</strong>، والمستحقات تنزل كـ <strong>رصيد معلّق</strong> وتتحول لقابل للسحب بعد انتهاء الكورس. السحب حصري للمدربين والأكاديميات (بنك أو محفظة إلكترونية بنفس الاسم المسجل) والتحويل خلال <strong>يوم عمل واحد</strong>.</li>
    </ul>`,
  companies: `
    <h4>شروط الشركات ومكاتب إلحاق العمالة ومكاتب السياحة</h4>
    <ul>
      <li><strong>النشر والمصداقية:</strong> يُسمح بالنشر المباشر مع المسؤولية الكاملة عن صحة الوظائف وعروض السفر وحجوزات الطيران والأسعار.</li>
      <li><strong>التوثيق:</strong> يمكن رفع السجل التجاري أو الترخيص (للإدارة فقط) للحصول على شارة <strong>«موثّق ✓»</strong>.</li>
      <li><strong>سرية البيانات والتقييمات:</strong> يُحظر إساءة استخدام بيانات الـ CV والهواتف، والتقييم مقتصر على من قدّم أو حجز فعلياً عبر المنصة.</li>
      <li><strong>الإعلانات المميزة:</strong> تثبيت الإعلان المميز لمدة <strong>7 أيام مقابل 100 ج.م</strong> يُخصم من المحفظة ولا يُسترد بعد التفعيل.</li>
    </ul>`,
  users: `
    <h4>شروط الباحثين عن عمل والمتدربين</h4>
    <ul>
      <li><strong>دقة البيانات:</strong> الالتزام بكتابة الاسم الرباعي بالإنجليزية بدقة لأنه يُطبع تلقائياً على الشهادات.</li>
      <li><strong>استحقاق الشهادة:</strong> في الأونلاين يُحتسب الحضور تلقائياً بالساعات والدقائق، ويُشترط حضور <strong>75% فأكتر</strong> للتأهل للاعتماد.</li>
      <li><strong>الشهادة الورقية:</strong> طلب النسخة المطبوعة والمختومة بختم آفاق الحقيقي مقابل <strong>300 ج.م</strong>، وتُحدَّث حالتها في التحقق (QR).</li>
    </ul>`,
  refund: `
    <h4>الدفع الإلكتروني (Paymob) وسياسة الاسترداد</h4>
    <ul>
      <li><strong>الإيداع الأوتوماتيك:</strong> شحن المحفظة يتم فوراً عبر بوابة <strong>Paymob</strong> (Visa / Mastercard والمحافظ الإلكترونية).</li>
      <li><strong>استرداد كامل 100%:</strong> في حال إلغاء الكورس من جهة التدريب أو الإدارة، أو طلب المتدرب الإلغاء قبل بدء الكورس بـ <strong>48 ساعة على الأقل</strong>.</li>
      <li><strong>بعد البدء أو خلال أقل من 48 ساعة:</strong> لا يُسترد المبلغ تلقائياً إلا عند ثبوت مخالفة عبر بلاغ رسمي، حيث تُجمّد الإدارة مبلغ الكورس المعلّق وتفصل فيه.</li>
      <li><strong>الخدمات المنفّذة:</strong> رسوم الإعلانات المميزة والاشتراكات والشهادات الورقية غير قابلة للاسترداد بعد بدء التنفيذ.</li>
    </ul>`,
  moderation: `
    <h4>الرقابة الإدارية ونظام الإنذارات والحظر (1 – 2 – 3)</h4>
    <ul>
      <li><strong>الرقابة والتدخل:</strong> يحق لإدارة منصة آفاق مراجعة المنشورات والمحادثات والمحاضرات المباشرة، والتدخل بالكتابة باسم <strong>«إدارة منصة آفاق»</strong>، وتجميد أو تعديل أو حذف أي منشور مخالف مع حفظه في الأرشيف الدائم.</li>
      <li><strong>الإنذارات المتدرجة:</strong> الإنذار الأول والثاني تنبيه رسمي مسجّل، و<strong>الإنذار الثالث يؤدي لحظر (بلوك) الحساب</strong>.</li>
      <li><strong>الحظر الفوري:</strong> يحق للإدارة التجميد الفوري للرصيد أو الحظر المباشر في حالات النصب، التزوير، أو طلب أموال خارج المنصة.</li>
    </ul>`
};

function openTermsModal(defaultTab = "trainers") {
  const tabs = [
    ["trainers", "المدربون والأكاديميات"],
    ["companies", "الشركات والسياحة"],
    ["users", "المستخدمون"],
    ["refund", "الدفع والاسترداد"],
    ["moderation", "الرقابة والإنذارات"]
  ];

  const html = `
    <div class="terms-tabs">
      ${tabs.map(([id, label]) => `<button class="terms-tab ${id === defaultTab ? "active" : ""}" data-tab="${id}">${label}</button>`).join("")}
    </div>
    <div id="afaqTermsBody" class="terms-box">${AFAQ_TERMS_SECTIONS[defaultTab]}</div>
  `;
  openAfaqModal("📜 الشروط والأحكام والرسوم والاسترداد — منصة آفاق", html);

  document.querySelectorAll(".terms-tab").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".terms-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("afaqTermsBody").innerHTML = AFAQ_TERMS_SECTIONS[btn.dataset.tab];
    };
  });
}

/* ---------- 7. رفع وتنزيل لوجو الأونلاين وبنر الأوفلاين (إدارة + مدربين) ---------- */
function openAdminBrandAssetsModal() {
  const html = `
    <p style="margin-top:0;color:#445;">ارفع أو حدّث الملفات التي تظهر في لوحة المدربين والأكاديميات للتحميل (تقدر ترفع بنر الأوفلاين وقت ما تجهّزه بالـ QR ولينك Google Play):</p>
    <div style="margin-bottom:14px;">
      <label style="display:block;font-weight:700;margin-bottom:6px;">1. لوجو البريزنتيشن (للأونلاين):</label>
      <input id="adminOnlineLogoInput" type="file" accept="image/*" />
    </div>
    <div style="margin-bottom:16px;">
      <label style="display:block;font-weight:700;margin-bottom:6px;">2. بنر القاعات الأوفلاين (بالـ QR ولينك التطبيق):</label>
      <input id="adminOfflineBannerInput" type="file" accept="image/*" />
    </div>
    <button class="afaq-btn afaq-btn-primary" id="saveAdminBrandBtn">💾 حفظ وتحديث للمدربين والمراكز</button>
  `;
  openAfaqModal("🎨 إدارة لوجو وبنر المدربين والمراكز", html);

  const readAsDataUrl = file => new Promise(res => {
    if (!file) return res(null);
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.readAsDataURL(file);
  });

  document.getElementById("saveAdminBrandBtn").onclick = async () => {
    const logoData = await readAsDataUrl(document.getElementById("adminOnlineLogoInput").files[0]);
    const bannerData = await readAsDataUrl(document.getElementById("adminOfflineBannerInput").files[0]);
    if (logoData) {
      AFAQ_ASSETS.trainerOnlineLogoUrl = logoData;
      localStorage.setItem("afaq_online_logo_url", logoData);
    }
    if (bannerData) {
      AFAQ_ASSETS.trainerOfflineBannerUrl = bannerData;
      localStorage.setItem("afaq_offline_banner_url", bannerData);
    }
    closeAfaqModal();
    alert("تم حفظ وتحديث ملفات الهوية وظهرت فوراً للمدربين والأكاديميات.");
  };
}

function openTrainerDownloadsModal() {
  const bannerBlock = AFAQ_ASSETS.trainerOfflineBannerUrl
    ? `<img src="${AFAQ_ASSETS.trainerOfflineBannerUrl}" style="max-width:100%;max-height:180px;border-radius:10px;border:1px solid #ddd;margin-bottom:8px;display:block;" />
       <a class="afaq-btn afaq-btn-gold" style="text-decoration:none;display:inline-block;" href="${AFAQ_ASSETS.trainerOfflineBannerUrl}" download="afaq-offline-banner.jpg">📥 تحميل بنر قاعات الأوفلاين</a>`
    : `<p style="color:#9a6700;background:#fff8e1;padding:10px;border-radius:8px;">سيتم رفع بنر قاعات الأوفلاين من قِبل إدارة منصة آفاق فور إضافة كود التطبيق.</p>`;

  const html = `
    <div style="margin-bottom:18px;">
      <h4 style="margin:0 0 8px;">1. لوجو آفاق الرسمي (إجباري في شرائح البريزنتيشن الأونلاين):</h4>
      <img src="${AFAQ_ASSETS.trainerOnlineLogoUrl}" style="width:100px;height:100px;object-fit:contain;border:1px solid #ddd;border-radius:10px;padding:6px;display:block;margin-bottom:8px;" />
      <a class="afaq-btn afaq-btn-primary" style="text-decoration:none;display:inline-block;" href="${AFAQ_ASSETS.trainerOnlineLogoUrl}" download="afaq-logo.jpg">📥 تحميل اللوجو الرسمي</a>
    </div>
    <div>
      <h4 style="margin:0 0 8px;">2. بنر آفاق الرسمي (إجباري في قاعات الأوفلاين):</h4>
      ${bannerBlock}
    </div>
  `;
  openAfaqModal("📥 ملفات الهوية البصرية للمدربين والأكاديميات", html);
}

/* ---------- مساعد النوافذ (Modal Helper) ---------- */
function ensureAfaqModalContainer() {
  if (document.getElementById("afaqModalBackdrop")) return;
  const el = document.createElement("div");
  el.id = "afaqModalBackdrop";
  el.className = "afaq-modal-backdrop";
  el.innerHTML = `
    <div class="afaq-modal">
      <div class="afaq-modal-header">
        <h3 id="afaqModalTitle" style="margin:0;color:#0f2544;font-size:17px;"></h3>
        <button class="afaq-close-btn" onclick="closeAfaqModal()">×</button>
      </div>
      <div id="afaqModalContent"></div>
    </div>
  `;
  el.addEventListener("click", e => { if (e.target === el) closeAfaqModal(); });
  document.body.appendChild(el);
}

function openAfaqModal(title, contentHTML) {
  ensureAfaqModalContainer();
  document.getElementById("afaqModalTitle").innerHTML = title;
  document.getElementById("afaqModalContent").innerHTML = contentHTML;
  document.getElementById("afaqModalBackdrop").classList.add("open");
}

function closeAfaqModal() {
  stopQrCamera();
  const el = document.getElementById("afaqModalBackdrop");
  if (el) el.classList.remove("open");
}

/* ---------- التشغيل التلقائي + التقاط كود QR من الرابط ---------- */
window.addEventListener("DOMContentLoaded", () => {
  renderAdminCertsList();
  const params = new URLSearchParams(window.location.search);
  const verifyCode = params.get("verify");
  if (verifyCode) openCertVerifyModal(verifyCode);
});
