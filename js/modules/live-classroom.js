/* ===== Afaq Live Classroom (v31): Zoom-Grade Pro Room — Recording + Live Captions + Whiteboard + Reactions + Quiz + PiP + Focus + Lock + Watermark + Net Monitor + Attendance CSV ===== */
import { db, auth } from "../config/firebase.js?v=30";
import {
  doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  collection, query, where, orderBy, onSnapshot, serverTimestamp, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
    /* ⚠️ للإنتاج الثقيل أضف TURN server هنا لضمان الاتصال على 4G/CGNAT */
  ]
};

const room = {
  sessionId: null, sessionData: null, isHost: false, isAdmin: false,
  localStream: null, camMuted: false, micMuted: false, isScreenSharing: false,
  bookingId: "", attendedSec: 0, attendTimer: null, lateMonitorTimer: null,
  countdownTimer: null, elapsedTimer: null, unsubs: [],
  hostPeerConns: new Map(), viewerPc: null, remoteStream: null,
  sideTab: "chat", messages: [], hands: [], reactions: [],
  recorder: null, recChunks: [], isRecording: false,
  speechRec: null, isCaptioning: false, captionBuf: "",
  wbMode: false, wbDrawing: false, wbLastBroadcast: 0,
  focusMode: false, pollsSeen: 0, netTier: "ok"
};

function esc(v) {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function toast(msg) {
  if (window.AfaqCore?.showToast) return window.AfaqCore.showToast(msg);
  if (window.AfaqUX?.showToast) return window.AfaqUX.showToast(msg);
}
function getShellElement() {
  const modal = document.getElementById("liveClassroomModal");
  if (!modal) return null;
  let shell = document.getElementById("liveClassroomShell") || document.getElementById("liveClassroomBody");
  if (!shell) {
    shell = document.createElement("div");
    shell.id = "liveClassroomShell";
    modal.querySelector(".modal-box")?.appendChild(shell);
  }
  return shell;
}
function injectLiveRoomStyles() {
  if (document.getElementById("afaq-live-v31-styles")) return;
  const st = document.createElement("style");
  st.id = "afaq-live-v31-styles";
  st.textContent = `
  .live-v31-wrap{background:#0F172A;color:#F8FAFC;border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
  .live-v31-head{background:linear-gradient(135deg,#091A32,#163A6B);padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1.5px solid rgba(212,175,55,.45);flex-wrap:wrap}
  .live-v31-pill{font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px}
  .live-v31-pill.on{background:#DC2626;color:#fff;animation:liveBlink 1.5s infinite}
  .live-v31-pill.wait{background:#F59E0B;color:#0B1F3A}
  .live-v31-pill.test{background:#7C3AED;color:#fff}
  .live-v31-pill.end{background:#334155;color:#CBD5E1}
  .live-v31-pill.netbad{background:#B91C1C;color:#fff}
  @keyframes liveBlink{0%,100%{opacity:1}50%{opacity:.65}}
  .live-zoom-grid{display:flex;flex-direction:column;gap:10px;padding:10px}
  .live-zoom-grid.live-focus-mode .live-zoom-side-col{display:none!important}
  .live-zoom-grid.live-focus-mode{grid-template-columns:1fr!important}
  .live-stage-box{position:relative;background:#020617;border:1px solid #1E293B;border-radius:14px;min-height:280px;flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden}
  .live-stage-video{width:100%;height:100%;max-height:62vh;object-fit:contain;background:#000;display:block}
  .live-afaq-watermark{position:absolute;top:10px;inset-inline-start:10px;z-index:20;display:flex;align-items:center;gap:6px;background:rgba(11,31,58,.86);border:1px solid rgba(212,175,55,.8);padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;color:#F8FAFC;pointer-events:none}
  .live-afaq-watermark img{width:20px;height:20px;border-radius:50%;object-fit:cover}
  .live-user-watermark{position:absolute;inset:0;z-index:15;pointer-events:none;display:flex;align-items:center;justify-content:center;opacity:.08;font-size:26px;font-weight:900;transform:rotate(-24deg);color:#fff;text-align:center;white-space:pre-line}
  .live-captions-sub{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);z-index:22;max-width:88%;background:rgba(0,0,0,.72);border:1px solid rgba(212,175,55,.5);color:#FDE68A;padding:6px 12px;border-radius:10px;font-size:13px;font-weight:700;line-height:1.5;text-align:center;pointer-events:none}
  .live-wb-canvas{position:absolute;inset:0;z-index:24;background:transparent;touch-action:none;cursor:crosshair}
  .live-wb-view{position:absolute;inset:0;z-index:23;width:100%;height:100%;object-fit:contain;pointer-events:none}
  .live-reactions-layer{position:absolute;inset:0;z-index:26;pointer-events:none;overflow:hidden}
  .live-react-float{position:absolute;bottom:8%;font-size:30px;animation:reactUp 2.6s ease-out forwards}
  @keyframes reactUp{0%{transform:translateY(0) scale(.6);opacity:0}15%{opacity:1}100%{transform:translateY(-320px) scale(1.25);opacity:0}}
  .live-deck-overlay{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0B1120}
  .live-deck-img{max-width:100%;max-height:58vh;object-fit:contain;display:block}
  .live-deck-iframe{width:100%;height:54vh;border:0;background:#fff}
  .live-pip-video{position:absolute;bottom:10px;inset-inline-end:10px;width:132px;height:92px;border-radius:10px;border:2px solid #D4AF37;object-fit:cover;background:#000;z-index:25;box-shadow:0 6px 18px rgba(0,0,0,.45)}
  .live-ctrls-bar{display:flex;flex-wrap:wrap;gap:6px;padding:8px 0 2px;align-items:center}
  .live-btn{border:1px solid #334155;background:#1E293B;color:#F8FAFC;border-radius:10px;padding:7px 11px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer}
  .live-btn:hover{background:#334155}
  .live-btn.ok{background:#15803D;border-color:#22C55E}
  .live-btn.danger{background:#B91C1C;border-color:#EF4444}
  .live-btn.gold{background:#D4AF37;color:#0B1F3A;border-color:#F5D76E;font-weight:800}
  .live-btn.active{background:#2563EB;border-color:#60A5FA}
  .live-btn.rec{background:#DC2626;border-color:#FCA5A5;animation:liveBlink 1.2s infinite}
  .live-react-bar{display:flex;gap:4px;align-items:center}
  .live-react-btn{border:1px solid #334155;background:#0F172A;border-radius:999px;padding:4px 9px;font-size:16px;cursor:pointer;transition:transform .12s}
  .live-react-btn:active{transform:scale(1.35)}
  .live-side-tabs{display:flex;gap:5px;margin-bottom:8px}
  .live-side-tab{flex:1;border:1px solid #334155;background:#1E293B;color:#CBD5E1;border-radius:9px;padding:6px;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer}
  .live-side-tab.active{background:#D4AF37;color:#0B1F3A;border-color:#D4AF37}
  .live-chat-scroll{max-height:240px;min-height:170px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:8px;background:#0B1220;border:1px solid #1E293B;border-radius:10px;margin-bottom:8px}
  .live-chat-msg{background:#1E293B;padding:6px 9px;border-radius:9px;font-size:12px;line-height:1.5}
  .live-chat-msg.host{border-inline-start:3px solid #D4AF37;background:#172554}
  .live-poll-card{background:#1E293B;border:1px solid #3B82F6;border-radius:10px;padding:9px;margin-bottom:8px;font-size:12px}
  .live-poll-opt{width:100%;text-align:start;margin-top:5px;padding:6px 9px;border-radius:8px;border:1px solid #475569;background:#0F172A;color:#F8FAFC;font-family:inherit;font-size:12px;cursor:pointer;display:flex;justify-content:space-between}
  .live-wait-box{text-align:center;padding:26px 14px;max-width:440px}
  .live-recap-box{background:#0B1220;border:1px solid #D4AF37;border-radius:12px;padding:12px;margin:10px;font-size:13px;line-height:1.8}
  `;
  document.head.appendChild(st);
}

/* ===== PDF → شرائح ===== */
async function ensurePdfJs() {
  if (window.pdfjsLib) return window.pdfjsLib;
  await new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return window.pdfjsLib;
}
async function convertPdfToSlideImages(file, maxPages = 14) {
  const pdfjs = await ensurePdfJs();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const total = Math.min(pdf.numPages, maxPages);
  const slides = [];
  for (let p = 1; p <= total; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1.25 });
    const canvas = document.createElement("canvas");
    const maxW = 960;
    const ratio = vp.width > maxW ? maxW / vp.width : 1;
    canvas.width = Math.round(vp.width * ratio);
    canvas.height = Math.round(vp.height * ratio);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: page.getViewport({ scale: 1.25 * ratio }) }).promise;
    slides.push(canvas.toDataURL("image/jpeg", 0.68));
  }
  return slides;
}
function compressSlideImage(file, maxW = 1000, q = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const ratio = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", q));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function normalizeEmbedLink(rawUrl) {
  const url = String(rawUrl || "").trim();
  if (!url) return "";
  if (url.includes("docs.google.com/presentation") && !url.includes("/embed")) return url.replace(/\/edit.*$/, "/embed?start=false&loop=false");
  if (url.includes("drive.google.com/file/d/")) { const m = url.match(/\/d\/([^/]+)/); if (m?.[1]) return `https://drive.google.com/file/d/${m[1]}/preview`; }
  if (url.includes("youtube.com/watch?v=")) { const id = new URL(url).searchParams.get("v"); if (id) return `https://www.youtube.com/embed/${id}`; }
  if (url.includes("youtu.be/")) { const id = url.split("youtu.be/")[1]?.split(/[?&]/)[0]; if (id) return `https://www.youtube.com/embed/${id}`; }
  return url;
}

