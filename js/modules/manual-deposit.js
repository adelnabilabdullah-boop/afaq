/* ===== Afaq Manual Deposit System (v29: Auto-Hook + 10-Min Timer + 1 Business Day) ===== */
import { db, auth } from "../config/firebase.js?v=29";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const SETTINGS_REF = doc(db, "settings", "transfer_accounts");
const TIMER_DURATION_SEC = 10 * 60;

const DEFAULTS = {
  showOnlineGatewayToUsers: false,
  onlineGatewayName: "بوابة الدفع الإلكتروني (Paymob / Fawry / Kashier)",
  onlineGatewayUrl: "",
  enableWallet: true,
  walletNumber: "",
  walletOwnerName: "",
  enableInstapay: true,
  instapayBankName: "",
  instapayAccountNumber: "",
  instapayOwnerName: "",
  enableBankTransfer: true,
  bankName: "",
  bankAccountNumber: "",
  bankIban: "",
  bankOwnerName: "",
  depositTimeNotice: "يتم تأكيد الإيداع خلال يوم عمل."
};

let countdownTimer = null;
let secondsLeft = TIMER_DURATION_SEC;

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function notify(msg) {
  if (window.AfaqUX?.showToast) return window.AfaqUX.showToast(msg);
  if (window.AfaqCore?.showToast) return window.AfaqCore.showToast(msg);
  alert(msg);
}

async function getConfig() {
  try {
    const snap = await getDoc(SETTINGS_REF);
    if (snap.exists()) return { ...DEFAULTS, ...(snap.data() || {}) };
  } catch (_) {}
  return { ...DEFAULTS };
}

async function saveConfig(patch) {
  const prev = await getConfig();
  const next = { ...prev, ...patch, updatedAt: serverTimestamp(), updatedAtMs: Date.now() };
  await setDoc(SETTINGS_REF, next, { merge: true });
  return next;
}

function copyVal(text, label) {
  if (!text) return notify(`لا يوجد ${label} مسجل حالياً`);
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(String(text)).then(() => notify(`تم نسخ ${label} ✅`)).catch(() => notify(String(text)));
  } else {
    notify(String(text));
  }
}

function runCountdown(boxEl, onRefreshClick) {
  if (countdownTimer) clearInterval(countdownTimer);
  secondsLeft = TIMER_DURATION_SEC;

  const badge = boxEl.querySelector("#afaq10mBadge");
  const expiredPanel = boxEl.querySelector("#afaq10mExpired");
  const activePanel = boxEl.querySelector("#afaq10mActive");
  if (expiredPanel) expiredPanel.classList.add("hidden");
  if (activePanel) activePanel.classList.remove("hidden");

  const tick = () => {
    const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
    const s = String(secondsLeft % 60).padStart(2, "0");
    if (badge) {
      badge.textContent = `⏱️ ${m}:${s}`;
      badge.style.background = secondsLeft <= 60 ? "#FEF2F2" : "#EFF6FF";
      badge.style.color = secondsLeft <= 60 ? "#B91C1C" : "#1E3A8A";
    }
    if (secondsLeft <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      if (activePanel) activePanel.classList.add("hidden");
      if (expiredPanel) expiredPanel.classList.remove("hidden");
    }
    secondsLeft -= 1;
  };

  tick();
  countdownTimer = setInterval(tick, 1000);

  boxEl.querySelector("#afaq10mRefreshBtn")?.addEventListener("click", () => {
    if (typeof onRefreshClick === "function") onRefreshClick();
    renderUserDepositBox(boxEl);
  });
}

