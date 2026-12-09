// ===== وحدة مساعدة لـ step3 (v29): الـ CV الملون، الدردشة المربوطة بالإشعارات، شات طلبات العمالة المباشر، ونظام الـ ATS =====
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

// ===== 1. ربط القاعة الأونلاين الموحّدة (v29) بدون أي تكرار =====
export function stopLiveClassroomMedia(s) {
  if (s?.liveRoom?.attendTimer) {
    clearInterval(s.liveRoom.attendTimer);
    s.liveRoom.attendTimer = null;
  }
  if (s?.liveRoom?.unsub) {
    try { s.liveRoom.unsub(); } catch (_) {}
    s.liveRoom.unsub = null;
  }
  if (s?.liveRoom?.stream) {
    s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
    s.liveRoom.stream = null;
  }
}

export async function saveTraineeOnlineAttendance() {
  // يتم تسجيل الحضور تلقائياً داخل live-classroom.js?v=31
}

export function closeLiveClassroomModal(s) {
  stopLiveClassroomMedia(s);
  if (window.AfaqLiveRoom?.closeLiveClassroom) {
    window.AfaqLiveRoom.closeLiveClassroom();
  } else {
    document.getElementById("liveClassroomModal")?.classList.add("hidden");
  }
}

export async function openLiveClassroomModal(course, options = {}, ctx) {
  const { core, isSuperAdmin } = ctx;
  const { state, getLocalizedText, showToast } = core();
  if (!state.user || !course?.id) {
    showToast(core().t("loginRequired"));
    return;
  }
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title) || "محاضرة آفاق";
  const sched = Array.isArray(course.schedule) ? course.schedule : [];
  const lecIdx = Number(options.lectureIndex || 0);
  const lec = sched[lecIdx] || sched[0] || {};
  const sid = options.sessionId || lec.sessionId || `course_${course.id}_lec_${lecIdx + 1}`;
  const isHost = Boolean(options.isHost || isSuperAdmin() || course.trainerId === state.user.uid);

  const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=31"));
  if (isHost) {
    await mod.launchCourseLiveSession({
      sessionId: sid,
      courseId: course.id,
      courseTitle: titleAr,
      lectureTitle: lec.title || `المحاضرة ${lecIdx + 1}`,
      lectureNumber: lecIdx + 1,
      scheduledDate: lec.date || course.startDate || "",
      startTime: lec.timeFrom || course.timeFrom || "20:00",
      endTime: lec.timeTo || course.timeTo || "22:00",
      startAtMs: lec.startAtMs || course.startAtMs || 0,
      trainerId: course.trainerId || state.user.uid,
      trainerName: course.providerName || state.userData?.name || "المحاضر",
      trainerPhone: course.trainerPhone || state.userData?.portfolio?.phone || "",
      status: "live"
    });
  } else {
    await mod.openLiveClassroom(sid, {
      courseId: course.id,
      courseTitle: titleAr,
      lectureTitle: lec.title || `المحاضرة ${lecIdx + 1}`,
      scheduledDate: lec.date || course.startDate || "",
      startTime: lec.timeFrom || course.timeFrom || "20:00",
      startAtMs: lec.startAtMs || course.startAtMs || 0,
      trainerId: course.trainerId || "",
      trainerName: course.providerName || "المدرب",
      bookingId: options.bookingId || ""
    });
  }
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

// ===== 3. الدردشة الفردية + جروب الكورسات + شات طلبات العمالة المباشر (mp_<id>) + إشعارات الجرس =====
function isManpowerAdminUser(isSuperAdminFn) {
  return Boolean((typeof isSuperAdminFn === "function" && isSuperAdminFn()) || window.AfaqRBAC?.can?.("manpower"));
}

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

  let q;
  if (isSuperAdmin()) {
    q = collection(db, "chats");
  } else if (isManpowerAdminUser(isSuperAdmin)) {
    q = query(collection(db, "chats"), where("participants", "array-contains-any", [user.uid, "ADMIN"]));
  } else {
    q = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
  }

  s.chatsUnsub = onSnapshot(q, (snap) => {
    s.myChats = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    if (s.activeChatId) refreshActiveGroupControls(ctx);
    else renderChatTab(ctx);
  }, () => {});
}