/* ===== تنظيف ===== */
function cleanupRtcConnections() {
  room.hostPeerConns.forEach((pc) => { try { pc.close(); } catch (_) {} });
  room.hostPeerConns.clear();
  if (room.viewerPc) { try { room.viewerPc.close(); } catch (_) {} room.viewerPc = null; }
  room.remoteStream = null;
}
function stopLocalTracks() {
  if (room.localStream) { room.localStream.getTracks().forEach((tr) => tr.stop()); room.localStream = null; }
  room.isScreenSharing = false;
}
function stopRecordingSafe() {
  if (room.recorder && room.isRecording) { try { room.recorder.stop(); } catch (_) {} }
  room.isRecording = false;
}
function stopCaptionsSafe() {
  if (room.speechRec) { try { room.speechRec.stop(); } catch (_) {} room.speechRec = null; }
  room.isCaptioning = false;
}
async function saveAttendanceProgress() {
  if (!room.bookingId || room.isHost || room.attendedSec < 15) return;
  const mins = Math.max(1, Math.round(room.attendedSec / 60));
  try {
    await updateDoc(doc(db, "wallet_requests", room.bookingId), { onlineAttendanceMins: mins, lastAttendedAtMs: Date.now() });
  } catch (_) {}
}
export function closeLiveClassroom() {
  saveAttendanceProgress();
  [room.attendTimer, room.lateMonitorTimer, room.countdownTimer, room.elapsedTimer].forEach((t) => t && clearInterval(t));
  room.attendTimer = room.lateMonitorTimer = room.countdownTimer = room.elapsedTimer = null;
  room.unsubs.forEach((fn) => { try { fn(); } catch (_) {} });
  room.unsubs = [];
  stopRecordingSafe(); stopCaptionsSafe();
  cleanupRtcConnections(); stopLocalTracks();
  room.sessionId = null; room.sessionData = null; room.messages = []; room.hands = []; room.reactions = [];
  room.wbMode = false; room.focusMode = false; room.pollsSeen = 0;
  document.body.classList.remove("afaq-live-open");
  const shell = getShellElement();
  if (shell) shell.innerHTML = "";
  document.getElementById("liveClassroomModal")?.classList.add("hidden");
}

/* ===== WebRTC ===== */
function startHostRtcSignaling(sessionId) {
  const peersCol = collection(db, "live_sessions", sessionId, "rtc_peers");
  const unsub = onSnapshot(peersCol, async (snap) => {
    if (!room.isHost || !room.localStream) return;
    for (const ch of snap.docChanges()) {
      const peerId = ch.doc.id;
      const data = ch.doc.data() || {};
      if (ch.type === "removed") {
        const oldPc = room.hostPeerConns.get(peerId);
        if (oldPc) { try { oldPc.close(); } catch (_) {} room.hostPeerConns.delete(peerId); }
        continue;
      }
      if (data.offer && !data.answer && !room.hostPeerConns.has(peerId)) {
        try {
          const pc = new RTCPeerConnection(RTC_CONFIG);
          room.hostPeerConns.set(peerId, pc);
          room.localStream.getTracks().forEach((tr) => pc.addTrack(tr, room.localStream));
          const hostCands = [];
          pc.onicecandidate = (e) => {
            if (e.candidate) { hostCands.push(e.candidate.toJSON()); updateDoc(doc(db, "live_sessions", sessionId, "rtc_peers", peerId), { hostCandidates: hostCands }).catch(() => {}); }
          };
          await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await updateDoc(doc(db, "live_sessions", sessionId, "rtc_peers", peerId), { answer: { type: answer.type, sdp: answer.sdp }, answeredAtMs: Date.now() });
          if (Array.isArray(data.viewerCandidates)) for (const c of data.viewerCandidates) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {} }
        } catch (_) {}
      } else if (data.viewerCandidates && room.hostPeerConns.has(peerId)) {
        const pc = room.hostPeerConns.get(peerId);
        if (pc.remoteDescription) for (const c of data.viewerCandidates) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {} }
      }
    }
  }, () => {});
  room.unsubs.push(unsub);
}
async function connectViewerRtc(sessionId, viewerUid) {
  if (room.isHost || !sessionId || !viewerUid) return;
  if (room.viewerPc) { try { room.viewerPc.close(); } catch (_) {} room.viewerPc = null; }
  const peerRef = doc(db, "live_sessions", sessionId, "rtc_peers", viewerUid);
  const pc = new RTCPeerConnection(RTC_CONFIG);
  room.viewerPc = pc;
  const viewerCands = [];
  pc.addTransceiver("video", { direction: "recvonly" });
  pc.addTransceiver("audio", { direction: "recvonly" });
  pc.ontrack = (e) => { room.remoteStream = e.streams?.[0] || new MediaStream([e.track]); attachVideoStreamToDom(); };
  pc.onicecandidate = (e) => { if (e.candidate) { viewerCands.push(e.candidate.toJSON()); updateDoc(peerRef, { viewerCandidates: viewerCands }).catch(() => {}); } };
  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await setDoc(peerRef, { viewerUid, offer: { type: offer.type, sdp: offer.sdp }, answer: null, viewerCandidates: [], hostCandidates: [], updatedAtMs: Date.now() });
    const unsub = onSnapshot(peerRef, async (s) => {
      if (!s.exists() || !room.viewerPc) return;
      const d = s.data() || {};
      if (d.answer && !room.viewerPc.currentRemoteDescription) { try { await room.viewerPc.setRemoteDescription(new RTCSessionDescription(d.answer)); } catch (_) {} }
      if (Array.isArray(d.hostCandidates) && room.viewerPc.remoteDescription) for (const c of d.hostCandidates) { try { await room.viewerPc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {} }
    }, () => {});
    room.unsubs.push(unsub);
  } catch (_) {}
}
function attachVideoStreamToDom() {
  const mainVid = document.getElementById("liveMainVideo");
  const pipVid = document.getElementById("livePipVideo");
  const activeStream = room.isHost ? room.localStream : room.remoteStream;
  if (mainVid && activeStream) { if (mainVid.srcObject !== activeStream) mainVid.srcObject = activeStream; mainVid.muted = room.isHost; mainVid.play().catch(() => {}); }
  if (pipVid && activeStream) { if (pipVid.srcObject !== activeStream) pipVid.srcObject = activeStream; pipVid.muted = room.isHost; pipVid.play().catch(() => {}); }
}
async function activateHostCameraAndMic(forceRestart = false) {
  if (!navigator.mediaDevices?.getUserMedia) { toast("المتصفح لا يدعم فتح الكاميرا — تأكد من HTTPS (Chrome / Safari)."); return false; }
  if (forceRestart || room.localStream) { stopLocalTracks(); cleanupRtcConnections(); }
  try {
    room.localStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: { echoCancellation: true, noiseSuppression: true } });
    room.camMuted = false; room.micMuted = false; room.isScreenSharing = false;
    await updateDoc(doc(db, "live_sessions", room.sessionId), { hostStreamEpoch: Date.now(), trainerJoined: true, hostMediaActive: true }).catch(() => {});
    renderLiveShell(); attachVideoStreamToDom();
    toast(forceRestart ? "تم إعادة تنشيط الكاميرا والمايك 🔄✓" : "تم تشغيل الكاميرا والمايك 📷✓");
    return true;
  } catch (_) {
    try {
      room.localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
      room.camMuted = true; room.micMuted = false;
      await updateDoc(doc(db, "live_sessions", room.sessionId), { hostStreamEpoch: Date.now(), trainerJoined: true, hostMediaActive: true }).catch(() => {});
      renderLiveShell();
      toast("تم تشغيل الميكروفون فقط — اسمح بالكاميرا من إعدادات المتصفح.");
      return true;
    } catch (err) {
      toast("تعذّر تشغيل الكاميرا والمايك — اضغط أيقونة القفل في شريط العنوان واسمح ثم «إعادة تنشيط».");
      return false;
    }
  }
}
async function startHostScreenShare() {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (!navigator.mediaDevices?.getDisplayMedia) {
    toast(isMobile ? "📱 مشاركة الشاشة من اللابتوب فقط — على الموبايل ارفع PDF أو صور داخل القاعة." : "المتصفح لا يدعم مشاركة الشاشة — استخدم PDF أو الصور.");
    return;
  }
  try {
    const scr = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const audioTrack = room.localStream?.getAudioTracks?.()[0];
    stopLocalTracks(); cleanupRtcConnections();
    if (audioTrack && audioTrack.readyState === "live") scr.addTrack(audioTrack);
    room.localStream = scr; room.isScreenSharing = true;
    scr.getVideoTracks()[0].onended = () => { room.isScreenSharing = false; activateHostCameraAndMic(true); };
    await updateDoc(doc(db, "live_sessions", room.sessionId), { hostStreamEpoch: Date.now(), hostMediaActive: true }).catch(() => {});
    renderLiveShell(); attachVideoStreamToDom();
    toast("تم تفعيل مشاركة الشاشة 🖥️✓");
  } catch (_) { toast("تم إلغاء مشاركة الشاشة."); }
}