export async function renderUserDepositBox(hostEl) {
  if (!hostEl || hostEl.dataset.afaqRendering === "1") return;
  hostEl.dataset.afaqRendering = "1";
  try {
    const cfg = await getConfig();
    const cur = esc(window.AfaqStep3?.getCurrency?.() || window.AfaqCore?.getCurrency?.() || "ج.م");
    const prefillAmt = Number(window.AfaqStep3?.getTransferSettings?.()?.walletPrefillAmount || 0);

    hostEl.innerHTML = `
      <div id="afaqManualDepositCard" class="section-card" style="margin-top:10px;border:1.5px solid #0B1F3A">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <div class="section-title" style="margin:0">💳 طرق الإيداع وشحن المحفظة</div>
          <span id="afaq10mBadge" style="font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;border:1px solid #BFDBFE">⏱️ 10:00</span>
        </div>

        <div class="note-box" style="margin:0 0 10px;background:#FFFBEB;border-color:#F59E0B;color:#78350F;font-weight:700">
          ⏳ ${esc(cfg.depositTimeNotice || "يتم تأكيد الإيداع خلال يوم عمل.")}
        </div>

        ${cfg.showOnlineGatewayToUsers && cfg.onlineGatewayUrl ? `
          <div style="border:1px solid #CBD5E1;border-radius:10px;padding:9px;margin-bottom:9px;background:#F8FAFC">
            <div style="font-weight:800;font-size:12.5px;margin-bottom:5px">${esc(cfg.onlineGatewayName)}</div>
            <a href="${esc(cfg.onlineGatewayUrl)}" target="_blank" rel="noopener" class="btn-primary btn-sm" style="text-decoration:none;display:inline-block">الدفع عبر البوابة ←</a>
          </div>
        ` : ""}

        <div id="afaq10mExpired" class="hidden" style="text-align:center;padding:16px;background:#FEF2F2;border:1px solid #FCA5A5;border-radius:12px;margin-bottom:10px">
          <div style="font-weight:800;color:#B91C1C;margin-bottom:6px">⌛ انتهت مدة الـ 10 دقائق لتحديث بيانات التحويل</div>
          <p class="muted-xs" style="margin-bottom:10px">حدّث الصفحة/البيانات للحصول على أحدث بيانات الحسابات من الإدارة.</p>
          <button type="button" id="afaq10mRefreshBtn" class="btn-primary btn-sm">🔄 تحديث البيانات الآن (10 دقائق)</button>
        </div>

        <div id="afaq10mActive">
          ${cfg.enableWallet ? `
            <div style="border:1px solid #E2E8F0;border-radius:11px;padding:9px;margin-bottom:8px;background:#F8FAFC">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:12.5px;color:#0B1F3A">📱 محفظة إلكترونية</strong>
                <button type="button" class="btn-outline btn-sm" data-cp="${esc(cfg.walletNumber)}" data-cplbl="رقم المحفظة">نسخ</button>
              </div>
              <div class="muted-xs" style="margin-top:4px">رقم المحفظة: <b dir="ltr">${esc(cfg.walletNumber || "—")}</b></div>
              <div class="muted-xs">اسم صاحب المحفظة: <b>${esc(cfg.walletOwnerName || "—")}</b></div>
            </div>
          ` : ""}

          ${cfg.enableInstapay ? `
            <div style="border:1px solid #E2E8F0;border-radius:11px;padding:9px;margin-bottom:8px;background:#F8FAFC">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:12.5px;color:#0B1F3A">⚡ إنستا باي (InstaPay)</strong>
                <button type="button" class="btn-outline btn-sm" data-cp="${esc(cfg.instapayAccountNumber)}" data-cplbl="رقم الحساب">نسخ</button>
              </div>
              <div class="muted-xs" style="margin-top:4px">اسم البنك: <b>${esc(cfg.instapayBankName || "—")}</b></div>
              <div class="muted-xs">رقم الحساب: <b dir="ltr">${esc(cfg.instapayAccountNumber || "—")}</b></div>
              <div class="muted-xs">اسم صاحب الحساب: <b>${esc(cfg.instapayOwnerName || "—")}</b></div>
            </div>
          ` : ""}

          ${cfg.enableBankTransfer ? `
            <div style="border:1px solid #E2E8F0;border-radius:11px;padding:9px;margin-bottom:10px;background:#F8FAFC">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:12.5px;color:#0B1F3A">🏦 تحويل بنكي</strong>
                <button type="button" class="btn-outline btn-sm" data-cp="${esc(cfg.bankIban || cfg.bankAccountNumber)}" data-cplbl="الآيبان">نسخ</button>
              </div>
              <div class="muted-xs" style="margin-top:4px">اسم البنك: <b>${esc(cfg.bankName || "—")}</b></div>
              <div class="muted-xs">رقم الحساب: <b dir="ltr">${esc(cfg.bankAccountNumber || "—")}</b></div>
              <div class="muted-xs">الآيبان (IBAN): <b dir="ltr">${esc(cfg.bankIban || "—")}</b></div>
              <div class="muted-xs">اسم صاحب الحساب: <b>${esc(cfg.bankOwnerName || "—")}</b></div>
            </div>
          ` : ""}

          <div style="border-top:1px dashed #CBD5E1;padding-top:9px">
            <div class="form-row">
              <select id="mdMethod" class="select-input">
                ${cfg.enableWallet ? `<option value="wallet">محفظة إلكترونية</option>` : ""}
                ${cfg.enableInstapay ? `<option value="instapay">إنستا باي</option>` : ""}
                ${cfg.enableBankTransfer ? `<option value="bank">تحويل بنكي</option>` : ""}
              </select>
              <input type="number" id="mdAmount" class="input" min="1" placeholder="المبلغ (${cur})" value="${prefillAmt > 0 ? prefillAmt : ""}" />
            </div>
            <input type="text" id="mdSender" class="input" placeholder="الاسم أو الرقم الذي تم التحويل منه" />
            <input type="text" id="mdRef" class="input" placeholder="رقم العملية / ملاحظة (اختياري)" />
            <button type="button" id="mdSendBtn" class="btn-primary full-width">إرسال طلب الإيداع ✅</button>
          </div>
        </div>
      </div>
    `;

    hostEl.querySelectorAll("[data-cp]").forEach((b) => {
      b.addEventListener("click", () => copyVal(b.dataset.cp, b.dataset.cplbl));
    });

    hostEl.querySelector("#mdSendBtn")?.addEventListener("click", async () => {
      const u = auth.currentUser;
      if (!u) {
        notify("يرجى تسجيل الدخول أولاً");
        document.getElementById("btnAuthHeader")?.click();
        return;
      }
      const amountEGP = Number(hostEl.querySelector("#mdAmount")?.value || 0);
      const senderInfo = hostEl.querySelector("#mdSender")?.value.trim() || "";
      const refNote = hostEl.querySelector("#mdRef")?.value.trim() || "";
      const method = hostEl.querySelector("#mdMethod")?.value || "wallet";
      if (amountEGP <= 0) return notify("أدخل المبلغ بشكل صحيح");
      if (!senderInfo) return notify("اكتب الاسم أو الرقم الذي تم التحويل منه");

      const btn = hostEl.querySelector("#mdSendBtn");
      btn.disabled = true;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "topup",
          method,
          userId: u.uid,
          userEmail: u.email || "",
          userName: u.displayName || u.email?.split("@")[0] || "مستخدم",
          amountEGP,
          senderInfo,
          refNote,
          status: "pending",
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        });
        await addDoc(collection(db, "notifications"), {
          userId: "ADMIN",
          type: "wallet_topup",
          titleAr: `💳 طلب إيداع جديد (${amountEGP} ${cur})`,
          titleEn: `New Deposit Request (${amountEGP})`,
          bodyAr: `الوسيلة: ${method} — المرسل: ${senderInfo}`,
          bodyEn: `${method}: ${senderInfo}`,
          route: { tab: "account", subTab: "admin", adminTab: "wallet" },
          read: false,
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        }).catch(() => {});
        notify("تم إرسال طلب الإيداع — يتم تأكيد الإيداع خلال يوم عمل ✅");
        hostEl.querySelector("#mdAmount").value = "";
        hostEl.querySelector("#mdSender").value = "";
      } catch (e) {
        notify(e.message);
      } finally {
        btn.disabled = false;
      }
    });

    runCountdown(hostEl, () => window.AfaqStep3?.reload?.());
  } finally {
    delete hostEl.dataset.afaqRendering;
  }
}

