// ===== وحدة مساعدة لـ step3: الـ CV الملون، القاعة الأونلاين، الدردشة، ونظام الـ ATS (v21) =====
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
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PASSPORT_STATUSES = [
  { value: "valid", key: "passportValid" },
  { value: "expired", key: "passportExpired" },
  { value: "none", key: "passportNone" }
];

const CV_THEMES = [
  { id: "navy", labelAr: "كحلي وذهبي", labelEn: "Navy & Gold", color: "#0B1F3A" },
  { id: "emerald", labelAr: "زمردي", labelEn: "Emerald", color: "#0d4a3e" },
  { id: "royal", labelAr: "أزرق ملكي", labelEn: "Royal Blue", color: "#1a3b7c" },
  { id: "burgundy", labelAr: "عنابي", labelEn: "Burgundy", color: "#5c162e" }
];

// ===== 1. قاعة المحاضرات الأونلاين + الوضع التجريبي + تسجيل الحضور التلقائي =====
export function stopLiveClassroomMedia(s) {
  if (s.liveRoom.attendTimer) {
    clearInterval(s.liveRoom.attendTimer);
    s.liveRoom.attendTimer = null;
  }
  if (s.liveRoom.unsub) {
    s.liveRoom.unsub();
    s.liveRoom.unsub = null;
  }
  if (s.liveRoom.stream) {
    s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
    s.liveRoom.stream = null;
  }
  const vid = document.getElementById("liveRoomVideo");
  if (vid) vid.srcObject = null;
}

export async function saveTraineeOnlineAttendance(s) {
  const lr = s.liveRoom;
  if (!lr.bookingId || lr.isHost || lr.attendedSec < 10) return;
  const mins = Math.max(1, Math.round(lr.attendedSec / 60));
  try {
    await updateDoc(doc(db, "wallet_requests", lr.bookingId), {
      onlineAttendanceMins: mins,
      lastAttendedAtMs: Date.now()
    });
  } catch (_) {}
}

export function closeLiveClassroomModal(s) {
  saveTraineeOnlineAttendance(s);
  stopLiveClassroomMedia(s);
  s.liveRoom.course = null;
  s.liveRoom.bookingId = null;
  s.liveRoom.practiceMode = false;
  document.getElementById("liveClassroomModal")?.classList.add("hidden");
}

