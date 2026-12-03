/* =========================================================
   منصة آفاق (Afaq) — جرس الإشعارات + شبكة الـ 12 أيقونة + النصائح (AR / EN)
   ========================================================= */

const AFAQ_HUB_12_ITEMS = [
  {
    id: "courses", icon: "📚", bg: "#eef4ff",
    titleAr: "الكورسات المباشرة", titleEn: "Live Courses",
    subAr: "أونلاين وأوفلاين", subEn: "Online & Offline",
    action: () => openAfaqView("certs")
  },
  {
    id: "room", icon: "🎥", bg: "#e8f8f5",
    titleAr: "القاعة الأونلاين", titleEn: "Online Classroom",
    subAr: "بنظام Zoom + تجريبي", subEn: "Zoom-style + Test Mode",
    action: () => showFeaturePreviewModal("room")
  },
  {
    id: "jobs", icon: "💼", bg: "#fef6e4",
    titleAr: "إلحاق العمالة", titleEn: "Recruitment",
    subAr: "بحث + مميز 100 ج.م", subEn: "Filter + Featured Ad",
    action: () => { openAfaqView("portfolios"); if (typeof setEntityFilter === "function") setEntityFilter("agency"); }
  },
  {
    id: "tourism", icon: "✈️", bg: "#e6f7f8",
    titleAr: "السياحة والطيران", titleEn: "Travel & Flights",
    subAr: "رحلات وتأشيرات وحجز", subEn: "Trips, Visas & Flights",
    action: () => { openAfaqView("portfolios"); if (typeof setEntityFilter === "function") setEntityFilter("tourism"); }
  },
  {
    id: "cv", icon: "🎨", bg: "#f3e8ff",
    titleAr: "منشئ الـ CV الملون", titleEn: "Colored CV Builder",
    subAr: "A4 + QR + Share", subEn: "A4 + QR + Share",
    action: () => openAfaqView("cv")
  },
  {
    id: "entities", icon: "🏢", bg: "#eef2ff",
    titleAr: "بورتفوليو الجهات", titleEn: "Entity Portfolios",
    subAr: "5 فئات + توثيق ✓", subEn: "5 Types + Verified ✓",
    action: () => { openAfaqView("portfolios"); if (typeof setEntityFilter === "function") setEntityFilter("all"); }
  },
  {
    id: "certs", icon: "🎓", bg: "#ecfdf5",
    titleAr: "الشهادات المعتمدة", titleEn: "Certificates A4",
    subAr: "اعتماد وطباعة ورقية", subEn: "Approval & Paper Print",
    action: () => openAfaqView("certs")
  },
  {
    id: "qr", icon: "📷", bg: "#fff7ed",
    titleAr: "ماسح الكود QR", titleEn: "QR Scanner",
    subAr: "تحقق فوري بالكاميرا", subEn: "Instant Camera Scan",
    action: () => openCertVerifyModal()
  },
  {
    id: "wallet", icon: "💳", bg: "#f0fdf4",
    titleAr: "المحفظة وPaymob", titleEn: "Wallet & Paymob",
    subAr: "عمولة 15% + معلّق", subEn: "15% Fee + Pending",
    action: () => showFeaturePreviewModal("wallet")
  },
  {
    id: "reports", icon: "🚩", bg: "#fef2f2",
    titleAr: "البلاغات المصنّفة", titleEn: "Smart Reports",
    subAr: "كورس • شركة • شخص", subEn: "Course • Org • User",
    action: () => openAfaqView("reports")
  },
  {
    id: "assets", icon: "🖼️", bg: "#f8fafc",
    titleAr: "لوجو وبنر المدربين", titleEn: "Logo & Banner Kit",
    subAr: "للأونلاين والأوفلاين", subEn: "Online & Offline Kit",
    action: () => openTrainerDownloadsModal()
  },
  {
    id: "terms", icon: "📜", bg: "#fffbeb",
    titleAr: "الشروط والاسترداد", titleEn: "Terms & Refund",
    subAr: "القواعد والرسوم", subEn: "Rules, Fees & Refund",
    action: () => openTermsModal("trainers")
  }
];