export async function renderAdminDepositSettingsBox(hostEl) {
  if (!hostEl || hostEl.dataset.afaqRendering === "1") return;
  hostEl.dataset.afaqRendering = "1";
  try {
    const cfg = await getConfig();
    hostEl.innerHTML = `
      <div id="afaqAdminDepositCard" class="section-card" style="margin-top:10px;border:1.5px solid #0B1F3A">
        <div class="section-title">⚙️ إعدادات طرق الإيداع وبوابة الدفع</div>

        <label class="checkbox-row" style="margin-bottom:8px;font-weight:800;font-size:12px">
          <input type="checkbox" id="admShowGateway" ${cfg.showOnlineGatewayToUsers ? "checked" : ""} />
          <span>إظهار بوابة الدفع الأونلاين للمستخدمين (غير محدد = مخفية عن المستخدمين وموجودة في الإدارة)</span>
        </label>

        <div class="form-row">
          <input type="text" id="admGatewayName" class="input" placeholder="اسم بوابة الدفع" value="${esc(cfg.onlineGatewayName)}" />
          <input type="url" id="admGatewayUrl" class="input" dir="ltr" placeholder="رابط بوابة الدفع (اختياري)" value="${esc(cfg.onlineGatewayUrl)}" />
        </div>

        <div style="border-top:1px solid #E2E8F0;padding-top:8px;margin-top:6px">
          <label class="checkbox-row" style="font-weight:800;font-size:12px"><input type="checkbox" id="admEnW" ${cfg.enableWallet ? "checked" : ""} /><span>📱 تفعيل المحفظة الإلكترونية</span></label>
          <div class="form-row">
            <input type="text" id="admWNum" class="input" dir="ltr" placeholder="رقم المحفظة" value="${esc(cfg.walletNumber)}" />
            <input type="text" id="admWOwner" class="input" placeholder="اسم صاحب المحفظة" value="${esc(cfg.walletOwnerName)}" />
          </div>
        </div>

        <div style="border-top:1px solid #E2E8F0;padding-top:8px;margin-top:6px">
          <label class="checkbox-row" style="font-weight:800;font-size:12px"><input type="checkbox" id="admEnI" ${cfg.enableInstapay ? "checked" : ""} /><span>⚡ تفعيل إنستا باي</span></label>
          <div class="form-row">
            <input type="text" id="admIBank" class="input" placeholder="اسم البنك" value="${esc(cfg.instapayBankName)}" />
            <input type="text" id="admIAcc" class="input" dir="ltr" placeholder="رقم الحساب" value="${esc(cfg.instapayAccountNumber)}" />
          </div>
          <input type="text" id="admIOwner" class="input" placeholder="اسم صاحب الحساب" value="${esc(cfg.instapayOwnerName)}" />
        </div>

        <div style="border-top:1px solid #E2E8F0;padding-top:8px;margin-top:6px">
          <label class="checkbox-row" style="font-weight:800;font-size:12px"><input type="checkbox" id="admEnB" ${cfg.enableBankTransfer ? "checked" : ""} /><span>🏦 تفعيل التحويل البنكي</span></label>
          <div class="form-row">
            <input type="text" id="admBBank" class="input" placeholder="اسم البنك" value="${esc(cfg.bankName)}" />
            <input type="text" id="admBAcc" class="input" dir="ltr" placeholder="رقم الحساب" value="${esc(cfg.bankAccountNumber)}" />
          </div>
          <div class="form-row">
            <input type="text" id="admBIban" class="input" dir="ltr" placeholder="الآيبان (IBAN)" value="${esc(cfg.bankIban)}" />
            <input type="text" id="admBOwner" class="input" placeholder="اسم صاحب الحساب" value="${esc(cfg.bankOwnerName)}" />
          </div>
        </div>

        <input type="text" id="admNoticeTxt" class="input" placeholder="مدة الإيداع (مثال: يتم تأكيد الإيداع خلال يوم عمل.)" value="${esc(cfg.depositTimeNotice)}" />
        <button type="button" id="admSaveDepBtn" class="btn-primary full-width">حفظ إعدادات الإيداع ✅</button>
      </div>
    `;

    hostEl.querySelector("#admSaveDepBtn")?.addEventListener("click", async () => {
      const btn = hostEl.querySelector("#admSaveDepBtn");
      btn.disabled = true;
      try {
        await saveConfig({
          showOnlineGatewayToUsers: Boolean(hostEl.querySelector("#admShowGateway")?.checked),
          onlineGatewayName: hostEl.querySelector("#admGatewayName")?.value.trim() || DEFAULTS.onlineGatewayName,
          onlineGatewayUrl: hostEl.querySelector("#admGatewayUrl")?.value.trim() || "",
          enableWallet: Boolean(hostEl.querySelector("#admEnW")?.checked),
          walletNumber: hostEl.querySelector("#admWNum")?.value.trim() || "",
          walletOwnerName: hostEl.querySelector("#admWOwner")?.value.trim() || "",
          enableInstapay: Boolean(hostEl.querySelector("#admEnI")?.checked),
          instapayBankName: hostEl.querySelector("#admIBank")?.value.trim() || "",
          instapayAccountNumber: hostEl.querySelector("#admIAcc")?.value.trim() || "",
          instapayOwnerName: hostEl.querySelector("#admIOwner")?.value.trim() || "",
          enableBankTransfer: Boolean(hostEl.querySelector("#admEnB")?.checked),
          bankName: hostEl.querySelector("#admBBank")?.value.trim() || "",
          bankAccountNumber: hostEl.querySelector("#admBAcc")?.value.trim() || "",
          bankIban: hostEl.querySelector("#admBIban")?.value.trim() || "",
          bankOwnerName: hostEl.querySelector("#admBOwner")?.value.trim() || "",
          depositTimeNotice: hostEl.querySelector("#admNoticeTxt")?.value.trim() || DEFAULTS.depositTimeNotice
        });
        window.AfaqAdmin?.logAdminAction?.("تحديث إعدادات الإيداع والدفع");
        notify("تم حفظ إعدادات الإيداع بنجاح ✅");
      } catch (e) {
        notify(e.message);
      } finally {
        btn.disabled = false;
      }
    });
  } finally {
    delete hostEl.dataset.afaqRendering;
  }
}