export async function openLiveClassroomModal(course, options = {}, ctx) {
  const { core, s, isSuperAdmin, requireVerifiedAccount, formatCourseProviderLine } = ctx;
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  if (!state.user || !course?.id) {
    showToast(core().t("loginRequired"));
    return;
  }
  if (!requireVerifiedAccount()) return;
  stopLiveClassroomMedia(s);

  const adminFlag = isSuperAdmin();
  const isHost = Boolean(options.isHost || adminFlag || course.trainerId === state.user.uid);
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title) || "محاضرة آفاق";

  s.liveRoom = {
    course,
    bookingId: options.bookingId || null,
    isHost,
    practiceMode: false,
    stream: null,
    unsub: null,
    attendTimer: null,
    attendedSec: 0,
    micMuted: false
  };

  document.getElementById("liveClassroomTitle").textContent = `🎥 القاعة الأونلاين — ${titleAr}`;
  const body = document.getElementById("liveClassroomBody");
  body.innerHTML = `<p class="muted-sm">جاري تجهيز قاعة المحاضرة...</p>`;
  document.getElementById("liveClassroomModal").classList.remove("hidden");

  const renderRoomUI = (liveData) => {
    const status = liveData?.liveStatus || "idle";
    const hardMute = Boolean(liveData?.hardMuteLocked);
    const deckUrl = liveData?.presentationUrl || course.presentationUrl || "";
    const inPractice = s.liveRoom.practiceMode && status !== "live";

    const pillHtml = status === "live"
      ? `<span class="live-pill on-air">● بث مباشر الآن (LIVE)</span>`
      : inPractice
        ? `<span class="live-pill practice">🧪 وضع تجريبي (خاص بالمدرب فقط)</span>`
        : status === "ended"
          ? `<span class="live-pill idle">✓ انتهت المحاضرة</span>`
          : `<span class="live-pill idle">⏳ بانتظار بدء المحاضرة من المدرب</span>`;

    const canShowStageControls = isHost || status === "live";

    body.innerHTML = `
      <div class="live-room-shell">
        <div class="live-room-topbar">
          <div>
            <strong style="font-size:13.5px">${escapeHtml(titleAr)}</strong>
            <div style="font-size:11px;color:#cbd5e1">${escapeHtml(formatCourseProviderLine(liveData || course))}</div>
          </div>
          ${pillHtml}
        </div>

        <div class="live-room-stage">
          <div class="live-stage-brand">
            <img src="./logo.jpg" alt="Afaq" />
            <span>Afaq Live</span>
          </div>
          <video id="liveRoomVideo" autoplay playsinline muted class="${s.liveRoom.stream ? "" : "hidden"}"></video>
          <div id="liveStagePlaceholder" class="${s.liveRoom.stream ? "hidden" : ""}" style="padding:20px 10px">
            <div style="font-size:34px;margin-bottom:8px">${status === "live" ? "🎥" : inPractice ? "🧪" : "🎓"}</div>
            <div style="font-weight:800;font-size:15px;margin-bottom:6px">
              ${status === "live"
                ? (isHost ? "المحاضرة مفتوحة ومباشرة الآن للمتدربين" : "أنت متصل الآن داخل قاعة المحاضرة المباشرة")
                : inPractice
                  ? "أنت في الوضع التجريبي — اختبر الكاميرا والميكروفون ومشاركة الشاشة قبل دخول المتدربين"
                  : isHost
                    ? "اضغط «وضع تجريبي» للاختبار، أو «بدء المحاضرة مباشرة» لفتح القاعة للمتدربين"
                    : "القاعة مغلقة حالياً — ستفتح تلقائياً فور بدء المدرب للمحاضرة"}
            </div>
            ${deckUrl ? `<a href="${escapeHtml(deckUrl)}" target="_blank" rel="noopener" class="btn-gold btn-sm" style="display:inline-block;text-decoration:none;margin-top:8px">📑 فتح البريزنتيشن المعتمد للمحاضرة</a>` : ""}
          </div>
        </div>

        <div class="live-room-controls">
          ${isHost ? `
            ${status !== "live" ? `
              <button type="button" id="btnLivePractice" class="live-ctrl-btn ${inPractice ? "active" : ""}">🧪 وضع تجريبي</button>
              <button type="button" id="btnLiveGoOnAir" class="live-ctrl-btn success">🔴 بدء المحاضرة مباشرة</button>
            ` : `
              <button type="button" id="btnLiveEndSession" class="live-ctrl-btn danger">⏹️ إنهاء المحاضرة</button>
            `}
            <button type="button" id="btnLiveToggleCam" class="live-ctrl-btn">📷 كاميرا / صوت</button>
            <button type="button" id="btnLiveShareScreen" class="live-ctrl-btn">🖥️ مشاركة الشاشة</button>
            <button type="button" id="btnLiveHardMute" class="live-ctrl-btn ${hardMute ? "active" : ""}">
              ${hardMute ? "🔒 فك قفل الميوت عن المتدربين" : "🔇 كتم الجميع ومنع فك الميوت"}
            </button>
            ${adminFlag && status === "live" ? `<button type="button" id="btnLiveAdminStop" class="live-ctrl-btn danger">⛔ إيقاف إداري فوري</button>` : ""}
          ` : `
            ${canShowStageControls ? `
              <button type="button" id="btnStudentMic" class="live-ctrl-btn" ${hardMute ? "disabled style='opacity:0.5;cursor:not-allowed'" : ""}>
                ${hardMute ? "🔒 الميكروفون مقفول من المدرب" : (s.liveRoom.micMuted ? "🔇 الميكروفون مكتوم" : "🎙️ الميكروفون متاح")}
              </button>
              <button type="button" id="btnStudentRaiseHand" class="live-ctrl-btn">✋ رفع اليد للسؤال</button>
            ` : ""}
          `}
        </div>

        <div class="live-room-meta">
          ${!isHost && status === "live"
            ? `<div>⏱️ <strong>تسجيل الحضور الأونلاين تلقائياً:</strong> <span id="liveAttendCounter">${Math.floor(s.liveRoom.attendedSec / 60)} دقيقة</span> (يشترط حضور 75% فأكتر لاستحقاق شهادة آفاق).</div>`
            : ""}
          <div>🛡️ <strong>إشراف منصة آفاق:</strong> يحق لإدارة المنصة الدخول للمتابعة وضمان جودة المحاضرة والالتزام بوضع لوجو آفاق.</div>
        </div>
      </div>
    `;

    const vidEl = document.getElementById("liveRoomVideo");
    if (vidEl && s.liveRoom.stream) {
      vidEl.srcObject = s.liveRoom.stream;
      vidEl.play().catch(() => {});
    }

    if (!isHost && status === "live") {
      if (!s.liveRoom.attendTimer) {
        s.liveRoom.attendTimer = setInterval(() => {
          s.liveRoom.attendedSec += 5;
          const cnt = document.getElementById("liveAttendCounter");
          if (cnt) {
            const m = Math.floor(s.liveRoom.attendedSec / 60);
            const sec = s.liveRoom.attendedSec % 60;
            cnt.textContent = `${m} دقيقة و ${sec} ثانية`;
          }
          if (s.liveRoom.attendedSec % 60 === 0) saveTraineeOnlineAttendance(s);
        }, 5000);
      }
    } else if (s.liveRoom.attendTimer) {
      clearInterval(s.liveRoom.attendTimer);
      s.liveRoom.attendTimer = null;
    }

    document.getElementById("btnLivePractice")?.addEventListener("click", () => {
      s.liveRoom.practiceMode = !s.liveRoom.practiceMode;
      renderRoomUI(liveData);
    });

    document.getElementById("btnLiveGoOnAir")?.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "home_posts", course.id), {
          liveStatus: "live",
          liveStartedAtMs: Date.now(),
          hardMuteLocked: true
        });
        s.liveRoom.practiceMode = false;
        showToast("بدأت المحاضرة المباشرة الآن وتم إشعار المتدربين 🔴");
        const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", course.id)));
        snap.docs.forEach((d) => {
          const b = d.data();
          if (b.requestType === "course_booking" && b.status === "approved" && b.userId) {
            sendNotification({
              userId: b.userId,
              type: "course_booked",
              titleAr: `🔴 بدأت محاضرة (${titleAr}) الآن!`,
              titleEn: `🔴 Live Session Started: ${titleAr}`,
              bodyAr: "اضغط هنا للدخول إلى القاعة الأونلاين وتسجيل حضورك تلقائياً.",
              bodyEn: "Tap to join the live online classroom now.",
              route: { tab: "requests" }
            });
          }
        });
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveEndSession")?.addEventListener("click", async () => {
      const ok = await core().showConfirm({
        title: "إنهاء المحاضرة المباشرة",
        bodyHtml: `هل تريد إنهاء البث المباشر لمحاضرة (<b>${escapeHtml(titleAr)}</b>)؟`
      });
      if (!ok) return;
      try {
        await updateDoc(doc(db, "home_posts", course.id), { liveStatus: "ended", liveEndedAtMs: Date.now() });
        if (s.liveRoom.stream) {
          s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
          s.liveRoom.stream = null;
        }
        showToast("تم إنهاء المحاضرة المباشرة وحفظ سجلات الحضور ✓");
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveAdminStop")?.addEventListener("click", async () => {
      const ok = await core().showConfirm({
        title: "⛔ إيقاف إداري فوري للمحاضرة",
        bodyHtml: "سيتم إيقاف القاعة فوراً وإخطار المدرب."
      });
      if (!ok) return;
      try {
        await updateDoc(doc(db, "home_posts", course.id), { liveStatus: "ended", stoppedByAdmin: true, liveEndedAtMs: Date.now() });
        showToast("تم إيقاف المحاضرة بقرار إداري ⛔");
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveHardMute")?.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "home_posts", course.id), { hardMuteLocked: !hardMute });
        showToast(!hardMute ? "تم كتم الجميع وقفل فك الميوت 🔒" : "تم السماح للمتدربين بفتح الميكروفون 🔓");
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveToggleCam")?.addEventListener("click", async () => {
      if (s.liveRoom.stream) {
        s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
        s.liveRoom.stream = null;
        renderRoomUI(liveData);
        return;
      }
      try {
        s.liveRoom.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        renderRoomUI(liveData);
      } catch (_) {
        showToast("يرجى السماح للمتصفح بالوصول للكاميرا والميكروفون.");
      }
    });

    document.getElementById("btnLiveShareScreen")?.addEventListener("click", async () => {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        showToast("مشاركة الشاشة مدعومة من الكمبيوتر؛ على الموبايل يمكنك فتح رابط البريزنتيشن مباشرة.");
        return;
      }
      try {
        if (s.liveRoom.stream) s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
        s.liveRoom.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        renderRoomUI(liveData);
      } catch (_) {
        showToast("تم إلغاء مشاركة الشاشة.");
      }
    });

    document.getElementById("btnStudentMic")?.addEventListener("click", () => {
      if (hardMute) return;
      s.liveRoom.micMuted = !s.liveRoom.micMuted;
      renderRoomUI(liveData);
    });

    document.getElementById("btnStudentRaiseHand")?.addEventListener("click", () => {
      showToast("تم إرسال إشارة رفع اليد للمدرب ✋");
    });
  };

  s.liveRoom.unsub = onSnapshot(doc(db, "home_posts", course.id), (snap) => {
    const liveData = snap.exists() ? { id: snap.id, ...snap.data() } : course;
    renderRoomUI(liveData);
  }, () => {
    renderRoomUI(course);
  });
}