const AFAQ_TIPS_CARDS = [
  {
    titleAr: "للمدربين والأكاديميات: البريزنتيشن والهوية",
    titleEn: "Trainers & Academies: Deck & Branding",
    bodyAr: "ارفع البريزنتيشن قبل المحاضرة بـ 3–7 أيام وبحد أقصى 48 ساعة، مع وضع لوجو آفاق في الأونلاين والبنر في الأوفلاين، وجرّب الغرفة التجريبية قبل البدء.",
    bodyEn: "Upload slides 3–7 days ahead (48h max deadline), include Afaq logo (online) or banner (offline), and test in practice mode before going live."
  },
  {
    titleAr: "لمكاتب إلحاق العمالة والسياحة: التوظيف والتمييز",
    titleEn: "Recruitment & Tourism: Hiring & Boost",
    bodyAr: "ارفع مستند التوثيق للحصول على شارة (موثّق ✓)، واستخدم الإعلان المميز (7 أيام بـ 100 ج.م) وتصدير Excel وإرسال مواعيد المقابلات والرسائل الجماعية.",
    bodyEn: "Submit verification docs for the Verified ✓ badge, use 7-day Featured Ads (100 EGP), export applicant Excel sheets, and send bulk interview invites."
  },
  {
    titleAr: "للباحثين عن عمل والمتدربين: بورتفوليو وشهادات",
    titleEn: "Job Seekers & Trainees: CV & Certificates",
    bodyAr: "اكتب اسمك الرباعي بالإنجليزية بدقة ليطبع على شهاداتك، وحافظ على حضور 75% فأكتر في الأونلاين، وشارك الـ CV الملون بكود الـ QR ورابط Share.",
    bodyEn: "Enter your full English name accurately for certificates, attend 75%+ of online sessions, and share your colored CV via QR or direct link."
  }
];

const AFAQ_NOTIFICATIONS_LIST = [
  {
    id: "N-1", unread: true,
    titleAr: "تنبيه بريزنتيشن قبل 48 ساعة",
    titleEn: "48h Presentation Reminder",
    bodyAr: "يرجى مراجعة حالة تسليم العروض التقديمية قبل موعد المحاضرات بـ 48 ساعة على الأقل.",
    bodyEn: "Check presentation submission status at least 48 hours before scheduled classes.",
    time: "Now"
  },
  {
    id: "N-2", unread: true,
    titleAr: "طابور اعتماد الشهادات جاهز",
    titleEn: "Certificate Approval Queue Ready",
    bodyAr: "توجد شهادات بانتظار مراجعة واعتماد الإدارة وطباعة النسخ الورقية.",
    bodyEn: "Certificates are ready for Management approval and paper printing.",
    time: "15m"
  },
  {
    id: "N-3", unread: true,
    titleAr: "تحديث نظام البلاغات المصنّف",
    titleEn: "Categorized Reports Active",
    bodyAr: "تم فصل بلاغات الكورسات والشركات والأفراد مع تجميد تلقائي للرصيد المعلّق عند بلاغ كورس.",
    bodyEn: "Course, company, and user report flows are separated with auto-freeze on course disputes.",
    time: "1h"
  }
];

function renderHub12AndTips() {
  const en = typeof isEn === "function" ? isEn() : false;

  const t1 = document.getElementById("hub12Title");
  const t2 = document.getElementById("hub12Hint");
  const t3 = document.getElementById("tipsHubTitle");
  if (t1) t1.textContent = en ? "Quick Access to Afaq Platform (12 Services)" : "الوصول السريع لأقسام منصة آفاق (12 خدمة)";
  if (t2) t2.textContent = en ? "Tap any icon to jump directly" : "اضغط على أي أيقونة للانتقال أو الاستعراض فوراً";
  if (t3) t3.textContent = en ? "💡 Practical Tips & Guidelines by Account Type" : "💡 نصائح وإرشادات التشغيل لكل فئة";

  const hubEl = document.getElementById("afaqQuickHub12");
  if (hubEl) {
    hubEl.innerHTML = AFAQ_HUB_12_ITEMS.map((item, idx) => `
      <button class="hub-tile" onclick="triggerHub12(${idx})">
        <div class="hub-icon-circle" style="background:${item.bg};">${item.icon}</div>
        <div class="hub-tile-title">${en ? item.titleEn : item.titleAr}</div>
        <div class="hub-tile-sub">${en ? item.subEn : item.subAr}</div>
      </button>
    `).join("");
  }

  const tipsEl = document.getElementById("afaqTipsGrid");
  if (tipsEl) {
    tipsEl.innerHTML = AFAQ_TIPS_CARDS.map(tip => `
      <div class="info-card">
        <h4>${en ? tip.titleEn : tip.titleAr}</h4>
        <p style="margin:0;">${en ? tip.bodyEn : tip.bodyAr}</p>
      </div>
    `).join("");
  }

  updateBellBadge();
}