// إنشاء أو فتح شات مباشر مربوط برقم طلب العمالة (للشركات ومكاتب إلحاق العمالة والسياحة <-> إدارة آفاق)
export async function openOrCreateManpowerChat(req, ctx, autoNavigate = true) {
  const { core, isSuperAdmin } = ctx;
  const { state, showToast } = core();
  if (!state.user || !req?.id) return null;

  const chatId = `mp_${req.id}`;
  const requesterUid = req.userId || state.user.uid;
  const companyLabel = req.companyName || req.userName || "جهة طالبة عمالة";
  const specLabel = req.neededSpec || "طلب عمالة";
  const titleLabel = `🤝 طلب عمالة: ${companyLabel} (${specLabel})`;
  const ref = doc(db, "chats", chatId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const openingText =
        `📋 تم فتح شات متابعة طلب العمالة مع إدارة منصة آفاق:\n` +
        `• الجهة الطالبة: ${companyLabel}\n` +
        `• التخصص المطلوب: ${specLabel}\n` +
        `• العدد المطلوب: ${req.count || 1}\n` +
        `• التفاصيل: ${req.details || "-"}`;

      await setDoc(ref, {
        isManpowerChat: true,
        manpowerRequestId: req.id,
        requesterUid,
        companyName: companyLabel,
        neededSpec: specLabel,
        participants: Array.from(new Set([requesterUid, "ADMIN"])),
        participantNames: {
          [requesterUid]: companyLabel,
          ADMIN: "إدارة منصة آفاق — قسم العمالة"
        },
        lastMessage: openingText.slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedAtMs: Date.now()
      });

      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: requesterUid,
        senderName: companyLabel,
        text: openingText,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
    }

    if (autoNavigate) {
      const peerTitle = isManpowerAdminUser(isSuperAdmin)
        ? titleLabel
        : `🤝 إدارة آفاق — طلب عمالة (${specLabel})`;
      openChatThread(chatId, peerTitle, ctx);
      core().openTab("chat");
    }
    return chatId;
  } catch (err) {
    if (autoNavigate) showToast(err.message);
    return null;
  }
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
  s.activeChatPeerName = peerName || "محادثة آفاق";
  s.activeChatMessages = [];
  renderChatTab(ctx);
  s.messagesUnsub = onSnapshot(collection(db, "chats", chatId, "messages"), (snap) => {
    s.activeChatMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
    renderChatMessagesOnly(ctx);
  }, () => {});
}

export function openChatById(chatId, peerName, ctx) {
  if (!chatId) { ctx.core().openTab("chat"); return; }
  const found = ctx.s.myChats.find((c) => c.id === chatId);
  let resolvedName = peerName || "";
  if (!resolvedName && found) {
    if (found.isCourseGroup) resolvedName = `🎓 جروب: ${found.courseTitle || "كورس آفاق"}`;
    else if (found.isManpowerChat) resolvedName = `🤝 طلب عمالة: ${found.companyName || found.neededSpec || "آفاق"}`;
    else resolvedName = "محادثة مباشرة";
  }
  openChatThread(chatId, resolvedName || "محادثة آفاق", ctx);
  ctx.core().openTab("chat");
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
    if (chatObj?.isManpowerChat) {
      statusWrap.innerHTML = `<div class="chat-lock-banner open">🤝 محادثة متابعة طلب عمالة مباشر مع إدارة منصة آفاق — ${escapeHtml(chatObj.neededSpec || "")}</div>`;
    } else {
      statusWrap.innerHTML = "";
    }
    formEl?.classList.remove("hidden");
    lockedEl?.classList.add("hidden");
    return;
  }

  const ws = getCourseGroupWriteState(chatObj, state.user?.uid, isSuperAdmin());
  statusWrap.innerHTML = `
    <div class="chat-lock-banner ${ws.isOpenForStudents ? "open" : ""}">${escapeHtml(ws.statusText)}</div>
    ${ws.canControl ? `
      <div class="chat-group-controls">
        <span class="muted-xs" style="font-weight:800;color:var(--navy)">تحكم المدرب في الجروب:</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="${ws.mode === "open" ? "btn-success" : "btn-outline"} btn-sm btn-grp-mode" data-mode="open">🔓 فتح الجروب للطلاب</button>
          <button type="button" class="${ws.mode === "locked" ? "btn-danger-outline" : "btn-outline"} btn-sm btn-grp-mode" data-mode="locked">🔒 قفل الجروب (للمدرب فقط)</button>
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
      lockedEl.textContent = "🔒 الكتابة في هذا الجروب مقفولة حالياً من المدرب — يمكنك قراءة تعليمات المدرب وإدارة آفاق فقط.";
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
    return `<div class="chat-bubble ${isMe ? "me" : "them"}"><div style="white-space:pre-line">${escapeHtml(m.text)}</div><span class="chat-bubble-time">${escapeHtml(m.senderName || "")} ${timeStr ? `• ${timeStr}` : ""}</span></div>`;
  }).join("");
  area.scrollTop = area.scrollHeight;
}