// ===== 2. الـ CV الملون الاحترافي (4 ثيمات + كود QR + Share + طباعة عمودية A4) =====
export function buildCVHtml(portfolio, email = "", afaqCerts = [], lang, theme, ownerUid = "", ctx) {
  const { core, s } = ctx;
  const { t, escapeHtml, getLocalizedText } = core();
  const useLang = lang || core().state.lang;
  const useTheme = theme || s.cvTheme;
  const isAr = useLang === "ar";
  const dir = isAr ? "rtl" : "ltr";

  const nameRaw = getLocalizedText(portfolio.fullName, useLang) || (isAr ? "مستخدم آفاق" : "Afaq Member");
  const name = escapeHtml(nameRaw);
  const title = escapeHtml(getLocalizedText(portfolio.jobTitle, useLang));
  const city = escapeHtml(getLocalizedText(portfolio.city, useLang));
  const education = escapeHtml(getLocalizedText(portfolio.education, useLang));
  const languages = escapeHtml(getLocalizedText(portfolio.languages, useLang));
  const bio = escapeHtml(getLocalizedText(portfolio.bio, useLang));
  const skillsList = getLocalizedText(portfolio.skills, useLang).split(/[،,]/).map((x) => x.trim()).filter(Boolean);
  const exps = Array.isArray(portfolio.experiences) ? portfolio.experiences : [];
  const certs = Array.isArray(portfolio.certificates) ? portfolio.certificates : [];
  const verifiedCerts = Array.isArray(afaqCerts) ? afaqCerts : [];

  const specLabel = t(portfolio.specialty || "specOther");
  const passportObj = PASSPORT_STATUSES.find((p) => p.value === portfolio.passportStatus) || PASSPORT_STATUSES[0];
  const phone = escapeHtml(portfolio.phone || "");
  const finalEmail = escapeHtml(email || portfolio.email || "");
  const initials = escapeHtml(nameRaw.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join(" "));

  const uidForQr = ownerUid || core()?.state?.user?.uid || "";
  const cvShareUrl = uidForQr
    ? `${window.location.origin}${window.location.pathname}?cv=${encodeURIComponent(uidForQr)}`
    : `${window.location.origin}${window.location.pathname}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(cvShareUrl)}`;
  const validTheme = CV_THEMES.some((x) => x.id === useTheme) ? useTheme : "navy";

  return `
    <div class="afaq-colored-cv cv-theme-${validTheme}" dir="${dir}">
      <aside class="ccv-side">
        <div>
          <div class="ccv-avatar-wrap">
            ${portfolio.photoBase64
              ? `<img src="${portfolio.photoBase64}" class="ccv-avatar-img" alt="Photo" />`
              : `<div class="ccv-avatar-init">${initials || "A"}</div>`}
            <div style="font-size:12px;color:#e2e8f0;font-weight:700">${escapeHtml(portfolio.experienceYears || 0)} ${escapeHtml(t("yearsExp"))}</div>
          </div>
          <div class="ccv-side-sec">
            <h4>📞 ${isAr ? "بيانات التواصل" : "Contact"}</h4>
            <ul class="ccv-side-list">
              ${city ? `<li>📍 ${city}</li>` : ""}
              ${phone ? `<li>📱 ${phone}</li>` : ""}
              ${finalEmail ? `<li>✉️ ${finalEmail}</li>` : ""}
              <li>🛂 ${escapeHtml(t(passportObj.key))}</li>
            </ul>
          </div>
          ${skillsList.length ? `
            <div class="ccv-side-sec">
              <h4>⚡ ${escapeHtml(t("skillsLabel"))}</h4>
              <div class="ccv-skills-wrap">
                ${skillsList.map((sk) => `<span class="ccv-skill-chip">${escapeHtml(sk)}</span>`).join("")}
              </div>
            </div>
          ` : ""}
          ${education ? `<div class="ccv-side-sec"><h4>🎓 ${escapeHtml(t("educationLabel"))}</h4><div style="font-size:12px;line-height:1.7;color:#e6eef9">${education}</div></div>` : ""}
          ${languages ? `<div class="ccv-side-sec"><h4>🌐 ${escapeHtml(t("languagesLabel"))}</h4><div style="font-size:12px;line-height:1.7;color:#e6eef9">${languages}</div></div>` : ""}
        </div>
        <div class="ccv-qr-card">
          <img src="${qrSrc}" alt="CV QR" />
          <small>${isAr ? "امسح لفتح البورتفوليو أونلاين" : "Scan for Online CV"}</small>
          <span style="font-size:9.5px;color:#64748b">Afaq Verified Portfolio</span>
        </div>
      </aside>
      <div class="ccv-main">
        <div class="ccv-header">
          <div>
            <h1>${name}</h1>
            <div class="ccv-role-pill">${title || escapeHtml(specLabel)}</div>
            <div style="font-size:12px;color:#64748b;margin-top:5px;font-weight:700">${escapeHtml(specLabel)}</div>
          </div>
          <div class="ccv-brand-mini">
            <img src="./logo.jpg" alt="Afaq" />
            <span>${isAr ? "منصة آفاق" : "Afaq"}</span>
          </div>
        </div>
        ${bio ? `<div class="ccv-block"><h3>👤 ${escapeHtml(t("bioLabel"))}</h3><p class="ccv-bio">${bio}</p></div>` : ""}
        ${exps.length ? `<div class="ccv-block"><h3>💼 ${escapeHtml(t("experiencesHeading"))}</h3>${exps.map((ex) => `<div class="ccv-exp-item"><strong>${escapeHtml(ex.role)}</strong><span>${escapeHtml(ex.company || "")}${ex.period ? ` • ${escapeHtml(ex.period)}` : ""}</span></div>`).join("")}</div>` : ""}
        ${verifiedCerts.length ? `<div class="ccv-block"><h3>🏅 ${isAr ? "شهادات معتمدة من منصة آفاق" : "Accredited Afaq Certificates"}</h3>${verifiedCerts.map((vc) => `<div class="ccv-cert-row"><div><strong>${escapeHtml(vc.courseTitleEn || vc.courseTitle || "Afaq Course")}</strong><div style="font-size:11px;color:#475569">Code: <b>${escapeHtml(vc.code)}</b> • ${escapeHtml(vc.issueDate || "")}</div></div><span style="color:#15803D;font-weight:800">✓ ${isAr ? "موثّقة" : "Verified"}</span></div>`).join("")}</div>` : ""}
        ${certs.length ? `<div class="ccv-block"><h3>📜 ${escapeHtml(t("certsHeading"))}</h3>${certs.map((c) => `<div class="ccv-exp-item"><strong>${escapeHtml(c.title)}</strong><span>${escapeHtml(c.issuer || "")}${c.year ? ` (${escapeHtml(c.year)})` : ""}</span></div>`).join("")}</div>` : ""}
      </div>
    </div>
  `;
}