function attachHooks() {
  const accExtra = document.getElementById("step3AccountExtra");
  if (!accExtra) return;

  const ensureSlots = () => {
    let userSlot = document.getElementById("afaqUserDepositSlot");
    if (!userSlot) {
      userSlot = document.createElement("div");
      userSlot.id = "afaqUserDepositSlot";
      accExtra.appendChild(userSlot);
    }
    let adminSlot = document.getElementById("afaqAdminDepositSlot");
    if (!adminSlot) {
      adminSlot = document.createElement("div");
      adminSlot.id = "afaqAdminDepositSlot";
      accExtra.appendChild(adminSlot);
    }

    const isWalletView = Boolean(accExtra.querySelector('[data-wtab], #btnWalletTopup, #inpWalletAmount, .wallet-topup-box'));
    const isAdminView = Boolean(window.AfaqRBAC?.isStaff?.() && accExtra.querySelector('[data-admtab], .admin-panel-wrap'));

    if (isWalletView && !document.getElementById("afaqManualDepositCard")) {
      renderUserDepositBox(userSlot);
    } else if (!isWalletView) {
      userSlot.innerHTML = "";
    }

    if (isAdminView && !document.getElementById("afaqAdminDepositCard")) {
      renderAdminDepositSettingsBox(adminSlot);
    } else if (!isAdminView) {
      adminSlot.innerHTML = "";
    }
  };

  new MutationObserver(ensureSlots).observe(accExtra, { childList: true, subtree: true });
  setTimeout(ensureSlots, 300);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", attachHooks);
} else {
  attachHooks();
}

window.AfaqManualDeposit = {
  getConfig,
  saveConfig,
  renderUserDepositBox,
  renderAdminDepositSettingsBox
};