/* ===== ميزات PRO جديدة ===== */
function startRecording() {
  const stream = room.localStream;
  if (!stream || !window.MediaRecorder) return toast("التسجيل غير مدعوم في هذا المتصفح.");
  stopRecordingSafe();
  room.recChunks = [];
  room.recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm" });
  room.recorder.ondataavailable = (e) => { if (e.data?.size) room.recChunks.push(e.data); };
  room.recorder.onstop = () => {
    const blob = new Blob(room.recChunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `afaq-live-${room.sessionId}-${Date.now()}.webm`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("تم حفظ تسجيل المحاضرة على جهازك ⏺✓");
  };
  room.recorder.start(2000);
  room.isRecording = true;
  renderLiveShell();
  toast("بدأ تسجيل المحاضرة محلياً ⏺");
}
function toggleCaptions() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast("الترجمة الفورية مدعومة في Chrome فقط حالياً.");
  if (room.isCaptioning) { stopCaptionsSafe(); updateDoc(doc(db, "live_sessions", room.sessionId), { liveCaptions: { text: "", atMs: Date.now() } }).catch(() => {}); renderLiveShell(); return; }
  const lang = (window.AfaqCore?.state?.lang || "ar") === "ar" ? "ar-EG" : "en-US";
  const rec = new SR();
  rec.lang = lang; rec.continuous = true; rec.interimResults = true;
  let lastPush = 0;
  rec.onresult = (ev) => {
    let txt = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
    room.captionBuf = txt.trim();
    const sub = document.getElementById("liveCaptionsSub");
    if (sub) sub.textContent = room.captionBuf;
    const now = Date.now();
    if (now - lastPush > 2500 && ev.results[ev.results.length - 1]?.isFinal) {
      lastPush = now;
      updateDoc(doc(db, "live_sessions", room.sessionId), { liveCaptions: { text: room.captionBuf.slice(0, 300), atMs: now } }).catch(() => {});
    }
  };
  rec.onerror = () => stopCaptionsSafe();
  rec.onend = () => { if (room.isCaptioning) { try { rec.start(); } catch (_) {} } };
  room.speechRec = rec; room.isCaptioning = true;
  rec.start();
  renderLiveShell();
  toast("بدأت الترجمة الفورية لكلامك 📝 (تظهر للطلاب مباشرة)");
}
function wbBroadcast(canvas) {
  const now = Date.now();
  if (now - room.wbLastBroadcast < 1200) return;
  room.wbLastBroadcast = now;
  const snap = canvas.toDataURL("image/jpeg", 0.6);
  updateDoc(doc(db, "live_sessions", room.sessionId), { wbSnapshot: snap, wbUpdatedAtMs: now }).catch(() => {});
}
function initWhiteboardCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; ctx.strokeStyle = "#FDE68A"; ctx.lineWidth = 3; ctx.lineCap = "round"; };
  resize();
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) }; };
  canvas.addEventListener("pointerdown", (e) => { room.wbDrawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
  canvas.addEventListener("pointermove", (e) => { if (!room.wbDrawing) return; const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
  const up = () => { if (room.wbDrawing) { room.wbDrawing = false; wbBroadcast(canvas); } };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointerleave", up);
}
async function sendReaction(emoji) {
  const uid = auth.currentUser?.uid;
  if (!uid || !room.sessionId) return;
  spawnFloatingReaction(emoji);
  await addDoc(collection(db, "live_sessions", room.sessionId, "reactions"), { uid, emoji, createdAtMs: Date.now() }).catch(() => {});
}
function spawnFloatingReaction(emoji) {
  const layer = document.getElementById("liveReactionsLayer");
  if (!layer) return;
  const el = document.createElement("span");
  el.className = "live-react-float";
  el.textContent = emoji;
  el.style.insetInlineStart = `${8 + Math.random() * 80}%`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2700);
}
async function exportAttendanceCsv() {
  const courseId = room.sessionData?.courseId;
  if (!courseId || courseId === "test_mode") return toast("لا يوجد كورس مرتبط لهذه القاعة.");
  try {
    const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", courseId)));
    const rows = snap.docs.map((d) => d.data()).filter((b) => b.requestType === "course_booking");
    if (!rows.length) return toast("لا توجد حجوزات لهذا الكورس.");
    const csv = ["الاسم,الإيميل,الدقائق أونلاين,حالة الحضور,كود الشهادة"].concat(
      rows.map((b) => `"${(b.studentNameAr || b.userName || "").replace(/"/g, '""')}","${b.userEmail || ""}","${b.onlineAttendanceMins || 0}","${b.attendanceStatus || "pending"}","${b.certificateCode || ""}"`)
    ).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `afaq-attendance-${courseId}.csv`; a.click();
    toast("تم تحميل كشف الحضور CSV 📥✓");
  } catch (err) { toast(err.message); }
}
function togglePiP() {
  const v = document.getElementById("liveMainVideo") || document.getElementById("livePipVideo");
  if (!v) return toast("لا يوجد فيديو نشط حالياً.");
  if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
  else v.requestPictureInPicture?.().catch(() => toast("PiP غير مدعوم هنا."));
}
function updateNetPill() {
  const pill = document.getElementById("liveNetPill");
  if (!pill) return;
  const down = navigator.connection?.downlinkMbps || navigator.connection?.downlink || null;
  const bad = !navigator.onLine || (down !== null && down < 1.2);
  room.netTier = bad ? "bad" : "ok";
  pill.className = `live-v31-pill ${bad ? "netbad" : "wait"}`;
  pill.textContent = !navigator.onLine ? "📡 لا يوجد إنترنت" : bad ? "⚠️ شبكة ضعيفة" : "📶 الاتصال جيد";
}

/* ===== مراقب تأخر المدرب ===== */
async function checkAndAlertLateTrainer() {
  const s = room.sessionData;
  if (!s || room.isHost || s.status === "test" || s.status === "ended") return;
  if (s.trainerJoined || s.lateAlertSent) return;
  const startAtMs = Number(s.startAtMs || 0);
  if (!startAtMs) return;
  if (Date.now() >= startAtMs - 10 * 60 * 1000) {
    try {
      await updateDoc(doc(db, "live_sessions", room.sessionId), { lateAlertSent: true, lateAlertAtMs: Date.now() });
      await addDoc(collection(db, "notifications"), {
        userId: "ADMIN", type: "trainer_late_alert",
        titleAr: `🚨 تنبيه عاجل: المدرب لم يدخل المحاضرة (${s.courseTitle || "كورس آفاق"})`,
        titleEn: "🚨 Urgent: Trainer Absent for Live Class",
        bodyAr: `الطلاب منتظرون داخل قاعة «${s.courseTitle || ""} — ${s.lectureTitle || ""}» والمدرب (${s.trainerName || "المحاضر"}) لم يدخل بعد!`,
        bodyEn: `Students waiting in ${s.courseTitle} and trainer has not joined.`,
        route: { tab: "account", subTab: "admin", adminTab: "courses", liveSessionId: room.sessionId },
        read: false, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } catch (_) {}
  }
}
export async function checkLateTrainersForAdmin(courses = []) {
  const alerts = [];
  const now = Date.now();
  for (const c of courses) {
    if (!c || c.cancelled || c.completedDemo || c.isDemo || c.deliveryMode === "offline" || c.approvalStatus !== "approved") continue;
    const sched = Array.isArray(c.schedule) && c.schedule.length ? c.schedule : [{ number: 1, title: "المحاضرة 1", date: c.startDate, timeFrom: c.timeFrom || "20:00", startAtMs: c.startAtMs || 0, sessionId: `course_${c.id}_lec_1` }];
    for (const lec of sched) {
      const sMs = Number(lec.startAtMs || (lec.date ? Date.parse(`${lec.date}T${lec.timeFrom || "20:00"}:00+02:00`) : 0));
      if (!sMs) continue;
      if (now >= sMs - 10 * 60000 && now <= sMs + 90 * 60000) {
        const sid = lec.sessionId || `course_${c.id}_lec_${lec.number || 1}`;
        try {
          const snap = await getDoc(doc(db, "live_sessions", sid));
          const sd = snap.exists() ? snap.data() : null;
          if (!sd || (!sd.trainerJoined && sd.status !== "ended")) {
            alerts.push({ sessionId: sid, courseId: c.id, courseTitle: typeof c.title === "string" ? c.title : (c.title?.ar || c.title?.en || "كورس"), lectureTitle: lec.title || `المحاضرة ${lec.number || 1}`, trainerName: c.providerName || "المدرب", trainerPhone: c.trainerPhone || "", startTime: lec.timeFrom || c.timeFrom || "", minutesDiff: Math.round((now - sMs) / 60000) });
          }
        } catch (_) {}
      }
    }
  }
  return alerts;
}

/* ===== الرسم ===== */
function formatCountdown(msLeft) {
  if (msLeft <= 0) return "حان موعد المحاضرة — بانتظار دخول المحاضر";
  const hrs = Math.floor(msLeft / 3600000), mins = Math.floor((msLeft % 3600000) / 60000), secs = Math.floor((msLeft % 60000) / 1000);
  return `⏳ يبدأ خلال ${hrs > 0 ? `${hrs} ساعة و` : ""}${mins} دقيقة و${secs} ثانية`;
}
function renderLiveShell() {
  const shell = getShellElement();
  const s = room.sessionData;
  if (!shell || !s) return;
  const isTest = s.status === "test";
  const isEnded = s.status === "ended";
  const isTrainerIn = Boolean(s.trainerJoined);
  const deckType = s.deckType || "none";
  const slides = Array.isArray(s.deckSlides) ? s.deckSlides : [];
  const slideIdx = Math.min(Math.max(0, Number(s.deckIndex || 0)), Math.max(0, slides.length - 1));
  const hasStream = Boolean(room.isHost ? room.localStream : room.remoteStream);
  const hasDeck = (deckType === "slides" && slides.length > 0) || (deckType === "link" && Boolean(s.deckUrl));
  const hardMute = Boolean(s.hardMuteLocked);
  const poll = s.activePoll || null;
  if (poll && room.pollsSeen === 0) room.pollsSeen = 1;
  const pillClass = isTest ? "test" : isEnded ? "end" : isTrainerIn ? "on" : "wait";
  const pillText = isTest ? "🧪 وضع تجريبي خاص" : isEnded ? "✓ انتهت المحاضرة" : isTrainerIn ? "● بث مباشر الآن (LIVE)" : "⏳ القاعة مفتوحة (بانتظار المحاضر)";
  const titleEl = document.getElementById("liveClassroomTitle");
  if (titleEl) titleEl.textContent = `🎥 ${s.courseTitle || "قاعة آفاق اللايف"}`;
  const captionsText = (!room.isHost && s.liveCaptions?.text) ? s.liveCaptions.text : (room.isHost && room.isCaptioning ? room.captionBuf : "");
  const wbSnap = !room.isHost && !room.wbMode ? (s.wbSnapshot || "") : "";
  const userUid = auth.currentUser?.uid || "";
  const myName = window.AfaqCore?.state?.userData?.name || auth.currentUser?.displayName || "متدرب";

  let stageHtml = "";
  if (hasDeck) {
    stageHtml = `<div class="live-deck-overlay">
      ${deckType === "slides" ? `
        <img src="${esc(slides[slideIdx])}" class="live-deck-img" alt="Slide ${slideIdx + 1}" />
        <div style="margin-top:6px;display:flex;align-items:center;gap:8px;font-size:12px">
          ${room.isHost ? `<button type="button" id="btnPrevSlide" class="live-btn">◀ السابق</button>` : ""}
          <span>شريحة <b>${slideIdx + 1}</b> / ${slides.length}</span>
          ${room.isHost ? `<button type="button" id="btnNextSlide" class="live-btn">التالي ▶</button>` : ""}
          ${room.isHost ? `<button type="button" id="btnClearDeck" class="live-btn danger">✕ إخفاء العرض</button>` : ""}
        </div>` : `
        <iframe src="${esc(normalizeEmbedLink(s.deckUrl))}" class="live-deck-iframe" allowfullscreen></iframe>
        ${room.isHost ? `<div style="margin-top:6px"><button type="button" id="btnClearDeck" class="live-btn danger">✕ إغلاق الرابط</button></div>` : ""}`}
      ${hasStream ? `<video id="livePipVideo" class="live-pip-video" autoplay playsinline ${room.isHost ? "muted" : ""}></video>` : ""}
    </div>`;
  } else if (hasStream) {
    stageHtml = `<video id="liveMainVideo" class="live-stage-video" autoplay playsinline ${room.isHost ? "muted" : ""}></video>`;
  } else {
    const msLeft = Number(s.startAtMs || 0) - Date.now();
    stageHtml = `<div class="live-wait-box">
      <div style="font-size:38px;margin-bottom:8px">${isEnded ? "✅" : isTrainerIn ? "🎙️" : "⏳"}</div>
      <div style="font-weight:800;font-size:15.5px;margin-bottom:6px">${isEnded ? "انتهت المحاضرة المباشرة — تم حفظ سجل حضورك بنجاح" : room.isHost ? "اضغط «📷 تشغيل الكاميرا والمايك» أو «📑 رفع PDF / صور» لبدء الشرح فوراً" : isTrainerIn ? "المحاضر موجود داخل القاعة — جاري استقبال الصوت والصورة..." : "أهلاً بك! القاعة مفتوحة قبل المحاضرة بـ 3 ساعات لحين دخول المحاضر"}</div>
      ${!isEnded && !isTrainerIn && s.startAtMs ? `<div id="liveCountdownLabel" style="color:#F5D76E;font-weight:800;font-size:13px;margin-bottom:8px">${formatCountdown(msLeft)}</div>` : ""}
      ${!room.isHost && isTrainerIn && !hasStream ? `<button type="button" id="btnViewerReconnectRtc" class="live-btn gold" style="margin-top:6px">🔄 تنشيط استقبال البث والصوت</button>` : ""}
    </div>`;
  }

  const pollHtml = poll ? (() => {
    const opts = Array.isArray(poll.options) ? poll.options : [];
    const votes = poll.votes || {};
    const totalVotes = Object.keys(votes).length;
    const correct = poll.correctIndex !== undefined ? Number(poll.correctIndex) : null;
    const correctCount = correct === null ? 0 : Object.values(votes).filter((v) => v === correct).length;
    return `<div class="live-poll-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <strong>${correct !== null ? "📝 كويز" : "📊 تصويت"}: ${esc(poll.question)}</strong>
        ${room.isHost ? `<button type="button" id="btnClosePoll" style="background:none;border:none;color:#FCA5A5;cursor:pointer;font-size:11px">إنهاء</button>` : ""}
      </div>
      ${opts.map((op, i) => {
        const cnt = Object.values(votes).filter((v) => v === i).length;
        const pct = totalVotes ? Math.round((cnt / totalVotes) * 100) : 0;
        const picked = votes[userUid] === i;
        return `<button type="button" class="live-poll-opt" data-vote-idx="${i}" style="${picked ? "border-color:#22C55E;background:#064E3B" : ""}">
          <span>${picked ? "✓ " : ""}${esc(op)}${room.isHost && correct === i ? " ✅" : ""}</span><b>${cnt} (${pct}%)</b>
        </button>`;
      }).join("")}
      ${room.isHost && correct !== null && totalVotes ? `<div style="margin-top:6px;color:#86EFAC;font-weight:800;font-size:11.5px">النتيجة: ${correctCount}/${totalVotes} إجابة صحيحة</div>` : ""}
    </div>`;
  })() : "";

  shell.innerHTML = `<div class="live-v31-wrap">
    <div class="live-v31-head">
      <div>
        <strong style="font-size:14px">${esc(s.courseTitle || "قاعة آفاق اللايف")}</strong>
        <div style="font-size:11px;color:#CBD5E1">${esc(s.lectureTitle || "المحاضرة المباشرة")} ${s.startTime ? `• ⏰ ${esc(s.startTime)} القاهرة` : ""} ${s.isPublicWebinar ? "• 🌐 ندوة عامة" : "• 🔒 بث خاص"} ${s.roomLocked ? "• 🔒 مقفولة" : ""}</div>
      </div>
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        <span id="liveNetPill" class="live-v31-pill wait">📶</span>
        <span class="live-v31-pill ${pillClass}">${pillText}</span>
        <span id="liveElapsedLbl" style="font-size:11px;color:#FDE68A;font-weight:800"></span>
        <button type="button" id="btnExitLiveRoomV31" class="live-btn danger" style="padding:4px 10px">خروج ✕</button>
      </div>
    </div>
    <div class="live-zoom-grid ${room.focusMode ? "live-focus-mode" : ""}">
      <div class="live-zoom-stage-col">
        <div class="live-stage-box">
          <div class="live-afaq-watermark"><img src="./logo.jpg" alt="Afaq" /><span>Afaq Live • منصة آفاق</span></div>
          ${stageHtml}
          ${wbSnap ? `<img src="${esc(wbSnap)}" class="live-wb-view" alt="Whiteboard" />` : ""}
          ${room.isHost && room.wbMode ? `<canvas id="liveWbCanvas" class="live-wb-canvas"></canvas>` : ""}
          ${captionsText ? `<div id="liveCaptionsSub" class="live-captions-sub">${esc(captionsText)}</div>` : `<div id="liveCaptionsSub" class="live-captions-sub" style="display:none"></div>`}
          ${(!room.isHost && s.watermarkOn) ? `<div class="live-user-watermark">${esc(myName)}\n${esc(auth.currentUser?.email || "")}</div>` : ""}
          <div id="liveReactionsLayer" class="live-reactions-layer"></div>
        </div>
        <div class="live-ctrls-bar">
          ${room.isHost ? `
            <button type="button" id="btnToggleHostCam" class="live-btn ${room.localStream && !room.camMuted ? "ok" : ""}">${room.localStream ? (room.camMuted ? "📷 فتح الكاميرا" : "📷 إغلاق الكاميرا") : "📷 تشغيل الكاميرا والمايك"}</button>
            ${room.localStream ? `<button type="button" id="btnToggleHostMic" class="live-btn ${room.micMuted ? "danger" : "ok"}">${room.micMuted ? "🔇 فتح المايك" : "🎙️ كتم المايك"}</button>` : ""}
            <button type="button" id="btnReactivateCamMic" class="live-btn gold">🔄 إعادة تنشيط</button>
            <button type="button" id="btnHostShareScreen" class="live-btn ${room.isScreenSharing ? "active" : ""}">🖥️ مشاركة الشاشة</button>
            <button type="button" id="btnHostRecord" class="live-btn ${room.isRecording ? "rec" : ""}">${room.isRecording ? "⏹ إيقاف التسجيل" : "⏺ تسجيل"}</button>
            <button type="button" id="btnHostCaptions" class="live-btn ${room.isCaptioning ? "active" : ""}">📝 ترجمة فورية</button>
            <button type="button" id="btnHostWb" class="live-btn ${room.wbMode ? "active" : ""}">🗒 سبورة</button>
            ${room.wbMode ? `<button type="button" id="btnHostWbClear" class="live-btn danger">🧹 مسح السبورة</button>` : ""}
            <button type="button" id="btnHostHardMute" class="live-btn ${hardMute ? "active" : ""}">${hardMute ? "🔒 الطلاب مكتومون" : "🔇 كتم الطلاب"}</button>
            <button type="button" id="btnHostLockRoom" class="live-btn ${s.roomLocked ? "active" : ""}">${s.roomLocked ? "🔓 فتح القاعة" : "🔒 قفل القاعة"}</button>
            <button type="button" id="btnHostWatermark" class="live-btn ${s.watermarkOn ? "active" : ""}">💧 علامة مائية</button>
            <button type="button" id="btnHostExportAtt" class="live-btn">📥 كشف الحضور</button>
            ${!isEnded ? `<button type="button" id="btnEndLiveSession" class="live-btn danger">⏹ إنهاء المحاضرة</button>` : ""}
            ${room.isAdmin && !isEnded ? `<button type="button" id="btnAdminForceStop" class="live-btn danger">⛔ إيقاف إداري</button>` : ""}
          ` : `
            <button type="button" id="btnStudentRaiseHand" class="live-btn gold">✋ رفع اليد</button>
            <button type="button" id="btnViewerUnmuteAudio" class="live-btn">🔊 تفعيل الصوت</button>
            <button type="button" id="btnViewerPip" class="live-btn">🖼 نافذة عائمة</button>
            <div class="live-react-bar">
              ${["❤️", "👏", "👍", "😂", "🎉"].map((e) => `<button type="button" class="live-react-btn" data-react="${e}">${e}</button>`).join("")}
            </div>
            <span style="font-size:11.5px;color:#94A3B8;margin-inline-start:auto">⏱ حضورك: <b id="liveAttendMinLbl" style="color:#F5D76E">${Math.floor(room.attendedSec / 60)} دقيقة</b></span>
          `}
          <button type="button" id="btnToggleFocus" class="live-btn ${room.focusMode ? "active" : ""}">🎭 فوكس</button>
        </div>
      </div>
      <div class="live-zoom-side-col">
        <div class="live-side-tabs">
          <button type="button" class="live-side-tab ${room.sideTab === "chat" ? "active" : ""}" data-stab="chat">💬 الشات (${room.messages.length})</button>
          <button type="button" class="live-side-tab ${room.sideTab === "hands" ? "active" : ""}" data-stab="hands">✋ اليد (${room.hands.length})</button>
          ${room.isHost ? `<button type="button" class="live-side-tab ${room.sideTab === "tools" ? "active" : ""}" data-stab="tools">📑 ملفات وكويز</button>` : ""}
        </div>
        ${pollHtml}
        ${room.sideTab === "chat" ? `
          <div id="liveChatScrollBox" class="live-chat-scroll">
            ${!room.messages.length ? `<div style="text-align:center;color:#64748B;font-size:12px;margin:auto">لا توجد رسائل بعد — اكتب سؤالك هنا.</div>` : room.messages.map((m) => `
              <div class="live-chat-msg ${m.isHost ? "host" : ""}">
                <div style="font-size:10.5px;color:#94A3B8"><b>${esc(m.name)}</b> ${m.isHost ? "⭐ المحاضر" : ""}</div>
                <div>${esc(m.text)}</div>
              </div>`).join("")}
          </div>
          <form id="liveChatForm" style="display:flex;gap:6px">
            <input type="text" id="liveChatInp" class="input" style="margin:0;flex:1;background:#1E293B;color:#fff;border-color:#334155" placeholder="اكتب رسالة للمحاضرة..." autocomplete="off" ${hardMute && !room.isHost ? "disabled" : ""} />
            <button type="submit" class="live-btn gold" ${hardMute && !room.isHost ? "disabled" : ""}>إرسال</button>
          </form>
        ` : room.sideTab === "hands" ? `
          <div class="live-chat-scroll">
            ${!room.hands.length ? `<div style="text-align:center;color:#64748B;font-size:12px;margin:auto">لا توجد أيدٍ مرفوعة حالياً.</div>` : room.hands.map((h) => `
              <div class="live-chat-msg" style="display:flex;justify-content:space-between;align-items:center">
                <span>✋ <b>${esc(h.name)}</b></span>
                ${room.isHost ? `<button type="button" class="live-btn" style="padding:2px 8px;font-size:11px" data-clear-hand="${esc(h.id)}">تم ✓</button>` : ""}
              </div>`).join("")}
          </div>
        ` : `
          <div class="live-chat-scroll" style="gap:10px">
            <div style="font-weight:800;font-size:12.5px;color:#F5D76E">📑 عرض الشرح بلوجو آفاق الإجباري:</div>
            <label class="live-btn gold" style="text-align:center;display:block">📄 رفع PDF مباشر (تحويل لشرائح)<input type="file" id="inpLivePdfFile" accept="application/pdf" style="display:none" /></label>
            <label class="live-btn" style="text-align:center;display:block">🖼️ رفع صور الشرح<input type="file" id="inpLiveImgFiles" accept="image/*" multiple style="display:none" /></label>
            <div style="display:flex;gap:5px">
              <input type="url" id="inpLiveDeckUrl" class="input" dir="ltr" style="margin:0;flex:1;background:#1E293B;color:#fff;border-color:#334155;font-size:12px" placeholder="رابط Google Slides أو YouTube..." value="${esc(s.deckUrl || "")}" />
              <button type="button" id="btnLiveShowLink" class="live-btn ok">عرض</button>
            </div>
            <hr style="border-color:#334155;width:100%" />
            <div style="font-weight:800;font-size:12.5px;color:#93C5FD">📊 تصويت / كويز سريع:</div>
            <input type="text" id="inpPollQ" class="input" style="margin:0;background:#1E293B;color:#fff;border-color:#334155;font-size:12px" placeholder="السؤال..." />
            <input type="text" id="inpPollOpts" class="input" style="margin:0;background:#1E293B;color:#fff;border-color:#334155;font-size:12px" value="نعم, لا" placeholder="الخيارات بفاصلة" />
            <input type="number" id="inpPollCorrect" class="input" style="margin:0;background:#1E293B;color:#fff;border-color:#334155;font-size:12px" placeholder="رقم الإجابة الصحيحة (اختياري = كويز)" min="1" />
            <button type="button" id="btnLaunchPoll" class="live-btn active">إرسال الآن</button>
          </div>
        `}
      </div>
    </div>
    ${isEnded ? `
      <div class="live-recap-box">
        <strong style="color:#FDE68A">🧾 ملخص المحاضرة:</strong><br/>
        💬 رسائل الشات: <b>${room.messages.length}</b> • 😍 تفاعلات: <b>${room.reactions.length}</b> • 📊 تصويتات: <b>${room.pollsSeen}</b><br/>
        ⏱ مدة البث: <b id="liveRecapElapsed">—</b> ${!room.isHost ? `• حضورك: <b>${Math.floor(room.attendedSec / 60)} دقيقة</b>` : ""}
      </div>` : ""}
  </div>`;

  attachVideoStreamToDom();
  const chatScroll = document.getElementById("liveChatScrollBox");
  if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight;
  if (room.isHost && room.wbMode) { const cv = document.getElementById("liveWbCanvas"); if (cv) initWhiteboardCanvas(cv); }
  updateNetPill();

  /* ربط الأحداث */
  shell.querySelector("#btnExitLiveRoomV31")?.addEventListener("click", closeLiveClassroom);
  shell.querySelectorAll("[data-stab]").forEach((b) => b.addEventListener("click", () => { room.sideTab = b.dataset.stab; renderLiveShell(); }));
  shell.querySelector("#btnToggleHostCam")?.addEventListener("click", async () => {
    if (!room.localStream) { await activateHostCameraAndMic(false); return; }
    room.camMuted = !room.camMuted;
    room.localStream.getVideoTracks().forEach((tr) => { tr.enabled = !room.camMuted; });
    renderLiveShell();
  });
  shell.querySelector("#btnToggleHostMic")?.addEventListener("click", () => {
    if (!room.localStream) return;
    room.micMuted = !room.micMuted;
    room.localStream.getAudioTracks().forEach((tr) => { tr.enabled = !room.micMuted; });
    renderLiveShell();
  });
  shell.querySelector("#btnReactivateCamMic")?.addEventListener("click", () => activateHostCameraAndMic(true));
  shell.querySelector("#btnHostShareScreen")?.addEventListener("click", startHostScreenShare);
  shell.querySelector("#btnHostRecord")?.addEventListener("click", () => { room.isRecording ? stopRecordingSafe() : startRecording(); renderLiveShell(); });
  shell.querySelector("#btnHostCaptions")?.addEventListener("click", toggleCaptions);
  shell.querySelector("#btnHostWb")?.addEventListener("click", () => { room.wbMode = !room.wbMode; renderLiveShell(); });
  shell.querySelector("#btnHostWbClear")?.addEventListener("click", () => {
    const cv = document.getElementById("liveWbCanvas");
    if (cv) cv.getContext("2d").clearRect(0, 0, cv.width, cv.height);
    updateDoc(doc(db, "live_sessions", room.sessionId), { wbSnapshot: "", wbUpdatedAtMs: Date.now() }).catch(() => {});
  });
  shell.querySelector("#btnHostHardMute")?.addEventListener("click", async () => { await updateDoc(doc(db, "live_sessions", room.sessionId), { hardMuteLocked: !hardMute }).catch(() => {}); });
  shell.querySelector("#btnHostLockRoom")?.addEventListener("click", async () => { await updateDoc(doc(db, "live_sessions", room.sessionId), { roomLocked: !s.roomLocked }).catch(() => {}); toast(s.roomLocked ? "تم فتح القاعة للدخول 🔓" : "تم قفل القاعة — لا دخول جديد 🔒"); });
  shell.querySelector("#btnHostWatermark")?.addEventListener("click", async () => { await updateDoc(doc(db, "live_sessions", room.sessionId), { watermarkOn: !s.watermarkOn }).catch(() => {}); });
  shell.querySelector("#btnHostExportAtt")?.addEventListener("click", exportAttendanceCsv);
  shell.querySelector("#btnEndLiveSession")?.addEventListener("click", async () => {
    stopRecordingSafe(); stopCaptionsSafe();
    await updateDoc(doc(db, "live_sessions", room.sessionId), { status: "ended", endedAtMs: Date.now() }).catch(() => {});
    toast("تم إنهاء المحاضرة وحفظ سجلات الحضور ✓");
    closeLiveClassroom();
  });
  shell.querySelector("#btnAdminForceStop")?.addEventListener("click", async () => {
    await updateDoc(doc(db, "live_sessions", room.sessionId), { status: "ended", stoppedByAdmin: true, endedAtMs: Date.now() }).catch(() => {});
    toast("تم إيقاف المحاضرة بقرار إداري ⛔");
    closeLiveClassroom();
  });
  shell.querySelector("#btnToggleFocus")?.addEventListener("click", () => { room.focusMode = !room.focusMode; renderLiveShell(); });
  shell.querySelector("#btnViewerPip")?.addEventListener("click", togglePiP);
  shell.querySelectorAll("[data-react]").forEach((b) => b.addEventListener("click", () => sendReaction(b.dataset.react)));
  shell.querySelector("#btnPrevSlide")?.addEventListener("click", () => { if (slideIdx > 0) updateDoc(doc(db, "live_sessions", room.sessionId), { deckIndex: slideIdx - 1 }).catch(() => {}); });
  shell.querySelector("#btnNextSlide")?.addEventListener("click", () => { if (slideIdx < slides.length - 1) updateDoc(doc(db, "live_sessions", room.sessionId), { deckIndex: slideIdx + 1 }).catch(() => {}); });
  shell.querySelector("#btnClearDeck")?.addEventListener("click", () => { updateDoc(doc(db, "live_sessions", room.sessionId), { deckType: "none", deckSlides: [], deckUrl: "", deckIndex: 0 }).catch(() => {}); });
  shell.querySelector("#inpLivePdfFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    toast("⏳ جاري تحويل PDF لشرائح بلوجو آفاق...");
    try {
      const imgs = await convertPdfToSlideImages(file, 14);
      await updateDoc(doc(db, "live_sessions", room.sessionId), { deckType: "slides", deckSlides: imgs, deckIndex: 0, deckUpdatedAtMs: Date.now() });
      toast(`تم عرض ${imgs.length} شريحة ✓`);
    } catch (err) { toast(`تعذّر قراءة PDF (${err.message}) — جرب صور أو رابط.`); }
    e.target.value = "";
  });
  shell.querySelector("#inpLiveImgFiles")?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 12);
    if (!files.length) return;
    toast("⏳ جاري تجهيز صور العرض...");
    try {
      const imgs = [];
      for (const f of files) imgs.push(await compressSlideImage(f));
      await updateDoc(doc(db, "live_sessions", room.sessionId), { deckType: "slides", deckSlides: imgs, deckIndex: 0, deckUpdatedAtMs: Date.now() });
      toast(`تم عرض ${imgs.length} صورة ✓`);
    } catch (err) { toast(err.message); }
    e.target.value = "";
  });
  shell.querySelector("#btnLiveShowLink")?.addEventListener("click", async () => {
    const url = shell.querySelector("#inpLiveDeckUrl")?.value.trim();
    if (!url) return toast("أدخل رابط العرض أولاً.");
    await updateDoc(doc(db, "live_sessions", room.sessionId), { deckType: "link", deckUrl: url, deckUpdatedAtMs: Date.now() }).catch(() => {});
    toast("تم عرض الرابط لجميع المتدربين ✓");
  });
  shell.querySelector("#btnLaunchPoll")?.addEventListener("click", async () => {
    const q = shell.querySelector("#inpPollQ")?.value.trim();
    const opts = (shell.querySelector("#inpPollOpts")?.value || "").split(/[،,]/).map((x) => x.trim()).filter(Boolean);
    const correctRaw = Number(shell.querySelector("#inpPollCorrect")?.value || 0);
    if (!q || opts.length < 2) return toast("اكتب سؤالاً وخيارين على الأقل.");
    const payload = { question: q, options: opts, votes: {}, createdAtMs: Date.now() };
    if (correctRaw >= 1 && correctRaw <= opts.length) payload.correctIndex = correctRaw - 1;
    await updateDoc(doc(db, "live_sessions", room.sessionId), { activePoll: payload }).catch(() => {});
    toast(payload.correctIndex !== undefined ? "تم إرسال الكويز للطلاب 📝" : "تم إرسال التصويت 📊");
  });
  shell.querySelector("#btnClosePoll")?.addEventListener("click", () => { updateDoc(doc(db, "live_sessions", room.sessionId), { activePoll: null }).catch(() => {}); });
  shell.querySelectorAll("[data-vote-idx]").forEach((btn) => btn.addEventListener("click", async () => {
    if (!userUid) return;
    const idx = Number(btn.dataset.voteIdx);
    await updateDoc(doc(db, "live_sessions", room.sessionId), { [`activePoll.votes.${userUid}`]: idx }).catch(() => {});
  }));
  shell.querySelector("#btnStudentRaiseHand")?.addEventListener("click", async () => {
    if (!userUid) return;
    await setDoc(doc(db, "live_sessions", room.sessionId, "hands", userUid), { uid: userUid, name: myName, createdAtMs: Date.now() }).catch(() => {});
    toast("تم رفع يدك للمحاضر ✋");
  });
  shell.querySelectorAll("[data-clear-hand]").forEach((btn) => btn.addEventListener("click", () => { deleteDoc(doc(db, "live_sessions", room.sessionId, "hands", btn.dataset.clearHand)).catch(() => {}); }));
  shell.querySelector("#btnViewerUnmuteAudio")?.addEventListener("click", () => {
    const v = document.getElementById("liveMainVideo") || document.getElementById("livePipVideo");
    if (v) { v.muted = false; v.play().catch(() => {}); toast("تم تفعيل صوت المحاضرة 🔊"); }
  });
  shell.querySelector("#btnViewerReconnectRtc")?.addEventListener("click", () => { if (userUid) connectViewerRtc(room.sessionId, userUid); toast("جاري إعادة الاتصال بالبث... 🔄"); });
  shell.querySelector("#liveChatForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = shell.querySelector("#liveChatInp");
    const text = inp?.value.trim();
    if (!text || !userUid) return;
    inp.value = "";
    await addDoc(collection(db, "live_sessions", room.sessionId, "messages"), { uid: userUid, name: myName, isHost: room.isHost, text, createdAt: serverTimestamp(), createdAtMs: Date.now() }).catch(() => {});
  });
}