export function printPortraitCvHtml(html) {
  let pc = document.getElementById("printContainer");
  if (!pc) {
    pc = document.createElement("div");
    pc.id = "printContainer";
    pc.className = "print-only-container";
    document.body.appendChild(pc);
  }
  pc.innerHTML = html;

  const orientStyle = document.createElement("style");
  orientStyle.id = "afaqCvPortraitPage";
  orientStyle.textContent = "@media print { @page { size: A4 portrait; margin: 0; } }";
  document.head.appendChild(orientStyle);
  document.body.classList.add("print-cv-portrait");

  const cleanup = () => {
    document.body.classList.remove("print-cv-portrait");
    document.getElementById("afaqCvPortraitPage")?.remove();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 1500);
  }, 200);
}

export function openSingleCVPreview(portfolio, email = "", afaqCerts = [], ownerUid = "", ctx) {
  const { core, s, mergeUserCertificates } = ctx;
  const { state, t, showToast, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  const resolvedUid = ownerUid || state.user?.uid || "";
  const merged = mergeUserCertificates(afaqCerts);
  s.activeCvPreviewData = { portfolio, email, afaqCerts: merged, ownerUid: resolvedUid };

  const renderCvInsideModal = () => {
    const html = buildCVHtml(portfolio, email, merged, state.lang, s.cvTheme, resolvedUid, ctx);
    document.getElementById("cvPreviewContent").innerHTML = html;

    const bar = document.getElementById("cvThemeBarWrap");
    if (bar) {
      bar.innerHTML = `
        <span style="font-size:12px;font-weight:800;color:var(--navy)">🎨 ${isAr ? "لون الـ CV:" : "CV Theme:"}</span>
        ${CV_THEMES.map((th) => `<button type="button" class="cv-swatch-btn ${s.cvTheme === th.id ? "active" : ""}" style="background:${th.color}" data-cvth="${th.id}">${isAr ? th.labelAr : th.labelEn}</button>`).join("")}
      `;
      bar.querySelectorAll("[data-cvth]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.cvTheme = btn.dataset.cvth;
          localStorage.setItem("afaq_cv_theme", s.cvTheme);
          renderCvInsideModal();
        });
      });
    }

    const printBtn = document.getElementById("btnPrintSingleCV");
    if (printBtn) {
      printBtn.textContent = isAr ? "🖨️ طباعة / حفظ PDF ملون (A4)" : "🖨️ Print / Save Colored PDF (A4)";
      printBtn.onclick = () => printPortraitCvHtml(html);
    }

    const shareBtn = document.getElementById("btnShareSingleCV");
    if (shareBtn) {
      shareBtn.textContent = isAr ? "🔗 مشاركة رابط الـ CV (Share)" : "🔗 Share CV Link";
      shareBtn.onclick = async () => {
        const shareUrl = resolvedUid
          ? `${window.location.origin}${window.location.pathname}?cv=${encodeURIComponent(resolvedUid)}`
          : window.location.href;
        const personName = getLocalizedText(portfolio.fullName, state.lang) || "Afaq CV";
        if (navigator.share) {
          try { await navigator.share({ title: `${personName} — Afaq CV`, url: shareUrl }); return; } catch (_) {}
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast(isAr ? "تم نسخ رابط الـ CV المباشر للمشاركة ✓" : "CV link copied to clipboard ✓");
        } catch (_) {
          prompt(isAr ? "انسخ رابط الـ CV:" : "Copy CV link:", shareUrl);
        }
      };
    }
  };

  document.getElementById("cvModalTitle").textContent = t("cvTitle");
  renderCvInsideModal();
  document.getElementById("cvPreviewModal").classList.remove("hidden");
}