export function renderChatTab(ctx) {
  const { core, s, isSuperAdmin, formatDateShort, getCourseGroupWriteState } = ctx;
  const tab = document.getElementById("tab-chat");
  if (!tab) return;
  const { state, t, escapeHtml, sendNotification } = core();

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
        if (!ws.canSend) { core().showToast("الكتابة مقفولة حالياً من المدرب في جروب الكورس."); return; }
      }
      const inp = document.getElementById("inpChatMsg");
      const text = inp.value.trim();
      if (!text || !s.activeChatId) return;
      inp.value = "";
      try {
        const isAdmSender = isManpowerAdminUser(isSuperAdmin) && (chatObj?.isManpowerChat || isSuperAdmin());
        const senderLabel = isAdmSender ? "إدارة منصة آفاق" : (state.userData?.name || state.user.email);
        const chatIdNow = s.activeChatId;

        await addDoc(collection(db, "chats", chatIdNow, "messages"), {
          senderId: state.user.uid, senderName: senderLabel, text,
          createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
        await updateDoc(doc(db, "chats", chatIdNow), {
          lastMessage: text.slice(0, 120), updatedAt: serverTimestamp(), updatedAtMs: Date.now()
        });

        // إرسال إشعار جرس فوري للطرف الآخر (مربوط بنفس المحادثة)
        if (chatObj?.isManpowerChat) {
          if (isAdmSender && chatObj.requesterUid && chatObj.requesterUid !== state.user.uid) {
            sendNotification({
              userId: chatObj.requesterUid,
              type: "new_chat_message",
              titleAr: `💬 رد من إدارة آفاق على طلب العمالة (${chatObj.neededSpec || ""})`,
              titleEn: `Reply from Afaq on Manpower Request`,
              bodyAr: text.slice(0, 120),
              bodyEn: text.slice(0, 120),
              route: { tab: "chat", chatId: chatIdNow, peerName: `🤝 إدارة آفاق — ${chatObj.neededSpec || "طلب عمالة"}` }
            });
          } else {
            sendNotification({
              userId: "ADMIN",
              type: "manpower_request",
              titleAr: `🤝 رسالة جديدة في طلب عمالة: ${chatObj.companyName || senderLabel}`,
              titleEn: `New Message on Manpower Request`,
              bodyAr: text.slice(0, 120),
              bodyEn: text.slice(0, 120),
              route: { tab: "chat", chatId: chatIdNow, peerName: `🤝 طلب عمالة: ${chatObj.companyName || senderLabel}` }
            });
          }
        } else if (chatObj?.isCourseGroup) {
          const isHostOrAdm = isSuperAdmin() || chatObj.hostUid === state.user.uid;
          if (!isHostOrAdm && chatObj.hostUid && chatObj.hostUid !== state.user.uid) {
            sendNotification({
              userId: chatObj.hostUid,
              type: "new_chat_message",
              titleAr: `🎓 رسالة في جروب كورس (${chatObj.courseTitle || ""})`,
              titleEn: `New message in course group`,
              bodyAr: `${senderLabel}: ${text.slice(0, 100)}`,
              bodyEn: `${senderLabel}: ${text.slice(0, 100)}`,
              route: { tab: "chat", chatId: chatIdNow, peerName: `🎓 جروب: ${chatObj.courseTitle || "كورس آفاق"}` }
            });
          } else if (isHostOrAdm) {
            const members = (chatObj.participants || []).filter((uid) => uid && uid !== state.user.uid && uid !== "ADMIN").slice(0, 40);
            members.forEach((uid) => {
              sendNotification({
                userId: uid,
                type: "new_chat_message",
                titleAr: `🎓 رسالة من المدرب في جروب (${chatObj.courseTitle || ""})`,
                titleEn: `Instructor message in ${chatObj.courseTitle || "course"}`,
                bodyAr: text.slice(0, 110),
                bodyEn: text.slice(0, 110),
                route: { tab: "chat", chatId: chatIdNow, peerName: `🎓 جروب: ${chatObj.courseTitle || "كورس آفاق"}` }
              });
            });
          }
        } else if (chatObj) {
          const otherId = (chatObj.participants || []).find((p) => p !== state.user.uid);
          if (otherId) {
            sendNotification({
              userId: otherId,
              type: "new_chat_message",
              titleAr: `💬 رسالة جديدة من ${senderLabel}`,
              titleEn: `New message from ${senderLabel}`,
              bodyAr: text.slice(0, 120),
              bodyEn: text.slice(0, 120),
              route: { tab: "chat", chatId: chatIdNow, peerName: senderLabel }
            });
          }
        }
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
                    <div class="chat-peer-name">${escapeHtml(title)} <span class="chat-group-badge">جروب كورس</span></div>
                    <div class="chat-last-msg">${escapeHtml(c.lastMessage || "...")}</div>
                  </div>
                  <span class="muted-xs">${formatDateShort(c.updatedAtMs)}</span>
                </div>
              `;
            }
            if (c.isManpowerChat) {
              const title = isManpowerAdminUser(isSuperAdmin)
                ? `🤝 طلب عمالة: ${c.companyName || "جهة"} (${c.neededSpec || ""})`
                : `🤝 إدارة آفاق — طلب عمالة (${c.neededSpec || ""})`;
              return `
                <div class="chat-list-item" data-cid="${c.id}" data-peer="${escapeHtml(title)}" style="border-inline-start:3px solid #D4AF37">
                  <div>
                    <div class="chat-peer-name">${escapeHtml(title)} <span class="chat-group-badge" style="background:#FEF3C7;color:#92400E">طلب عمالة</span></div>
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
          bodyEn: `${app.jobTitle?.en || ""} — Status: ${newStatus}${note ? ` (${note})` : ""}`,
          route: { tab: "requests" }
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