/* ===== المستمعات ===== */
async function attachSessionListeners(sessionId) {
  let lastEpoch = 0;
  const userUid = auth.currentUser?.uid || "";
  const u1 = onSnapshot(doc(db, "live_sessions", sessionId), (snap) => {
    if (!snap.exists()) return;
    const d = { id: snap.id, ...snap.data() };
    room.sessionData = d;
    if (!room.isHost && d.hostMediaActive && Number(d.hostStreamEpoch || 0) > lastEpoch) { lastEpoch = Number(d.hostStreamEpoch); connectViewerRtc(sessionId, userUid); }
    renderLiveShell();
  }, () => {});
  room.unsubs.push(u1);
  const u2 = onSnapshot(query(collection(db, "live_sessions", sessionId, "messages"), orderBy("createdAtMs", "asc")), (snap) => {
    room.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() })).slice(-100);
    renderLiveShell();
  }, () => {});
  room.unsubs.push(u2);
  const u3 = onSnapshot(collection(db, "live_sessions", sessionId, "hands"), (snap) => {
    room.hands = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
    renderLiveShell();
  }, () => {});
  room.unsubs.push(u3);
  const u4 = onSnapshot(collection(db, "live_sessions", sessionId, "reactions"), (snap) => {
    const now = Date.now();
    const fresh = snap.docs.map((d) => d.data()).filter((r) => now - (r.createdAtMs || 0) < 4000);
    const prevCount = room.reactions.length;
    room.reactions = snap.docs.map((d) => d.data());
    if (fresh.length && snap.docs.length >= prevCount) fresh.slice(-3).forEach((r) => spawnFloatingReaction(r.emoji));
  }, () => {});
  room.unsubs.push(u4);
  if (room.isHost) startHostRtcSignaling(sessionId);
  else {
    room.attendTimer = setInterval(() => {
      if (room.sessionData?.trainerJoined && room.sessionData?.status === "live") {
        room.attendedSec += 10;
        const lbl = document.getElementById("liveAttendMinLbl");
        if (lbl) lbl.textContent = `${Math.floor(room.attendedSec / 60)} دقيقة`;
        if (room.attendedSec % 60 === 0) saveAttendanceProgress();
      }
    }, 10000);
    room.lateMonitorTimer = setInterval(checkAndAlertLateTrainer, 15000);
    setTimeout(checkAndAlertLateTrainer, 3000);
    room.countdownTimer = setInterval(() => {
      const lbl = document.getElementById("liveCountdownLabel");
      if (lbl && room.sessionData?.startAtMs) lbl.textContent = formatCountdown(Number(room.sessionData.startAtMs) - Date.now());
    }, 1000);
  }
  room.elapsedTimer = setInterval(() => {
    updateNetPill();
    const lbl = document.getElementById("liveElapsedLbl");
    const recap = document.getElementById("liveRecapElapsed");
    const startRef = Number(room.sessionData?.trainerJoinedAtMs || room.sessionData?.createdAtMs || 0);
    if (startRef && lbl) {
      const sec = Math.max(0, Math.floor((Date.now() - startRef) / 1000));
      lbl.textContent = `⏱ ${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
      if (recap) recap.textContent = lbl.textContent.replace("⏱ ", "");
    }
  }, 1000);
  window.addEventListener("offline", updateNetPill);
  window.addEventListener("online", updateNetPill);
  navigator.connection?.addEventListener?.("change", updateNetPill);
}

/* ===== اختصارات الكيبورد ===== */
document.addEventListener("keydown", (e) => {
  const modal = document.getElementById("liveClassroomModal");
  if (!modal || modal.classList.contains("hidden")) return;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === "m" && room.isHost) document.getElementById("btnToggleHostMic")?.click();
  if (k === "c" && room.isHost) document.getElementById("btnToggleHostCam")?.click();
  if (k === "f") document.getElementById("btnToggleFocus")?.click();
  if (k === "r" && !room.isHost) document.getElementById("btnStudentRaiseHand")?.click();
});

/* ===== الدخول والإطلاق ===== */
export async function launchCourseLiveSession(opts = {}) {
  injectLiveRoomStyles();
  const user = auth.currentUser;
  if (!user) return toast("يرجى تسجيل الدخول أولاً.");
  closeLiveClassroom();
  const sid = opts.sessionId || `course_${opts.courseId || "live"}_lec_${opts.lectureNumber || 1}`;
  const isAdm = Boolean(window.AfaqRBAC?.getAccess?.()?.isSuper || window.AfaqRBAC?.can?.("courses"));
  room.sessionId = sid; room.isHost = true; room.isAdmin = isAdm; room.sideTab = "chat";
  const payload = {
    sessionId: sid, courseId: opts.courseId || "", courseTitle: opts.courseTitle || "محاضرة آفاق المباشرة",
    lectureTitle: opts.lectureTitle || "المحاضرة المباشرة", lectureNumber: Number(opts.lectureNumber || 1),
    scheduledDate: opts.scheduledDate || "", startTime: opts.startTime || "", endTime: opts.endTime || "",
    startAtMs: Number(opts.startAtMs || 0), trainerId: opts.trainerId || user.uid,
    trainerName: opts.trainerName || window.AfaqCore?.state?.userData?.name || user.displayName || "المحاضر",
    trainerPhone: opts.trainerPhone || "", isPublicWebinar: Boolean(opts.isPublicWebinar),
    status: opts.status || "live", trainerJoined: true, trainerJoinedAtMs: Date.now(),
    hardMuteLocked: true, roomLocked: false, watermarkOn: false,
    deckUrl: opts.presentationUrl || "", deckType: opts.presentationUrl ? "link" : "none",
    updatedAt: serverTimestamp(), updatedAtMs: Date.now()
  };
  await setDoc(doc(db, "live_sessions", sid), payload, { merge: true });
  room.sessionData = payload;
  document.body.classList.add("afaq-live-open");
  document.getElementById("liveClassroomModal")?.classList.remove("hidden");
  renderLiveShell();
  await attachSessionListeners(sid);
  await activateHostCameraAndMic(false);
}
export async function openLiveClassroom(sessionId, fallbackMeta = {}) {
  injectLiveRoomStyles();
  const user = auth.currentUser;
  if (!user) return toast("يرجى تسجيل الدخول أولاً.");
  closeLiveClassroom();
  const ref = doc(db, "live_sessions", sessionId);
  const snap = await getDoc(ref).catch(() => null);
  const isAdm = Boolean(window.AfaqRBAC?.getAccess?.()?.isSuper || window.AfaqRBAC?.can?.("courses"));
  let data = snap?.exists() ? { id: snap.id, ...snap.data() } : null;
  const isHostUser = Boolean(isAdm || (data?.trainerId && data.trainerId === user.uid) || (fallbackMeta?.trainerId && fallbackMeta.trainerId === user.uid));
  if (data?.roomLocked && !isHostUser && !isAdm) return toast("🔒 هذه القاعة مقفولة حالياً من المحاضر — لا يمكن الدخول الآن.");
  if (!data) {
    data = {
      sessionId, courseId: fallbackMeta.courseId || "", courseTitle: fallbackMeta.courseTitle || "محاضرة آفاق المباشرة",
      lectureTitle: fallbackMeta.lectureTitle || "المحاضرة المباشرة", scheduledDate: fallbackMeta.scheduledDate || "",
      startTime: fallbackMeta.startTime || "", startAtMs: Number(fallbackMeta.startAtMs || 0),
      trainerId: fallbackMeta.trainerId || "", trainerName: fallbackMeta.trainerName || "المدرب",
      trainerPhone: fallbackMeta.trainerPhone || "", isPublicWebinar: false, status: "waiting",
      trainerJoined: isHostUser, lateAlertSent: false, hardMuteLocked: true, roomLocked: false, watermarkOn: false,
      deckType: "none", createdAtMs: Date.now()
    };
    await setDoc(ref, data, { merge: true }).catch(() => {});
  } else if (isHostUser && !data.trainerJoined) {
    await updateDoc(ref, { trainerJoined: true, status: "live", trainerJoinedAtMs: Date.now() }).catch(() => {});
    data.trainerJoined = true; data.status = "live";
  }
  room.sessionId = sessionId; room.sessionData = data; room.isHost = isHostUser; room.isAdmin = isAdm;
  room.bookingId = fallbackMeta.bookingId || (data.courseId ? `booking_${data.courseId}_${user.uid}` : "");
  room.attendedSec = 0; room.sideTab = "chat";
  document.body.classList.add("afaq-live-open");
  document.getElementById("liveClassroomModal")?.classList.remove("hidden");
  renderLiveShell();
  await attachSessionListeners(sessionId);
  if (isHostUser) await activateHostCameraAndMic(false);
  else if (data.hostMediaActive) connectViewerRtc(sessionId, user.uid);
}

window.AfaqLiveRoom = { launchCourseLiveSession, openLiveClassroom, closeLiveClassroom, checkLateTrainersForAdmin };
