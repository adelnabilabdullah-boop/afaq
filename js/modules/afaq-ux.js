/* ===== Afaq PRO UX Module (v29: Splash + Smart History Back Stack + Offline Guard + AI Support) ===== */
(function () {
  if (window.__AFAQ_UX_LOADED__) return;
  window.__AFAQ_UX_LOADED__ = true;

  const isEn = () => (document.documentElement.lang || "ar").toLowerCase().startsWith("en");

  // 1. حقن ستايل شاشة البداية ومساعد الدعم الذكي
  const style = document.createElement("style");
  style.id = "afaq-ux-styles";
  style.textContent = `
    #afaqSplash {
      position: fixed; inset: 0; z-index: 99999;
      background: radial-gradient(circle at 50% 34%, #163A6B 0%, #0B1F3A 60%, #061224 100%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; padding: 28px 22px; transition: opacity 0.45s ease, visibility 0.45s ease; overflow: hidden;
    }
    #afaqSplash.hide { opacity: 0; visibility: hidden; pointer-events: none; }
    #afaqSplash::before {
      content: ""; position: absolute; width: 280px; height: 280px; border-radius: 50%;
      background: radial-gradient(circle, rgba(212, 175, 55, 0.24) 0%, rgba(212, 175, 55, 0) 70%);
      top: 22%; pointer-events: none; animation: afaqPulse 2.4s ease-in-out infinite;
    }
    .afaq-splash-ring {
      position: relative; width: 118px; height: 118px; border-radius: 50%; padding: 4px;
      background: linear-gradient(135deg, #F5D76E 0%, #D4AF37 50%, #9E7B1C 100%);
      box-shadow: 0 14px 40px rgba(0,0,0,0.42), 0 0 28px rgba(212,175,55,0.28);
      display: flex; align-items: center; justify-content: center; margin-bottom: 20px;
      animation: afaqPop 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .afaq-splash-inner {
      width: 100%; height: 100%; border-radius: 50%;
      background: radial-gradient(circle, #FFFFFF 64%, #EEF3FA 100%);
      overflow: hidden; display: flex; align-items: center; justify-content: center; padding: 10px;
    }
    .afaq-splash-inner img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; }
    .afaq-splash-brand {
      font-size: 27px; font-weight: 800; letter-spacing: 0.3px;
      background: linear-gradient(90deg, #FFFFFF 0%, #F7DF8B 55%, #FFFFFF 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0 0 8px;
    }
    .afaq-splash-slogan { font-size: 14px; font-weight: 700; color: #E2E8F0; margin: 0 0 5px; line-height: 1.6; }
    .afaq-splash-sub { font-size: 11.5px; color: #F3D574; letter-spacing: 0.4px; margin: 0 0 24px; opacity: 0.92; }
    .afaq-splash-bar { width: 150px; height: 3.5px; background: rgba(255,255,255,0.14); border-radius: 999px; overflow: hidden; }
    .afaq-splash-fill { height: 100%; width: 0%; border-radius: 999px; background: linear-gradient(90deg, #D4AF37, #FFF0B3); animation: afaqLoad 1.25s ease forwards; }
    .afaq-splash-foot { position: absolute; bottom: 22px; font-size: 11px; color: rgba(226,232,240,0.65); }
    @keyframes afaqPop { 0% { transform: scale(0.76); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes afaqPulse { 0%, 100% { transform: scale(1); opacity: 0.7; } 50% { transform: scale(1.14); opacity: 1; } }
    @keyframes afaqLoad { 0% { width: 0%; } 65% { width: 78%; } 100% { width: 100%; } }

    #afaqAiFab {
      position: fixed; bottom: 76px; inset-inline-end: 14px; z-index: 8400;
      display: flex; align-items: center; gap: 7px;
      background: linear-gradient(135deg, #0B1F3A 0%, #1B437A 100%);
      color: #FFFFFF; border: 1.5px solid rgba(212, 175, 55, 0.85); border-radius: 999px;
      padding: 9px 14px; font-family: inherit; font-size: 12.5px; font-weight: 800;
      box-shadow: 0 8px 24px rgba(11, 31, 58, 0.34); cursor: pointer; transition: transform 0.18s ease;
    }
    #afaqAiFab:active { transform: scale(0.95); }
    .afaq-ai-dot { width: 8px; height: 8px; border-radius: 50%; background: #22C55E; box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.28); }

    #afaqAiDrawer {
      position: fixed; inset: 0; z-index: 9500; background: rgba(6, 18, 36, 0.56);
      backdrop-filter: blur(4px); display: none; align-items: flex-end; justify-content: center;
    }
    #afaqAiDrawer.open { display: flex; }
    .afaq-ai-sheet {
      width: 100%; max-width: 520px; height: 84vh; max-height: 680px; background: #F8FAFC;
      border-radius: 22px 22px 0 0; display: flex; flex-direction: column; overflow: hidden;
      box-shadow: 0 -10px 34px rgba(11, 31, 58, 0.28); animation: afaqSlideUp 0.24s ease;
    }
    @keyframes afaqSlideUp { from { transform: translateY(36px); opacity: 0.4; } to { transform: translateY(0); opacity: 1; } }
    .afaq-ai-header {
      background: linear-gradient(135deg, #0B1F3A 0%, #163A6B 100%); color: #FFFFFF;
      padding: 13px 15px; display: flex; align-items: center; justify-content: space-between;
      border-bottom: 2px solid rgba(212, 175, 55, 0.45);
    }
    .afaq-ai-title-wrap { display: flex; align-items: center; gap: 10px; }
    .afaq-ai-avatar {
      width: 38px; height: 38px; border-radius: 12px; background: rgba(212, 175, 55, 0.18);
      border: 1.5px solid #D4AF37; display: flex; align-items: center; justify-content: center; font-size: 19px;
    }
    .afaq-ai-close {
      background: rgba(255, 255, 255, 0.14); border: none; color: #FFFFFF;
      width: 32px; height: 32px; border-radius: 10px; font-size: 16px; cursor: pointer;
    }
    .afaq-ai-chips {
      display: flex; gap: 6px; overflow-x: auto; padding: 9px 12px; background: #FFFFFF;
      border-bottom: 1px solid #E2E8F0; scrollbar-width: none;
    }
    .afaq-ai-chips::-webkit-scrollbar { display: none; }
    .afaq-ai-chip {
      flex: 0 0 auto; border: 1px solid #CBD5E1; background: #F8FAFC; color: #0B1F3A;
      font-family: inherit; font-size: 11.5px; font-weight: 700; padding: 6px 11px; border-radius: 999px; cursor: pointer;
    }
    .afaq-ai-messages { flex: 1; overflow-y: auto; padding: 13px; display: flex; flex-direction: column; gap: 10px; }
    .afaq-msg {
      max-width: 86%; padding: 10px 13px; border-radius: 15px; font-size: 13px; line-height: 1.65;
      white-space: pre-line; word-break: break-word;
    }
    .afaq-msg.bot {
      align-self: flex-start; background: #FFFFFF; color: #0F172A; border: 1px solid #E2E8F0;
      border-start-start-radius: 4px; box-shadow: 0 2px 8px rgba(11, 31, 58, 0.04);
    }
    .afaq-msg.user { align-self: flex-end; background: #0B1F3A; color: #FFFFFF; border-start-end-radius: 4px; }
    .afaq-msg-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .afaq-msg-btn {
      background: #EFF6FF; color: #1E3A8A; border: 1px solid #BFDBFE; border-radius: 9px;
      padding: 5px 10px; font-family: inherit; font-size: 11.5px; font-weight: 800; cursor: pointer;
    }
    .afaq-ai-inputbar { display: flex; gap: 7px; padding: 10px 12px; background: #FFFFFF; border-top: 1px solid #E2E8F0; }
    .afaq-ai-inputbar input {
      flex: 1; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 10px 12px;
      font-family: inherit; font-size: 13px; outline: none;
    }
    .afaq-ai-inputbar input:focus { border-color: #0B1F3A; }
    .afaq-ai-send {
      background: #0B1F3A; color: #FFFFFF; border: none; border-radius: 12px;
      padding: 0 16px; font-family: inherit; font-weight: 800; font-size: 13px; cursor: pointer;
    }
    .afaq-ticket-box {
      background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 12px; padding: 10px; margin-top: 8px;
    }
    .afaq-ticket-box textarea, .afaq-ticket-box input {
      width: 100%; box-sizing: border-box; border: 1px solid #CBD5E1; border-radius: 8px;
      padding: 7px 9px; font-family: inherit; font-size: 12.5px; margin-bottom: 6px; background: #FFFFFF;
    }
    @media print { #afaqSplash, #afaqAiFab, #afaqAiDrawer { display: none !important; } }
  `;
  document.head.appendChild(style);

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(window.__afaqToastTimer);
    window.__afaqToastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  // ===== 2. الشاشة الافتتاحية =====
  function mountSplash() {
    if (document.getElementById("afaqSplash")) return;
    const splash = document.createElement("div");
    splash.id = "afaqSplash";
    splash.innerHTML = `
      <div class="afaq-splash-ring">
        <div class="afaq-splash-inner"><img src="./logo.jpg" alt="آفاق | Afaq" /></div>
      </div>
      <h1 class="afaq-splash-brand">آفاق | Afaq</h1>
      <p class="afaq-splash-slogan">بوابتك الموثّقة للتوظيف والسفر والتدريب الاحترافي</p>
      <p class="afaq-splash-sub">Verified Careers • Trusted Agencies • Live Courses</p>
      <div class="afaq-splash-bar"><div class="afaq-splash-fill"></div></div>
      <div class="afaq-splash-foot">ثقة • شفافية • اعتماد رسمي</div>
    `;
    document.body.prepend(splash);
    setTimeout(() => {
      splash.classList.add("hide");
      setTimeout(() => splash.remove(), 480);
    }, 1350);
  }

  // ===== 3. شريط ثبات التطبيق عند انقطاع الإنترنت (بدون خروج من الحساب) =====
  function setupOfflineGuard() {
    if (document.getElementById("afaqOfflineBanner")) return;
    const bar = document.createElement("div");
    bar.id = "afaqOfflineBanner";
    document.body.prepend(bar);

    let onlineHideTimer = null;
    const syncNetworkUI = (justReconnected = false) => {
      clearTimeout(onlineHideTimer);
      if (!navigator.onLine) {
        bar.className = "is-offline";
        bar.textContent = isEn()
          ? "📡 Offline mode — your session stays active and cached data remains available."
          : "📡 انقطع الاتصال بالإنترنت — التطبيق مستقر على بياناتك المحفوظة ولن يتم تسجيل خروجك.";
      } else if (justReconnected) {
        bar.className = "is-online";
        bar.textContent = isEn()
          ? "✅ Back online — syncing live updates."
          : "✅ عاد الاتصال بالإنترنت — جاري مزامنة البيانات تلقائياً.";
        onlineHideTimer = setTimeout(() => { bar.className = ""; }, 2600);
      } else {
        bar.className = "";
      }
    };

    window.addEventListener("offline", () => syncNetworkUI(false));
    window.addEventListener("online", () => syncNetworkUI(true));
    syncNetworkUI(false);
  }

  // ===== 4. زر الرجوع الذكي بسجل خطوات حقيقي (Back Stack) =====
  const tabHistoryStack = ["home"];
  let suppressTabPush = false;

  function recordTabVisit(tabName) {
    if (suppressTabPush || !tabName) return;
    const clean = String(tabName).replace(/^tab-/, "");
    if (tabHistoryStack[tabHistoryStack.length - 1] !== clean) {
      tabHistoryStack.push(clean);
      if (tabHistoryStack.length > 25) tabHistoryStack.shift();
    }
  }

  function setupSmartBackNavigation() {
    let lastBackTime = 0;
    let allowRealExit = false;

    try {
      history.replaceState({ afaqRoot: true }, "", location.href);
      history.pushState({ afaqGuard: true }, "", location.href);
    } catch (_) {}

    // مراقبة التنقل بين التبويبات لتسجيل مسار المستخدم
    document.addEventListener("click", (e) => {
      const navBtn = e.target.closest?.(".bottom-nav .nav-item[data-tab]");
      if (navBtn?.dataset?.tab) recordTabVisit(navBtn.dataset.tab);
    }, true);

    function isMandatoryOnboardingOpen() {
      const m = document.getElementById("onboardingRoleModal");
      return Boolean(m && !m.classList.contains("hidden"));
    }

    function closeTopModal() {
      const lb = document.getElementById("afaqLightboxModal");
      if (lb && !lb.classList.contains("hidden")) {
        lb.classList.add("hidden");
        return true;
      }
      const openModals = Array.from(document.querySelectorAll(".modal:not(.hidden)"))
        .filter((m) => m.id !== "onboardingRoleModal");
      if (!openModals.length) return false;
      const topModal = openModals[openModals.length - 1];
      if (topModal.id === "liveClassroomModal" && window.AfaqLiveRoom?.closeLiveClassroom) {
        window.AfaqLiveRoom.closeLiveClassroom();
        return true;
      }
      const closeBtn = topModal.querySelector(".close-modal");
      if (closeBtn) closeBtn.click();
      else topModal.classList.add("hidden");
      return true;
    }

    function stepBackInChat() {
      const chatTab = document.getElementById("tab-chat");
      if (!chatTab || !chatTab.classList.contains("active")) return false;
      const closeSupport = document.getElementById("closeActiveSupportChat");
      if (closeSupport) { closeSupport.click(); return true; }
      const closeDirect = document.getElementById("btnCloseChatThread");
      if (closeDirect) { closeDirect.click(); return true; }
      return false;
    }

    function stepBackInAgencies() {
      const sec = document.getElementById("tab-agencies");
      if (!sec || !sec.classList.contains("active")) return false;
      const internalBack = sec.querySelector(".fb-cover-back, [data-back], .back-btn");
      if (internalBack) { internalBack.click(); return true; }
      return false;
    }

    function stepBackInTabs() {
      const activeTab = document.querySelector(".tab-view.active");
      const currentId = activeTab ? activeTab.id.replace(/^tab-/, "") : "home";
      while (tabHistoryStack.length > 1 && tabHistoryStack[tabHistoryStack.length - 1] === currentId) {
        tabHistoryStack.pop();
      }
      if (tabHistoryStack.length > 0) {
        const prev = tabHistoryStack[tabHistoryStack.length - 1];
        if (prev && prev !== currentId) {
          suppressTabPush = true;
          try {
            if (window.AfaqCore?.openTab) window.AfaqCore.openTab(prev);
            else document.querySelector(`.bottom-nav .nav-item[data-tab="${prev}"]`)?.click();
          } finally {
            setTimeout(() => { suppressTabPush = false; }, 50);
          }
          return true;
        }
      }
      if (currentId !== "home") {
        suppressTabPush = true;
        try {
          if (window.AfaqCore?.openTab) window.AfaqCore.openTab("home");
          else document.querySelector('.bottom-nav .nav-item[data-tab="home"]')?.click();
        } finally {
          setTimeout(() => { suppressTabPush = false; }, 50);
        }
        return true;
      }
      return false;
    }

    window.addEventListener("popstate", () => {
      if (allowRealExit) return;

      if (isMandatoryOnboardingOpen()) {
        showToast(isEn() ? "Please select your account type and accept terms first." : "يرجى اختيار نوع الحساب والموافقة على الشروط للمتابعة.");
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      const aiDrawer = document.getElementById("afaqAiDrawer");
      if (aiDrawer && aiDrawer.classList.contains("open")) {
        aiDrawer.classList.remove("open");
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      if (closeTopModal()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      if (stepBackInChat()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      if (stepBackInAgencies()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

      if (stepBackInTabs()) {
        history.pushState({ afaqGuard: true }, "", location.href);
        return;
      }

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

  // ===== 5. مساعد الدعم الفني الذكي المحدث بقواعد v29 =====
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
      replyAr: "التوثيق إلزامي للمكاتب والشركات والمدربين ومراكز التدريب (الباحث عن عمل لا يحتاج توثيق):\n1) افتح تبويب «حسابي ← التوثيق».\n2) ارفع صور المستندات المطلوبة (سرية للإدارة فقط).\n3) عند الاعتماد تظهر شارة التوثيق الرسمية وتُفتح صلاحياتك فوراً.",
      replyEn: "Verification is mandatory for agencies, companies, trainers & centers (job seekers need no verification). Upload documents in Account > Verify.",
      actions: [{ labelAr: "فتح حسابي للتوثيق", labelEn: "Open Verify", fn: () => window.AfaqStep3?.openAccountWithTab?.("verify") || document.querySelector('.nav-item[data-tab="account"]')?.click() }]
    },
    {
      keys: ["شهاده", "شهادات", "qr", "كود", "فحص", "تحقق", "ورقيه", "certificate"],
      replyAr: "شهادات آفاق تصدر باللغة الإنجليزية بـ QR فريد بعد تأكيد الحضور وموافقة الإدارة.\nيمكنك فحص أي شهادة بالكاميرا أو من صورة أو بالكود، كما يمكنك طلب نسخة ورقية مختومة من داخل البورتفوليو.",
      replyEn: "Afaq certificates are issued in English with a unique QR code upon attendance & admin approval. Verify via camera, image, or serial code.",
      actions: [{ labelAr: "📷 فتح ماسح QR الآن", labelEn: "📷 Open QR Scanner", fn: () => document.getElementById("btnVerifyCert")?.click() }]
    },
    {
      keys: ["كورس", "كورسات", "محاضر", "محاضره", "لايف", "اونلاين", "مدرب", "اكاديميه", "ميعاد", "جدول", "course", "lecture", "live"],
      replyAr: "• بعد تأكيد الاشتراك يتم التواصل معك على رقم WhatsApp المسجل.\n• تفاصيل المواعيد وروابط التدريب ومجموعة التواصل يتم إرسالها خارج منصة آفاق.\n• لا توجد قاعات محاضرات أو اجتماعات Zoom داخل المنصة.",
      replyEn: "After enrollment is confirmed, the provider contacts you through your registered WhatsApp number with the external training schedule, links, and group details. Afaq has no built-in live classroom or Zoom meeting.",
      actions: [{ labelAr: "استعراض الكورسات", labelEn: "Browse Courses", fn: () => document.querySelector('.nav-item[data-tab="home"]')?.click() }]
    },
    {
      keys: ["استرداد", "الغاء", "رجوع فلوس", "جديه", "100", "refund", "cancel"],
      replyAr: "سياسة الاسترداد والجدية:\n• المتدرب: لو لغى قبل بدء الكورس بـ 24 ساعة أو أكثر ← يُخصم 15% ويُرد 85% لمحفظته (و100% لو المدرب أو الإدارة ألغوا الكورس).\n• المدرب/الأكاديمية: إلغاء الكورس بعد طرحه يؤدي لمصادرة 100% من مبلغ الجدية ونزول تقييم إداري (1★).",
      replyEn: "Refund policy: Trainees canceling 24h+ before start receive 85% back (15% fee), or 100% if canceled by provider/Admin. Trainer cancellation forfeits 100% deposit + 1★ penalty.",
      actions: [{ labelAr: "📜 قراءة الشروط الكاملة", labelEn: "📜 Full Terms", fn: () => window.AfaqCore?.openTermsModal?.("refund") }]
    },
    {
      keys: ["محفظه", "شحن", "ايداع", "سحب", "paymob", "انستا باي", "بنك", "فودافون", "wallet", "withdraw", "deposit"],
      replyAr: "• شحن المحفظة: بالتحويل على محفظة إلكترونية أو إنستا باي أو حساب بنكي (البيانات بتتنسخ بلمسة)، ولازم التحويل يكون من حساب باسمك أنت، وترفع الإيصال خلال 10 دقائق.\n• السحب: حصري للمدربين ومراكز التدريب خلال يوم عمل واحد (حساب بنكي أو محفظة إلكترونية).",
      replyEn: "Deposits: transfer via E-Wallet, InstaPay, or Bank (tap any detail to copy) from an account in your own name, and upload the receipt within 10 minutes. Withdrawals: Exclusively for Trainers & Centers within 1 business day.",
      actions: [{ labelAr: "💳 فتح المحفظة", labelEn: "💳 Open Wallet", fn: () => window.AfaqStep3?.openAccountWithTab?.("wallet") || document.querySelector('.nav-item[data-tab="account"]')?.click() }]
    },
    {
      keys: ["وظيف", "وظايف", "شغل", "تقديم", "سيره", "cv", "سي في", "بورتفوليو", "عماله", "شركه", "job", "career", "manpower"],
      replyAr: "• الباحثون عن عمل: جهّز الـ CV من «حسابي» وانشر إعلانك أو قدّم على الوظائف مجاناً.\n• الشركات والمكاتب: يمكنها تصفح الباحثين عن عمل مباشرة أو إرسال «طلب عمالة من آفاق» ليُفتح شات متابعة مباشر مع إدارة آفاق.",
      replyEn: "Job seekers can build a bilingual CV and apply for free. Companies & agencies can browse seekers or submit a Manpower Request with direct admin chat.",
      actions: [
        { labelAr: "💼 فتح الوظائف", labelEn: "💼 Open Jobs", fn: () => document.querySelector('.nav-item[data-tab="jobs"]')?.click() },
        { labelAr: "📋 طلباتي", labelEn: "📋 My Requests", fn: () => document.querySelector('.nav-item[data-tab="requests"]')?.click() }
      ]
    },
    {
      keys: ["حذف", "امسح", "الغاء الحساب", "خصوصيه", "بياناتي", "delete", "privacy"],
      replyAr: "يمكنك طلب حذف حسابك أو مراجعة سياسة الخصوصية في أي وقت من أسفل الصفحة الرئيسية أو من تبويب «حسابي ← الإعدادات».",
      replyEn: "You can request account deletion or read our Privacy Policy anytime from the Home footer or Account > Settings.",
      actions: [
        { labelAr: "سياسة الخصوصية", labelEn: "Privacy Policy", fn: () => window.open("./privacy.html", "_blank") },
        { labelAr: "حذف الحساب", labelEn: "Delete Account", fn: () => window.open("./delete-account.html", "_blank") }
      ]
    },
    {
      keys: ["شكوي", "شكوى", "بلاغ", "مشكله", "عطل", "موظف", "تواصل", "بشري", "خدمه العملاء", "دعم", "complaint", "support", "human", "agent"],
      replyAr: "يمكنك فتح شات الدعم الفني المباشر داخل التطبيق للتحدث فوراً مع فريق خدمة عملاء آفاق، أو تسجيل تذكرة متابعة بالأسفل.",
      replyEn: "You can open live in-app support chat or submit a support ticket below.",
      actions: [{ labelAr: "🎧 فتح شات الدعم المباشر", labelEn: "🎧 Live Support Chat", fn: () => window.AfaqStudios?.openSupportChatThread?.() }],
      openTicket: true
    }
  ];

  function getAiReply(text) {
    const clean = normalizeAr(text);
    if (!clean) return null;
    if (/^(سلام|اهلا|مرحبا|ازيك|صباح|مساء|hi|hello|hey)/.test(clean)) {
      return {
        text: isEn()
          ? "Welcome to Afaq Smart Support! Ask me about verification, jobs, live courses, QR certificates, wallet deposits/withdrawals, or refunds."
          : "أهلاً بيك في مساعد آفاق الذكي! 👋\nاسألني عن: التوثيق، الوظائف وطلب العمالة، الكورسات والتواصل عبر WhatsApp، شهادات QR، المحفظة والسحب، أو سياسة الاسترداد.",
        actions: []
      };
    }
    let best = null, bestScore = 0;
    for (const item of KB) {
      let score = 0;
      for (const k of item.keys) if (clean.includes(normalizeAr(k))) score += 2;
      if (score > bestScore) { bestScore = score; best = item; }
    }
    if (best) return { text: isEn() ? best.replyEn : best.replyAr, actions: best.actions || [], openTicket: !!best.openTicket };
    return {
      text: isEn()
        ? "Choose a quick topic above or open Live Support Chat to speak directly with Afaq Customer Service."
        : "اختر موضوعاً من الاختصارات بالأعلى، أو افتح شات الدعم المباشر أو أرسل تذكرة ليرد عليك فريق خدمة العملاء فوراً.",
      actions: [{ labelAr: "🎧 شات الدعم المباشر", labelEn: "🎧 Live Support Chat", fn: () => window.AfaqStudios?.openSupportChatThread?.() }],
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
              <div style="font-size:11px;color:#CBD5E1">رد فوري 24/7 + شات مباشر مع خدمة العملاء</div>
            </div>
          </div>
          <button type="button" class="afaq-ai-close" id="afaqAiClose">✕</button>
        </div>
        <div class="afaq-ai-chips" id="afaqAiChips">
          <button type="button" class="afaq-ai-chip" data-q="إزاي أوثّق حسابي؟">✅ التوثيق</button>
          <button type="button" class="afaq-ai-chip" data-q="إزاي أتحقق من شهادة QR؟">🎓 شهادات QR</button>
          <button type="button" class="afaq-ai-chip" data-q="كيف يتم التواصل بعد الاشتراك في الكورس عبر WhatsApp؟">📲 التواصل للكورسات</button>
          <button type="button" class="afaq-ai-chip" data-q="المحفظة والشحن والسحب">💳 المحفظة والسحب</button>
          <button type="button" class="afaq-ai-chip" data-q="سياسة الاسترداد والإلغاء">📜 الاسترداد</button>
          <button type="button" class="afaq-ai-chip" data-q="عايز أتواصل مع موظف دعم فني">🎧 خدمة العملاء</button>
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
        const emailCfg = window.AfaqStep3?.getTransferSettings?.()?.supportEmail || "";
        const tBox = document.createElement("div");
        tBox.className = "afaq-ticket-box";
        tBox.innerHTML = `
          <div style="font-weight:800;font-size:12px;color:#92400E;margin-bottom:6px">📩 فتح تذكرة مباشرة لخدمة العملاء:</div>
          ${emailCfg ? `<div style="font-size:11.5px;margin-bottom:6px">✉️ البريد الرسمي: <a href="mailto:${emailCfg}" style="font-weight:800;color:#1E3A8A">${emailCfg}</a></div>` : ""}
          <input type="text" class="t-contact" placeholder="رقم هاتفك أو بريدك الإلكتروني" />
          <textarea rows="2" class="t-body" placeholder="اشرح مشكلتك أو استفسارك باختصار..."></textarea>
          <button type="button" class="afaq-msg-btn t-send" style="background:#0B1F3A;color:#fff;border-color:#0B1F3A;width:100%">إرسال لفريق الدعم الفني</button>
        `;
        tBox.querySelector(".t-send").addEventListener("click", async () => {
          const contact = tBox.querySelector(".t-contact").value.trim();
          const details = tBox.querySelector(".t-body").value.trim();
          if (!details) return showToast("اكتب تفاصيل استفسارك أولاً");
          const ticketId = "AFQ-" + Math.floor(100000 + Math.random() * 900000);
          const ticket = { ticketId, contact, details, status: "open", source: "ai_assistant", createdAt: new Date().toISOString() };
          try {
            if (typeof window.afaqSaveSupportTicket === "function") await window.afaqSaveSupportTicket(ticket);
            else {
              const q = JSON.parse(localStorage.getItem("afaq_support_tickets_queue") || "[]");
              q.push(ticket);
              localStorage.setItem("afaq_support_tickets_queue", JSON.stringify(q));
            }
            tBox.innerHTML = `<div style="color:#15803D;font-weight:800;font-size:12.5px">✅ تم تسجيل تذكرتك بنجاح! رقم المتابعة: #${ticketId}<br/>سيتواصل معك فريق خدمة عملاء آفاق قريباً.</div>`;
          } catch (_) {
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
      }, 280);
    }

    appendMsg(
      "bot",
      "أهلاً بيك في الدعم الفني الذكي لمنصة آفاق! 👋\nاسألني أي سؤال عن التوثيق، الوظائف، المحفظة، الكورسات اللايف، أو شهادات الـ QR وهرد عليك فوراً."
    );

    fab.addEventListener("click", () => {
      drawer.classList.add("open");
      setTimeout(() => input.focus(), 180);
    });
    drawer.querySelector("#afaqAiClose").addEventListener("click", () => drawer.classList.remove("open"));
    drawer.addEventListener("click", (e) => { if (e.target === drawer) drawer.classList.remove("open"); });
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
      openAiSupport: () => drawer.classList.add("open"),
      recordTabVisit
    };
  }

  function init() {
    mountSplash();
    setupOfflineGuard();
    setupSmartBackNavigation();
    mountAiAssistant();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