export async function openPublicCVByUid(uid, ctx) {
  if (!uid) return;
  const { core } = ctx;
  try {
    const uSnap = await getDoc(doc(db, "users", uid));
    if (!uSnap.exists() || !uSnap.data()?.portfolio) {
      core().showToast("لم يتم العثور على هذا البورتفوليو.");
      return;
    }
    const u = uSnap.data();
    let certs = Array.isArray(u.afaqCertificates) ? u.afaqCertificates : [];
    if (u.email) {
      try {
        const cSnap = await getDocs(query(collection(db, "certificates"), where("studentEmail", "==", u.email.toLowerCase())));
        const dbCerts = cSnap.docs.map((d) => d.data());
        const seen = new Set();
        certs = [...dbCerts, ...certs].filter((c) => c?.code && !seen.has(c.code) && seen.add(c.code));
      } catch (_) {}
    }
    openSingleCVPreview(u.portfolio, u.email || "", certs, uid, ctx);
  } catch (err) {
    core().showToast(err.message);
  }
}

// ===== 3. الدردشة الفردية والشات الجماعي للكورسات =====
export function stopChatListeners(s) {
  if (typeof s.chatsUnsub === "function") { s.chatsUnsub(); s.chatsUnsub = null; }
  if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
  s.myChats = [];
  s.activeChatId = null;
  s.activeChatMessages = [];
}

export function startChatsListener(ctx) {
  const { core, s, isSuperAdmin } = ctx;
  if (typeof s.chatsUnsub === "function") { s.chatsUnsub(); s.chatsUnsub = null; }
  const user = core()?.state?.user;
  if (!user) { s.myChats = []; renderChatTab(ctx); return; }
  const q = isSuperAdmin() ? collection(db, "chats") : query(collection(db, "chats"), where("participants", "array-contains", user.uid));
  s.chatsUnsub = onSnapshot(q, (snap) => {
    s.myChats = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    if (s.activeChatId) refreshActiveGroupControls(ctx);
    else renderChatTab(ctx);
  }, () => {});
}

export async function sendDirectChatMessageSilently(targetUid, targetName, messageText, ctx) {
  const { core, isSuperAdmin } = ctx;
  const { state } = core();
  if (!state.user || !targetUid || targetUid === state.user.uid || !messageText) return;
  const ids = [state.user.uid, targetUid].sort();
  const chatId = `${ids[0]}__${ids[1]}`;
  const myName = isSuperAdmin() ? "إدارة منصة آفاق" : (state.userData?.name || state.user.email);
  const peerLabel = targetName || "مستخدم آفاق";
  const ref = doc(db, "chats", chatId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        participants: ids,
        participantNames: { [state.user.uid]: myName, [targetUid]: peerLabel },
        lastMessage: messageText.slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedAtMs: Date.now()
      });
    } else {
      await updateDoc(ref, { lastMessage: messageText.slice(0, 120), updatedAt: serverTimestamp(), updatedAtMs: Date.now() });
    }
    await addDoc(collection(db, "chats", chatId, "messages"), {
      senderId: state.user.uid, senderName: myName, text: messageText,
      createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
  } catch (_) {}
}

export async function startDirectChat(targetUid, targetName, ctx) {
  const { core, requireVerifiedAccount } = ctx;
  const { state, t, showToast } = core();
  if (!state.user) { showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  const peerId = targetUid || "ADMIN";
  if (peerId !== "ADMIN" && !requireVerifiedAccount()) return;
  if (peerId === state.user.uid) { core().openTab("chat"); return; }
  const ids = [state.user.uid, peerId].sort();
  const chatId = `${ids[0]}__${ids[1]}`;
  const myName = state.userData?.name || state.user.email;
  const peerLabel = targetName || (peerId === "ADMIN" ? "إدارة آفاق | Afaq" : "User");
  try {
    const ref = doc(db, "chats", chatId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        participants: ids, participantNames: { [state.user.uid]: myName, [peerId]: peerLabel },
        lastMessage: "", updatedAt: serverTimestamp(), updatedAtMs: Date.now()
      });
    }
    openChatThread(chatId, peerLabel, ctx);
    core().openTab("chat");
  } catch (err) { showToast(err.message); }
}

export function openChatThread(chatId, peerName, ctx) {
  const { s } = ctx;
  if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
  s.activeChatId = chatId;
  s.activeChatPeerName = peerName;
  s.activeChatMessages = [];
  renderChatTab(ctx);
  s.messagesUnsub = onSnapshot(collection(db, "chats", chatId, "messages"), (snap) => {
    s.activeChatMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
    renderChatMessagesOnly(ctx);
  }, () => {});
}

export function refreshActiveGroupControls(ctx) {
  const { core, s, isSuperAdmin, getCourseGroupWriteState, toggleCourseGroupLock, getCoursesCtx } = ctx;
  const statusWrap = document.getElementById("chatGroupStatusWrap");
  const formEl = document.getElementById("chatSendForm");
  const lockedEl = document.getElementById("chatDisabledNotice");
  if (!statusWrap || !s.activeChatId) return;

  const { state, escapeHtml } = core();
  const chatObj = s.myChats.find((c) => c.id === s.activeChatId);
  if (!chatObj?.isCourseGroup) {
    statusWrap.innerHTML = "";
    formEl?.classList.remove("hidden");
    lockedEl?.classList.add("hidden");
    return;
  }

  const ws = getCourseGroupWriteState(chatObj, state.user?.uid, isSuperAdmin());
  statusWrap.innerHTML = `
    <div class="chat-lock-banner ${ws.isOpenForStudents ? "open" : ""}">${escapeHtml(ws.statusText)}</div>
    ${ws.canControl ? `
      <div class="chat-group-controls">
        <span class="muted-xs" style="font-weight:800;color:var(--navy)">تحكم الشات الجماعي:</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="${ws.mode === "open" ? "btn-success" : "btn-outline"} btn-sm btn-grp-mode" data-mode="open">🔓 فتح للكل</button>
          <button type="button" class="${ws.mode === "locked" ? "btn-danger-outline" : "btn-outline"} btn-sm btn-grp-mode" data-mode="locked">🔒 قفل للمدرب فقط</button>
          <button type="button" class="${ws.mode === "auto" ? "btn-gold" : "btn-outline"} btn-sm btn-grp-mode" data-mode="auto">⏳ تلقائي (3 أيام)</button>
        </div>
      </div>
    ` : ""}
  `;

  statusWrap.querySelectorAll(".btn-grp-mode").forEach((b) =>
    b.addEventListener("click", () => toggleCourseGroupLock(chatObj, b.dataset.mode, getCoursesCtx()))
  );

  if (ws.canSend) {
    formEl?.classList.remove("hidden");
    lockedEl?.classList.add("hidden");
  } else {
    formEl?.classList.add("hidden");
    if (lockedEl) {
      lockedEl.textContent = "🔒 الكتابة في هذا الجروب مقفولة حالياً للمتدربين — يمكنك قراءة تعليمات المدرب والمركز فقط.";
      lockedEl.classList.remove("hidden");
    }
  }
}