function triggerHub12(idx) {
  const item = AFAQ_HUB_12_ITEMS[idx];
  if (item && typeof item.action === "function") item.action();
}

function updateBellBadge() {
  const badge = document.getElementById("afaqBellCount");
  if (!badge) return;
  const count = AFAQ_NOTIFICATIONS_LIST.filter(n => n.unread).length;
  badge.textContent = count;
  badge.classList.toggle("zero", count === 0);
}

function openNotificationsModal() {
  const en = typeof isEn === "function" ? isEn() : false;
  const html = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <span style="font-size:13px;color:#556;">${en ? "Live platform & management alerts" : "إشعارات المنصة والمتابعة الإدارية"}</span>
      <button class="afaq-btn afaq-btn-outline" style="padding:5px 10px;font-size:12px;" onclick="markAllNotifsRead()">${en ? "Mark all read" : "تحديد الكل كمقروء"}</button>
    </div>
    ${AFAQ_NOTIFICATIONS_LIST.map(n => `
      <div class="notif-item-card ${n.unread ? "unread" : ""}">
        <div>
          <strong style="color:#0f2544;font-size:14px;">${en ? n.titleEn : n.titleAr}</strong>
          <p style="margin:4px 0 0;font-size:13px;color:#475569;line-height:1.7;">${en ? n.bodyEn : n.bodyAr}</p>
        </div>
        <small style="color:#64748b;white-space:nowrap;">${n.time}</small>
      </div>
    `).join("")}
  `;
  openAfaqModal(en ? "🔔 Notifications" : "🔔 الإشعارات", html);
}

function markAllNotifsRead() {
  AFAQ_NOTIFICATIONS_LIST.forEach(n => { n.unread = false; });
  updateBellBadge();
  openNotificationsModal();
}

function showFeaturePreviewModal(kind) {
  const en = typeof isEn === "function" ? isEn() : false;
  if (kind === "room") {
    openAfaqModal(en ? "🎥 Online Classroom & Practice Mode" : "🎥 قاعة المحاضرات الأونلاين والوضع التجريبي", `
      <p style="line-height:1.85;">${en
        ? "Scheduled for full implementation in Stage 3: Instructor/Academy starts live sessions (with Practice Mode beforehand), screen & presentation sharing, hard mute lock, automatic attendance tracking, and Admin live entry or stop."
        : "مخطط تنفيذه بالكامل في المرحلة 3: بدء المحاضرة للمدرب/الأكاديمية فقط (مع غرفة تجربة مسبقة)، عرض البريزنتيشن ومشاركة الشاشة، كتم الجميع ومنع فك الميوت، تسجيل الحضور أوتوماتيك، ودخول الإدارة المباشر أو إيقاف المحاضرة."}</p>
    `);
  } else {
    openAfaqModal(en ? "💳 Wallet & Paymob" : "💳 المحفظة وPaymob", `
      <p style="line-height:1.85;">${en
        ? "Automatic deposits via Paymob (Cards & E-Wallets), 15% Afaq commission, Pending Balance until course completion, and withdrawals (within 1 business day) exclusively for Trainers & Academies matching their registered name."
        : "إيداع أوتوماتيك عبر Paymob (فيزا ومحافظ إلكترونية)، عمولة آفاق 15%، رصيد معلّق حتى انتهاء الكورس، وسحب خلال يوم عمل حصرياً للمدربين والأكاديميات بنفس الاسم المسجّل."}</p>
    `);
  }
}

const _prevApplyLang = window.applyAfaqLanguage;
window.applyAfaqLanguage = function () {
  if (typeof _prevApplyLang === "function") _prevApplyLang();
  renderHub12AndTips();
};

window.addEventListener("DOMContentLoaded", () => {
  renderHub12AndTips();
});
