/* ===== Afaq PRO UX Module (Splash + Android Back Handler + AI Support Assistant) ===== */
(function () {
  if (window.__AFAQ_UX_LOADED__) return;
  window.__AFAQ_UX_LOADED__ = true;

  const isEn = () => (document.documentElement.lang || "ar").toLowerCase().startsWith("en");

  // 1. حقن الستايل المخصص للشاشة الافتتاحية والدعم الفني الذكي
  const style = document.createElement("style");
  style.id = "afaq-ux-styles";
  style.textContent = `
    /* شاشة البداية الاحترافية بدون حواف بيضاء */
    #afaqSplash {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: radial-gradient(circle at 50% 34%, #163A6B 0%, #0B1F3A 60%, #061224 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 28px 22px;
      transition: opacity 0.45s ease, visibility 0.45s ease;
      overflow: hidden;
    }
    #afaqSplash.hide {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }
    #afaqSplash::before {
      content: "";
      position: absolute;
      width: 280px;
      height: 280px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(212, 175, 55, 0.24) 0%, rgba(212, 175, 55, 0) 70%);
      top: 22%;
      pointer-events: none;
      animation: afaqPulse 2.4s ease-in-out infinite;
    }
    .afaq-splash-ring {
      position: relative;
      width: 118px;
      height: 118px;
      border-radius: 50%;
      padding: 4px;
      background: linear-gradient(135deg, #F5D76E 0%, #D4AF37 50%, #9E7B1C 100%);
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.42), 0 0 28px rgba(212, 175, 55, 0.28);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 20px;
      animation: afaqPop 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .afaq-splash-inner {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: radial-gradient(circle, #FFFFFF 64%, #EEF3FA 100%);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 10px;
    }
    .afaq-splash-inner img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 50%;
    }
    .afaq-splash-brand {
      font-size: 27px;
      font-weight: 800;
      letter-spacing: 0.3px;
      background: linear-gradient(90deg, #FFFFFF 0%, #F7DF8B 55%, #FFFFFF 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin: 0 0 8px;
    }
    .afaq-splash-slogan {
      font-size: 14px;
      font-weight: 700;
      color: #E2E8F0;
      margin: 0 0 5px;
      line-height: 1.6;
    }
    .afaq-splash-sub {
      font-size: 11.5px;
      color: #F3D574;
      letter-spacing: 0.4px;
      margin: 0 0 24px;
      opacity: 0.92;
    }
    .afaq-splash-bar {
      width: 150px;
      height: 3.5px;
      background: rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      overflow: hidden;
    }
    .afaq-splash-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, #D4AF37, #FFF0B3);
      animation: afaqLoad 1.35s ease forwards;
    }
    .afaq-splash-foot {
      position: absolute;
      bottom: 22px;
      font-size: 11px;
      color: rgba(226, 232, 240, 0.65);
    }
    @keyframes afaqPop {
      0% { transform: scale(0.76); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes afaqPulse {
      0%, 100% { transform: scale(1); opacity: 0.7; }
      50% { transform: scale(1.14); opacity: 1; }
    }
    @keyframes afaqLoad {
      0% { width: 0%; }
      65% { width: 78%; }
      100% { width: 100%; }
    }

    /* زر مساعد آفاق الذكي العائم */
    #afaqAiFab {
      position: fixed;
      bottom: 76px;
      inset-inline-end: 14px;
      z-index: 8400;
      display: flex;
      align-items: center;
      gap: 7px;
      background: linear-gradient(135deg, #0B1F3A 0%, #1B437A 100%);
      color: #FFFFFF;
      border: 1.5px solid rgba(212, 175, 55, 0.85);
      border-radius: 999px;
      padding: 9px 14px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      box-shadow: 0 8px 24px rgba(11, 31, 58, 0.34);
      cursor: pointer;
      transition: transform 0.18s ease, box-shadow 0.2s ease;
    }
    #afaqAiFab:active { transform: scale(0.95); }
    .afaq-ai-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #22C55E;
      box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.28);
    }

    /* نافذة محادثة الدعم الفني الذكي */
    #afaqAiDrawer {
      position: fixed;
      inset: 0;
      z-index: 9500;
      background: rgba(6, 18, 36, 0.56);
      backdrop-filter: blur(4px);
      display: none;
      align-items: flex-end;
      justify-content: center;
    }
    #afaqAiDrawer.open { display: flex; }
    .afaq-ai-sheet {
      width: 100%;
      max-width: 520px;
      height: 84vh;
      max-height: 680px;
      background: #F8FAFC;
      border-radius: 22px 22px 0 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 -10px 34px rgba(11, 31, 58, 0.28);
      animation: afaqSlideUp 0.24s ease;
    }
    @keyframes afaqSlideUp {
      from { transform: translateY(36px); opacity: 0.4; }
      to { transform: translateY(0); opacity: 1; }
    }
    .afaq-ai-header {
      background: linear-gradient(135deg, #0B1F3A 0%, #163A6B 100%);
      color: #FFFFFF;
      padding: 13px 15px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid rgba(212, 175, 55, 0.45);
    }
    .afaq-ai-title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .afaq-ai-avatar {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: rgba(212, 175, 55, 0.18);
      border: 1.5px solid #D4AF37;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 19px;
    }
    .afaq-ai-close {
      background: rgba(255, 255, 255, 0.14);
      border: none;
      color: #FFFFFF;
      width: 32px;
      height: 32px;
      border-radius: 10px;
      font-size: 16px;
      cursor: pointer;
    }
    .afaq-ai-chips {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding: 9px 12px;
      background: #FFFFFF;
      border-bottom: 1px solid #E2E8F0;
      scrollbar-width: none;
    }
    .afaq-ai-chips::-webkit-scrollbar { display: none; }
    .afaq-ai-chip {
      flex: 0 0 auto;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      color: #0B1F3A;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      padding: 6px 11px;
      border-radius: 999px;
      cursor: pointer;
    }
    .afaq-ai-messages {
      flex: 1;
      overflow-y: auto;
      padding: 13px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .afaq-msg {
      max-width: 86%;
      padding: 10px 13px;
      border-radius: 15px;
      font-size: 13px;
      line-height: 1.65;
      white-space: pre-line;
      word-break: break-word;
    }
    .afaq-msg.bot {
      align-self: flex-start;
      background: #FFFFFF;
      color: #0F172A;
      border: 1px solid #E2E8F0;
      border-start-start-radius: 4px;
      box-shadow: 0 2px 8px rgba(11, 31, 58, 0.04);
    }
    .afaq-msg.user {
      align-self: flex-end;
      background: #0B1F3A;
      color: #FFFFFF;
      border-start-end-radius: 4px;
    }
    .afaq-msg-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .afaq-msg-btn {
      background: #EFF6FF;
      color: #1E3A8A;
      border: 1px solid #BFDBFE;
      border-radius: 9px;
      padding: 5px 10px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .afaq-ai-inputbar {
      display: flex;
      gap: 7px;
      padding: 10px 12px;
      background: #FFFFFF;
      border-top: 1px solid #E2E8F0;
    }
    .afaq-ai-inputbar input {
      flex: 1;
      border: 1.5px solid #CBD5E1;
      border-radius: 12px;
      padding: 10px 12px;
      font-family: inherit;
      font-size: 13px;
      outline: none;
    }
    .afaq-ai-inputbar input:focus { border-color: #0B1F3A; }
    .afaq-ai-send {
      background: #0B1F3A;
      color: #FFFFFF;
      border: none;
      border-radius: 12px;
      padding: 0 16px;
      font-family: inherit;
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
    }
    .afaq-ticket-box {
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      border-radius: 12px;
      padding: 10px;
      margin-top: 8px;
    }
    .afaq-ticket-box textarea, .afaq-ticket-box input {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 7px 9px;
      font-family: inherit;
      font-size: 12.5px;
      margin-bottom: 6px;
      background: #FFFFFF;
    }
    @media print {
      #afaqSplash, #afaqAiFab, #afaqAiDrawer { display: none !important; }
    }
  `;
  document.head.appendChild(style);

  // دالة توست آمنة
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(window.__afaqToastTimer);
    window.__afaqToastTimer = setTimeout(() => el.classList.add("hidden"), 2300);
  }

  // ===== 2. الشاشة الافتتاحية الاحترافية (Splash Screen) =====
  function mountSplash() {
    if (document.getElementById("afaqSplash")) return;
    const splash = document.createElement("div");
    splash.id = "afaqSplash";
    splash.innerHTML = `
      <div class="afaq-splash-ring">
        <div class="afaq-splash-inner">
          <img src="./logo.jpg" alt="آفاق | Afaq" />
        </div>
      </div>
      <h1 class="afaq-splash-brand">آفاق | Afaq</h1>
      <p class="afaq-splash-slogan">بوابتك الموثّقة للتوظيف والسفر والتدريب الاحترافي</p>
      <p class="afaq-splash-sub">Verified Careers • Trusted Agencies • Live Courses</p>
      <div class="afaq-splash-bar"><div class="afaq-splash-fill"></div></div>
      <div class="afaq-splash-foot">ثقة • شفافية • اعتماد رسمي</div>
    `;
    document.body.prepend(splash);

    const hideSplash = () => {
      splash.classList.add("hide");
      setTimeout(() => splash.remove(), 500);
    };
    setTimeout(hideSplash, 1450);
  }

  // ===== 3. نظام زر الرجوع الذكي لأندرويد (يمنع الخروج المفاجئ) =====
  function setupSmartBackNavigation() {
    let lastBackTime = 0;
    let allowRealExit = false;

    try {
      history.replaceState({ afaqRoot: true }, "", location.href);
      history.pushState({ afaqGuard: true }, "", location.href);
    } catch (_) {}

    function closeTopModal() {
      const openModals = Array.from(document.querySelectorAll(".modal:not(.hidden)"));
      if (!openModals.length) return false;
      const topModal = openModals[openModals.length - 1];
      const closeBtn = topModal.querySelector(".close-modal");
      if (closeBtn) {
        closeBtn.click();
      } else {
        topModal.classList.add("hidden");
      }
      return true;
    }

    function stepBackInAgencies() {
      const sec = document.getElementById("tab-agencies");
      if (!sec || !sec.classList.contains("active")) return false;
      const internalBack = sec.querySelector(".fb-cover-back, [data-back], .back-btn");
      if (internalBack) {
        internalBack.click();
        return true;
      }
      const homeNav = document.querySelector('.bottom-nav .nav-item[data-tab="home"]');
      if (homeNav) homeNav.click();
      return true;
    }

    function goToHomeTab() {
      const activeTab = document.querySelector(".tab-view.active");
      if (!activeTab || activeTab.id === "tab-home") return false;
      const homeNav = document.querySelector('.bottom-nav .nav-item[data-tab="home"]');
      if (homeNav) {
        homeNav.click();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      }
      return false;
    }

    window.addEventListener("popstate", () => {
      if (allowRealExit) return;

      // 1) إغلاق نافذة الدعم الذكي لو مفتوحة
      const aiDrawer = document.getElementById("afaqAiDrawer");
      if (aiDrawer && aiDrawer.classList.contains("open")) {
        aiDrawer.classList.remove("open");
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      // 2) إغلاق أي نافذة منبثقة (Modal) مفتوحة (شهادات، تسجيل، محاضرة لايف، شروط...)
      if (closeTopModal()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      // 3) الرجوع من صفحة مكتب أو قسم فرعي
      if (stepBackInAgencies()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      // 4) الرجوع للرئيسية من أي تبويب آخر (طلباتي، الوظائف، الدردشة، حسابي)
      if (goToHomeTab()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      // 5) نحن في الرئيسية بالفعل -> طلب ضغطة ثانية للتأكيد قبل الخروج
      const now = Date.now();
      if (now - lastBackTime < 2200) {
        allowRealExit = true;
        history.back();
        return;
      }

      lastBackTime = now;
      showToast(isEn() ? "Press Back again to exit Afaq" : "اضغط رجوع مرة أخرى للخروج من آفاق");
      history.pushState({ afaqGuard: true }, "", location.href);
    });
  }

  // ===== 4. مساعد الدعم الفني الذكي (AI Support Assistant) =====
  function normalizeAr(txt) {
    return String(txt || "")
      .toLowerCase()
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[\u064B-\u065F]/g, "")
      .trim();
  }

  const KB = [
    {
      keys: ["توثيق", "اوثق", "موثق", "مستند", "ترخيص", "سجل تجاري", "بطاقه ضريبيه", "verify", "verification"],
      replyAr: "لتوثيق حساب شركتك أو مكتبك أو حساب المدرب على آفاق:\n1) افتح تبويب «حسابي».\n2) ارفع صورة الترخيص الرسمي أو السجل التجاري والهوية.\n3) يراجع فريق التوثيق الطلب خلال 24 ساعة وتظهر شارة التوثيق الرسمية على صفحتك.",
      replyEn: "To verify your agency, company, or trainer account:\n1) Open the 'Account' tab.\n2) Upload your official license/ID documents.\n3) Our team reviews within 24h and activates your Verified Badge.",
      actions: [{ labelAr: "فتح حسابي للتوثيق", labelEn: "Open Account", fn: () => document.querySelector('.nav-item[data-tab="account"]')?.click() }]
    },
    {
      keys: ["شهاده", "شهادات", "qr", "كود", "فحص", "تحقق", "مضروبه", "مزوره", "certificate"],
      replyAr: "أي شهادة صادرة من منصة آفاق عليها كود QR رسمي ورقم تسلسلي فريد.\nتقدر تتحقق منها فوراً بالكاميرا أو من صورة الشهادة أو بإدخال الكود يدوياً بدون حتى تسجيل دخول.",
      replyEn: "Every Afaq certificate carries an official QR code and serial number. You can verify it instantly via camera, image upload, or manual code.",
      actions: [{ labelAr: "📷 فتح ماسح QR الآن", labelEn: "📷 Open QR Scanner", fn: () => document.getElementById("btnVerifyCert")?.click() }]
    },
    {
      keys: ["كورس", "كورسات", "محاضر", "محاضره", "لايف", "اونلاين", "زوم", "مدرب", "اكاديميه", "ميعاد", "جدول", "course", "lecture", "live"],
      replyAr: "الكورسات على آفاق بتظهر بجدول محاضرات كامل (الأيام، المواعيد بالساعة، أونلاين داخل قاعة آفاق اللايف أو أوفلاين بالعنوان).\nداخل المحاضرة اللايف يوجد فيديو وصوت وعرض شرائح Presentation وشات مباشر ورفع يد وتسجيل حضور تلقائي للشهادة.",
      replyEn: "Afaq courses display full lecture schedules (days, times, online in Afaq Live Room or offline with location), synced slides, live chat, hand raise, and automatic attendance.",
      actions: [{ labelAr: "استعراض الكورسات", labelEn: "Browse Courses", fn: () => document.querySelector('.nav-item[data-tab="home"]')?.click() }]
    },
    {
      keys: ["وظيف", "وظايف", "شغل", "تقديم", "سيره", "cv", "سي في", "بورتفوليو", "عمل", "job", "career"],
      replyAr: "للتقديم على الوظائف الموثّقة:\n1) جهّز ملفك الشخصي والـ CV من تبويب «حسابي».\n2) ادخل تبويب «الوظائف» وفلتر حسب الدولة أو التخصص وقدّم بضغطة واحدة، وتابع حالة طلبك من «طلباتي».",
      replyEn: "Complete your CV in 'Account', browse verified openings in 'Jobs', apply with one tap, and track status under 'My Requests'.",
      actions: [
        { labelAr: "💼 فتح الوظائف", labelEn: "💼 Open Jobs", fn: () => document.querySelector('.nav-item[data-tab="jobs"]')?.click() },
        { labelAr: "📋 طلباتي", labelEn: "📋 My Requests", fn: () => document.querySelector('.nav-item[data-tab="requests"]')?.click() }
      ]
    },
    {
      keys: ["مكتب", "مكاتب", "الحاق", "عمالة", "سفر", "سياحه", "تاشيره", "فيزا", "نصب", "agency", "tourism", "visa"],
      replyAr: "كل مكاتب إلحاق العمالة والسياحة وخدمات السفر لها صفحات رسمية موثّقة على آفاق تعرض فيها منشوراتها وخدماتها وتقييمات العملاء الحقيقية.\nنصيحة أمان: لا تدفع أي مبالغ خارج القنوات الرسمية وتأكد من شارة التوثيق قبل التعامل.",
      replyEn: "Verified labor, tourism, and travel agencies have official pages with posts, services, and real reviews. Always check the Verified Badge before paying.",
      actions: [{ labelAr: "تصفح المكاتب الموثّقة", labelEn: "Browse Agencies", fn: () => document.querySelector('.nav-item[data-tab="home"]')?.click() }]
    },
    {
      keys: ["فلوس", "دفع", "اشتراك", "محفظه", "استرداد", "رسوم", "سعر", "باقه", "فودافون", "paymob", "refund", "wallet", "price"],
      replyAr: "جميع الرسوم وجدول الباقات وسياسة الاسترداد موضّحة بشفافية كاملة داخل شروط وأحكام المنصة، وتقدر تتابع رصيد محفظتك ومعاملاتك من تبويب «حسابي».",
      replyEn: "All fees, packages, and refund policies are transparently listed in our Terms & Refund Policy, and your wallet balance is in 'Account'.",
      actions: [{ labelAr: "📜 عرض جدول الرسوم والاسترداد", labelEn: "📜 Fees & Refund Policy", fn: () => document.getElementById("btnOpenTermsFromAuth")?.click() || document.querySelector('[data-open-terms]')?.click() }]
    },
    {
      keys: ["دخول", "حساب", "باسورد", "كلمه السر", "كلمة المرور", "تسجيل", "نسيت", "login", "password", "register"],
      replyAr: "تقدر تسجل الدخول بحساب Google مباشرة أو بالبريد الإلكتروني وكلمة المرور.\nلو نسيت كلمة المرور، اضغط «نسيت كلمة المرور؟» من نافذة الدخول وهيوصلك رابط إعادة التعيين على إيميلك فوراً.",
      replyEn: "Sign in via Google or Email/Password. If you forgot your password, tap 'Forgot password?' inside the Login modal to receive a reset link.",
      actions: [{ labelAr: "🔐 فتح تسجيل الدخول", labelEn: "🔐 Open Login", fn: () => document.getElementById("btnAuthHeader")?.click() || document.querySelector('.nav-item[data-tab="account"]')?.click() }]
    },
    {
      keys: ["حذف", "امسح", "الغاء الحساب", "خصوصيه", "بياناتي", "delete", "privacy"],
      replyAr: "يمكنك طلب حذف حسابك وبياناتك نهائياً أو مراجعة سياسة الخصوصية في أي وقت من الروابط الرسمية أسفل الصفحة الرئيسية أو من تبويب «حسابي».",
      replyEn: "You can request permanent account deletion or view our Privacy Policy anytime from the Home footer or your Account tab.",
      actions: [
        { labelAr: "سياسة الخصوصية", labelEn: "Privacy Policy", fn: () => window.open("./privacy.html", "_blank") },
        { labelAr: "صفحة حذف الحساب", labelEn: "Delete Account", fn: () => window.open("./delete-account.html", "_blank") }
      ]
    },
    {
      keys: ["شكوي", "شكوى", "بلاغ", "مشكله", "عطل", "موظف", "تواصل", "بشري", "خدمه العملاء", "دعم", "complaint", "support", "human", "agent", "bug"],
      replyAr: "أنا هنا لمساعدتك فوراً، ولو محتاج موظف من فريق خدمة عملاء آفاق يتواصل معاك أو عندك شكوى محددة، افتح تذكرة دعم دلوقتي وهيوصلك رقم متابعة فوري وتظهر لفريق خدمة العملاء في الإدارة.",
      replyEn: "Need a human support specialist or want to file a complaint? Open a support ticket below and receive an instant tracking ID.",
      openTicket: true
    }
  ];

  function getAiReply(text) {
    const clean = normalizeAr(text);
    if (!clean) return null;

    if (/^(سلام|اهلا|مرحبا|ازيك|صباح|مساء|hi|hello|hey)/.test(clean)) {
      return {
        text: isEn()
          ? "Welcome to Afaq Smart Support! Ask me anything about verification, verified jobs, live courses, QR certificates, agencies, or fees."
          : "أهلاً بيك في مساعد آفاق الذكي! 👋\nاسألني عن أي حاجة تخص: توثيق الحساب، الوظائف، الكورسات والمحاضرات اللايف، فحص شهادات QR، المكاتب، أو الرسوم والاسترداد.",
        actions: []
      };
    }

    let best = null;
    let bestScore = 0;
    for (const item of KB) {
      let score = 0;
      for (const k of item.keys) {
        if (clean.includes(normalizeAr(k))) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }

    if (best) {
      return {
        text: isEn() ? best.replyEn : best.replyAr,
        actions: best.actions || [],
        openTicket: !!best.openTicket
      };
    }

    return {
      text: isEn()
        ? "Thanks for your question! I didn't find an exact automatic answer for this specific case. You can choose a quick topic above or send a direct ticket to Afaq Support Team."
        : "شكراً لسؤالك! عشان أفيدك بأدق إجابة ممكن تختار موضوع من الاختصارات اللي فوق، أو تسيب استفسارك في تذكرة دعم فني وهيرد عليك موظف خدمة العملاء فوراً.",
      actions: [],
      openTicket: true
    };
  }

  function mountAiAssistant() {
    if (document.getElementById("afaqAiFab")) return;

    const fab = document.createElement("button");
    fab.id = "afaqAiFab";
    fab.type = "button";
    fab.innerHTML = `<span class="afaq-ai-dot"></span><span>🤖 دعم آفاق AI</span>`;
    document.body.appendChild(fab);

    const drawer = document.createElement("div");
    drawer.id = "afaqAiDrawer";
    drawer.innerHTML = `
      <div class="afaq-ai-sheet">
        <div class="afaq-ai-header">
          <div class="afaq-ai-title-wrap">
            <div class="afaq-ai-avatar">🤖</div>
            <div>
              <div style="font-weight:800;font-size:14.5px">مساعد آفاق الذكي (AI)</div>
              <div style="font-size:11px;color:#CBD5E1">رد فوري 24/7 + تحويل لفريق خدمة العملاء</div>
            </div>
          </div>
          <button type="button" class="afaq-ai-close" id="afaqAiClose">✕</button>
        </div>
        <div class="afaq-ai-chips" id="afaqAiChips">
          <button type="button" class="afaq-ai-chip" data-q="إزاي أوثّق حسابي؟">✅ التوثيق</button>
          <button type="button" class="afaq-ai-chip" data-q="إزاي أتحقق من شهادة QR؟">🎓 شهادات QR</button>
          <button type="button" class="afaq-ai-chip" data-q="تفاصيل الكورسات والمحاضرات اللايف">🎥 المحاضرات اللايف</button>
          <button type="button" class="afaq-ai-chip" data-q="إزاي أقدّم على وظيفة؟">💼 الوظائف</button>
          <button type="button" class="afaq-ai-chip" data-q="الرسوم وسياسة الاسترداد">💳 الرسوم والاسترداد</button>
          <button type="button" class="afaq-ai-chip" data-q="عايز أتواصل مع موظف دعم فني">🎧 تذكرة دعم بشري</button>
        </div>
        <div class="afaq-ai-messages" id="afaqAiMessages"></div>
        <form class="afaq-ai-inputbar" id="afaqAiForm">
          <input type="text" id="afaqAiInput" placeholder="اكتب استفسارك هنا..." autocomplete="off" />
          <button type="submit" class="afaq-ai-send">إرسال</button>
        </form>
      </div>
    `;
    document.body.appendChild(drawer);

    const msgsBox = drawer.querySelector("#afaqAiMessages");
    const form = drawer.querySelector("#afaqAiForm");
    const input = drawer.querySelector("#afaqAiInput");

    function appendMsg(role, text, actions = [], withTicketForm = false) {
      const div = document.createElement("div");
      div.className = "afaq-msg " + role;
      div.textContent = text;

      if (actions && actions.length) {
        const actRow = document.createElement("div");
        actRow.className = "afaq-msg-actions";
        actions.forEach((a) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "afaq-msg-btn";
          b.textContent = isEn() ? a.labelEn : a.labelAr;
          b.addEventListener("click", () => {
            drawer.classList.remove("open");
            if (typeof a.fn === "function") a.fn();
          });
          actRow.appendChild(b);
        });
        div.appendChild(actRow);
      }

      if (withTicketForm) {
        const tBox = document.createElement("div");
        tBox.className = "afaq-ticket-box";
        tBox.innerHTML = `
          <div style="font-weight:800;font-size:12px;color:#92400E;margin-bottom:6px">📩 فتح تذكرة مباشرة لخدمة العملاء:</div>
          <input type="text" class="t-contact" placeholder="رقم هاتفك أو بريدك الإلكتروني" />
          <textarea rows="2" class="t-body" placeholder="اشرح مشكلتك أو استفسارك باختصار..."></textarea>
          <button type="button" class="afaq-msg-btn t-send" style="background:#0B1F3A;color:#fff;border-color:#0B1F3A;width:100%">إرسال لفريق الدعم الفني</button>
        `;
        tBox.querySelector(".t-send").addEventListener("click", async () => {
          const contact = tBox.querySelector(".t-contact").value.trim();
          const details = tBox.querySelector(".t-body").value.trim();
          if (!details) {
            showToast("اكتب تفاصيل استفسارك أولاً");
            return;
          }
          const ticketId = "AFQ-" + Math.floor(100000 + Math.random() * 900000);
          const ticket = {
            ticketId,
            contact,
            details,
            status: "open",
            source: "ai_assistant",
            createdAt: new Date().toISOString()
          };
          try {
            if (typeof window.afaqSaveSupportTicket === "function") {
              await window.afaqSaveSupportTicket(ticket);
            } else {
              const q = JSON.parse(localStorage.getItem("afaq_support_tickets_queue") || "[]");
              q.push(ticket);
              localStorage.setItem("afaq_support_tickets_queue", JSON.stringify(q));
            }
            tBox.innerHTML = `<div style="color:#15803D;font-weight:800;font-size:12.5px">✅ تم تسجيل تذكرتك بنجاح! رقم المتابعة: #${ticketId}<br/>سيتواصل معك فريق خدمة عملاء آفاق قريباً.</div>`;
          } catch (err) {
            showToast("حدث خطأ أثناء إرسال التذكرة، حاول مرة أخرى");
          }
        });
        div.appendChild(tBox);
      }

      msgsBox.appendChild(div);
      msgsBox.scrollTop = msgsBox.scrollHeight;
    }

    function sendUserQuestion(q) {
      const text = q.trim();
      if (!text) return;
      appendMsg("user", text);

      const typing = document.createElement("div");
      typing.className = "afaq-msg bot";
      typing.textContent = "جاري الكتابة...";
      msgsBox.appendChild(typing);
      msgsBox.scrollTop = msgsBox.scrollHeight;

      setTimeout(() => {
        typing.remove();
        const res = getAiReply(text);
        if (res) appendMsg("bot", res.text, res.actions, res.openTicket);
      }, 320);
    }

    // رسالة ترحيبية أولية
    appendMsg(
      "bot",
      "أهلاً بيك في الدعم الفني الذكي لمنصة آفاق! 👋\nاسألني أي سؤال عن التوثيق، الوظائف، الكورسات والمحاضرات اللايف، شهادات الـ QR، أو المكاتب وهرد عليك فوراً."
    );

    fab.addEventListener("click", () => {
      drawer.classList.add("open");
      setTimeout(() => input.focus(), 180);
    });
    drawer.querySelector("#afaqAiClose").addEventListener("click", () => drawer.classList.remove("open"));
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) drawer.classList.remove("open");
    });

    drawer.querySelectorAll(".afaq-ai-chip").forEach((chip) => {
      chip.addEventListener("click", () => sendUserQuestion(chip.dataset.q || chip.textContent));
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = "";
      sendUserQuestion(val);
    });

    window.AfaqUX = {
      showToast,
      openAiSupport: () => drawer.classList.add("open")
    };
  }

  // تشغيل الكل فور جاهزية الصفحة
  function init() {
    mountSplash();
    setupSmartBackNavigation();
    mountAiAssistant();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