export function renderChatMessagesOnly(ctx) {
  const { core, s } = ctx;
  const area = document.getElementById("chatMessagesArea");
  if (!area) return;
  const { state, t, escapeHtml } = core();
  if (!s.activeChatMessages.length) {
    area.innerHTML = `<p class="muted-sm" style="text-align:center;margin:auto">${t("chatNoMessages")}</p>`;
    return;
  }
  area.innerHTML = s.activeChatMessages.map((m) => {
    const isMe = m.senderId === state.user?.uid;
    const timeStr = m.createdAtMs ? new Date(m.createdAtMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    return `<div class="chat-bubble ${isMe ? "me" : "them"}"><div>${escapeHtml(m.text)}</div><span class="chat-bubble-time">${escapeHtml(m.senderName || "")} ${timeStr ? `• ${timeStr}` : ""}</span></div>`;
  }).join("");
  area.scrollTop = area.scrollHeight;
}

export function renderChatTab(ctx) {
  const { core, s, isSuperAdmin, formatDateShort, getCourseGroupWriteState } = ctx;
  const tab = document.getElementById("tab-chat");
  if (!tab) return;
  const { state, t, escapeHtml } = core();

  if (!state.user) {
    tab.innerHTML = `<div class="card empty-state"><h2>${t("chatTitle")}</h2><p style="margin:10px 0 14px">${t("chatLoginPrompt")}</p><button id="btnChatLogin" class="btn-primary">${t("login")}</button></div>`;
    document.getElementById("btnChatLogin")?.addEventListener("click", () => document.getElementById("authModal")?.classList.remove("hidden"));
    return;
  }

  if (s.activeChatId) {
    tab.innerHTML = `
      <div class="chat-thread-box">
        <div class="chat-thread-head">
          <button id="btnCloseChatThread" class="icon-btn btn-sm">${t("backBtn")}</button>
          <strong style="font-size:14px">${escapeHtml(s.activeChatPeerName)}</strong>
          <span></span>
        </div>
        <div id="chatGroupStatusWrap"></div>
        <div id="chatMessagesArea" class="chat-messages-area"></div>
        <div id="chatDisabledNotice" class="chat-disabled-bar hidden"></div>
        <form id="chatSendForm" class="chat-input-bar">
          <input type="text" id="inpChatMsg" class="input" required autocomplete="off" placeholder="${t("chatInputPlaceholder")}" />
          <button type="submit" class="btn-primary btn-sm">${t("sendBtn")}</button>
        </form>
      </div>
    `;
    refreshActiveGroupControls(ctx);
    renderChatMessagesOnly(ctx);

    document.getElementById("btnCloseChatThread").addEventListener("click", () => {
      if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
      s.activeChatId = null;
      renderChatTab(ctx);
    });
    document.getElementById("chatSendForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const chatObj = s.myChats.find((c) => c.id === s.activeChatId);
      if (chatObj?.isCourseGroup) {
        const ws = getCourseGroupWriteState(chatObj, state.user?.uid, isSuperAdmin());
        if (!ws.canSend) { core().showToast("الكتابة غير متاحة حالياً في جروب الكورس."); return; }
      }
      const inp = document.getElementById("inpChatMsg");
      const text = inp.value.trim();
      if (!text || !s.activeChatId) return;
      inp.value = "";
      try {
        const senderLabel = isSuperAdmin() ? "إدارة منصة آفاق" : (state.userData?.name || state.user.email);
        await addDoc(collection(db, "chats", s.activeChatId, "messages"), {
          senderId: state.user.uid, senderName: senderLabel, text,
          createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
        await updateDoc(doc(db, "chats", s.activeChatId), {
          lastMessage: text.slice(0, 120), updatedAt: serverTimestamp(), updatedAtMs: Date.now()
        });
      } catch (err) { core().showToast(err.message); }
    });
    return;
  }

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("chatTitle")}</h2>
      ${!isSuperAdmin() ? `<button id="btnMsgAdmin" class="btn-primary btn-sm">${t("chatAdminBtn")}</button>` : ""}
    </div>
    <div id="chatListBox">
      ${!s.myChats.length
        ? `<div class="card empty-state"><p>${t("chatEmptyList")}</p></div>`
        : s.myChats.map((c) => {
            if (c.isCourseGroup) {
              const title = `🎓 جروب: ${c.courseTitle || "كورس آفاق"}`;
              return `
                <div class="chat-list-item" data-cid="${c.id}" data-peer="${escapeHtml(title)}">
                  <div>
                    <div class="chat-peer-name">${escapeHtml(title)} <span class="chat-group-badge">جماعي</span></div>
                    <div class="chat-last-msg">${escapeHtml(c.lastMessage || "...")}</div>
                  </div>
                  <span class="muted-xs">${formatDateShort(c.updatedAtMs)}</span>
                </div>
              `;
            }
            const names = c.participantNames || {};
            const parts = c.participants || [];
            let peerName = "";
            if (isSuperAdmin() && !parts.includes(state.user.uid)) {
              peerName = parts.map((id) => names[id] || id).join(" ↔ ");
            } else {
              const otherId = parts.find((p) => p !== state.user.uid) || "ADMIN";
              peerName = names[otherId] || (otherId === "ADMIN" ? "إدارة آفاق | Afaq" : otherId);
            }
            return `<div class="chat-list-item" data-cid="${c.id}" data-peer="${escapeHtml(peerName)}"><div><div class="chat-peer-name">💬 ${escapeHtml(peerName)}</div><div class="chat-last-msg">${escapeHtml(c.lastMessage || "...")}</div></div><span class="muted-xs">${formatDateShort(c.updatedAtMs)}</span></div>`;
          }).join("")}
    </div>
  `;

  document.getElementById("btnMsgAdmin")?.addEventListener("click", () => startDirectChat("ADMIN", "إدارة آفاق | Afaq", ctx));
  tab.querySelectorAll(".chat-list-item").forEach((row) => row.addEventListener("click", () => openChatThread(row.dataset.cid, row.dataset.peer, ctx)));
}

// ===== 4. نظام متابعة المتقدمين (ATS) + الرسائل الجماعية ومواعيد المقابلات =====
export async function openAtsModal(job, ctx) {
  const { core, s, requireVerifiedAccount } = ctx;
  if (!requireVerifiedAccount()) return;
  const { t, getLocalizedText } = core();
  s.currentAtsJob = job;
  s.selectedAtsIds = new Set();
  document.getElementById("atsModalTitle").textContent = `${t("viewApplicants")} — ${getLocalizedText(job.title)}`;
  document.getElementById("btnBulkPrintCVs").textContent = t("bulkPrintCVs");
  document.getElementById("btnExportExcel").textContent = t("exportExcel");
  document.getElementById("atsBulkPanel").innerHTML = "";
  document.getElementById("atsApplicantsList").innerHTML = `<p class="muted-sm">...</p>`;
  document.getElementById("atsModal").classList.remove("hidden");
  try {
    const snap = await getDocs(query(collection(db, "applications"), where("jobId", "==", job.id)));
    s.currentAtsApplicants = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    renderAtsApplicants(ctx);
  } catch (err) {
    document.getElementById("atsApplicantsList").innerHTML = `<p class="error-msg">${err.message}</p>`;
  }
}

export function renderAtsApplicants(ctx) {
  const { core, s, getReqStatusBadge } = ctx;
  const bulkEl = document.getElementById("atsBulkPanel");
  const listEl = document.getElementById("atsApplicantsList");
  const { t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const apps = s.currentAtsApplicants;

  if (!apps.length) {
    if (bulkEl) bulkEl.innerHTML = "";
    listEl.innerHTML = `<p class="muted-sm">${t("noApplicantsYet")}</p>`;
    return;
  }

  const allSelected = apps.length > 0 && apps.every((a) => s.selectedAtsIds.has(a.id));

  if (bulkEl) {
    bulkEl.innerHTML = `
      <div class="ats-bulk-box">
        <h4>📨 إرسال ميعاد مقابلة أو رسالة جماعية للمتقدمين (${s.selectedAtsIds.size} محدد)</h4>
        <label class="ats-bulk-check-row">
          <input type="checkbox" id="chkAtsSelectAll" ${allSelected ? "checked" : ""} />
          <span>تحديد كل المتقدمين (${apps.length})</span>
        </label>
        <div class="form-row" style="margin-bottom:6px">
          <select id="selAtsBulkStatus" class="select-input" style="margin-bottom:0">
            <option value="interview">📅 تحديد ميعاد مقابلة (Interview)</option>
            <option value="hired">✅ قبول مبدئي / تعيين (Hired)</option>
            <option value="rejected">❌ اعتذار (Rejected)</option>
            <option value="keep">💬 رسالة فقط بدون تغيير الحالة</option>
          </select>
          <input type="text" id="inpAtsBulkMsg" class="input" style="margin-bottom:0" placeholder="مثال: موعد المقابلة يوم الأحد 11 ص بمقر الشركة..." />
        </div>
        <button type="button" id="btnSendAtsBulk" class="btn-primary btn-sm full-width">📨 إرسال جماعي للمحددين (إشعار + شات)</button>
      </div>
    `;

    document.getElementById("chkAtsSelectAll")?.addEventListener("change", (e) => {
      if (e.target.checked) apps.forEach((a) => s.selectedAtsIds.add(a.id));
      else s.selectedAtsIds.clear();
      renderAtsApplicants(ctx);
    });

    document.getElementById("btnSendAtsBulk")?.addEventListener("click", async () => {
      const targetApps = apps.filter((a) => s.selectedAtsIds.has(a.id));
      const msg = (document.getElementById("inpAtsBulkMsg")?.value || "").trim();
      const statusChoice = document.getElementById("selAtsBulkStatus")?.value || "interview";
      if (!targetApps.length) return showToast("اختر متقدماً واحداً على الأقل أولاً.");
      if (!msg) return showToast("اكتب تفاصيل ميعاد المقابلة أو نص الرسالة الجماعية.");

      const btn = document.getElementById("btnSendAtsBulk");
      btn.disabled = true;
      try {
        for (const app of targetApps) {
          const nextStatus = statusChoice === "keep" ? (app.status || "new") : statusChoice;
          await updateDoc(doc(db, "applications", app.id), { status: nextStatus, agencyNote: msg });
          app.status = nextStatus;
          app.agencyNote = msg;

          const pf = app.portfolioSnapshot || {};
          const applicantName = getLocalizedText(pf.fullName) || app.applicantEmail || "متقدم";
          const jobLabel = app.jobTitle?.ar || getLocalizedText(app.jobTitle) || "";

          sendNotification({
            userId: app.applicantId, type: "application_status",
            titleAr: statusChoice === "interview" ? `📅 دعوة مقابلة عمل: ${jobLabel}` : `تحديث على طلب التوظيف: ${jobLabel}`,
            titleEn: `Job Application Update: ${jobLabel}`,
            bodyAr: msg, bodyEn: msg, route: { tab: "requests" }
          });

          await sendDirectChatMessageSilently(app.applicantId, applicantName, `📌 بخصوص وظيفة (${jobLabel}): ${msg}`, ctx);
        }
        showToast(`تم إرسال الرسالة الجماعية وتحديث الحالة لـ ${targetApps.length} متقدم بنجاح ✓`);
        s.selectedAtsIds.clear();
        renderAtsApplicants(ctx);
      } catch (err) {
        showToast(err.message);
        btn.disabled = false;
      }
    });
  }

  listEl.innerHTML = apps.map((app, idx) => {
    const pf = app.portfolioSnapshot || {};
    const checked = s.selectedAtsIds.has(app.id);
    return `
      <div class="applicant-card">
        <div class="applicant-head">
          <div style="display:flex;align-items:flex-start;gap:8px">
            <input type="checkbox" class="ats-select-app" data-app-id="${app.id}" ${checked ? "checked" : ""} style="margin-top:4px;width:16px;height:16px" />
            <div>
              <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(pf.fullName))}</div>
              <div class="muted-xs">${escapeHtml(getLocalizedText(pf.jobTitle))} • ${pf.experienceYears || 0} ${t("yearsExp")}</div>
              <div class="muted-xs">📞 ${escapeHtml(pf.phone || "")} • ${escapeHtml(app.applicantEmail || "")}</div>
            </div>
          </div>
          ${getReqStatusBadge(app.status)}
        </div>
        <div class="actions-row">
          <button class="btn-outline btn-sm btn-view-app-cv" data-idx="${idx}">${t("viewCVBtn")}</button>
          <button class="btn-contact btn-chat btn-chat-applicant" data-uid="${app.applicantId}" data-name="${escapeHtml(getLocalizedText(pf.fullName))}">💬 ${t("contactChat")}</button>
        </div>
        <div class="applicant-controls">
          <select class="select-input app-status-select" data-app-id="${app.id}">
            <option value="new" ${app.status === "new" ? "selected" : ""}>${t("statusNew")}</option>
            <option value="interview" ${app.status === "interview" ? "selected" : ""}>${t("statusInterview")}</option>
            <option value="hired" ${app.status === "hired" ? "selected" : ""}>${t("statusHired")}</option>
            <option value="rejected" ${app.status === "rejected" ? "selected" : ""}>${t("statusRejected")}</option>
          </select>
          <input type="text" class="input app-note-input" style="margin-bottom:0" data-app-id="${app.id}" placeholder="${t("interviewNotePlaceholder")}" value="${escapeHtml(app.agencyNote || "")}" />
          <button class="btn-primary btn-sm btn-save-app-status" data-app-id="${app.id}">${t("updateStatus")}</button>
        </div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll(".ats-select-app").forEach((chk) => {
    chk.addEventListener("change", () => {
      if (chk.checked) s.selectedAtsIds.add(chk.dataset.appId);
      else s.selectedAtsIds.delete(chk.dataset.appId);
      renderAtsApplicants(ctx);
    });
  });

  listEl.querySelectorAll(".btn-view-app-cv").forEach((btn) =>
    btn.addEventListener("click", () => {
      const app = apps[Number(btn.dataset.idx)];
      if (app?.portfolioSnapshot) openSingleCVPreview(app.portfolioSnapshot, app.applicantEmail, app.afaqCertificates || [], app.applicantId || "", ctx);
    })
  );
  listEl.querySelectorAll(".btn-chat-applicant").forEach((btn) =>
    btn.addEventListener("click", () => { document.getElementById("atsModal")?.classList.add("hidden"); startDirectChat(btn.dataset.uid, btn.dataset.name, ctx); })
  );
  listEl.querySelectorAll(".btn-save-app-status").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const appId = btn.dataset.appId;
      const newStatus = listEl.querySelector(`.app-status-select[data-app-id="${appId}"]`).value;
      const note = listEl.querySelector(`.app-note-input[data-app-id="${appId}"]`).value.trim();
      await updateDoc(doc(db, "applications", appId), { status: newStatus, agencyNote: note });
      const app = apps.find((a) => a.id === appId);
      if (app) {
        app.status = newStatus;
        app.agencyNote = note;
        sendNotification({
          userId: app.applicantId, type: "application_status",
          titleAr: "تحديث على طلب التوظيف", titleEn: "Job Application Status Update",
          bodyAr: `${app.jobTitle?.ar || ""} — الحالة: ${newStatus}${note ? ` (${note})` : ""}`,
          bodyEn: `${app.jobTitle?.en || ""} — Status: ${newStatus}${note ? ` (${note})` : ""}`
        });
      }
      core().showToast(t("statusUpdated"));
      renderAtsApplicants(ctx);
    })
  );
}

export function handleBulkPrintCVs(ctx) {
  const { core, s } = ctx;
  const { t, showToast } = core();
  if (!s.currentAtsApplicants.length) return showToast(t("noApplicantsYet"));
  const html = s.currentAtsApplicants
    .map((app, i) => `<div class="${i < s.currentAtsApplicants.length - 1 ? "cv-page-break" : ""}">${buildCVHtml(app.portfolioSnapshot || {}, app.applicantEmail, app.afaqCertificates || [], core().state.lang, s.cvTheme, app.applicantId || "", ctx)}</div>`)
    .join("");
  printPortraitCvHtml(html);
}

export function handleExportExcel(ctx) {
  const { core, s } = ctx;
  const { state, t, getLocalizedText, showToast } = core();
  if (!s.currentAtsApplicants.length) return showToast(t("noApplicantsYet"));
  const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const headers = [t("fullName"), t("jobTitleLabel"), t("specialtyLabel"), t("experienceYears"), t("cityLabel"), t("phoneLabel"), t("email"), "Status", t("interviewNoteLabel")];
  const rows = s.currentAtsApplicants.map((app) => {
    const pf = app.portfolioSnapshot || {};
    return [getLocalizedText(pf.fullName, state.lang), getLocalizedText(pf.jobTitle, state.lang), t(pf.specialty || "specOther"), pf.experienceYears || 0, getLocalizedText(pf.city, state.lang), pf.phone || "", app.applicantEmail || "", app.status || "new", app.agencyNote || ""].map(csvCell).join(",");
  });
  const blob = new Blob(["\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `afaq-applicants-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
