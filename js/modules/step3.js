import { db, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=5";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  collection,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const SPECIALTY_KEYS = [
  "specConstruction", "specEngineering", "specMedical", "specAccounting",
  "specEducation", "specIT", "specHospitality", "specSales",
  "specDriving", "specTech", "specAgriculture", "specSafety",
  "specOilGas", "specAviation", "specLaw", "specMedia",
  "specDesign", "specManufacturing", "specTelecom", "specRealEstate",
  "specBanking", "specBeauty", "specSports", "specDomestic",
  "specTranslation", "specScience", "specPublic", "specOther"
];

const PASSPORT_STATUSES = [
  { value: "valid", key: "passportValid" },
  { value: "expired", key: "passportExpired" },
  { value: "none", key: "passportNone" }
];

const SEED_COURSES = [
  {
    id: "crs-english", type: "course", isSeed: true,
    title: { ar: "كورس اللغة الإنجليزية للمحادثة والعمل والسفر", en: "English for Work, Interviews & Travel" },
    startDate: "2027-01-15", priceEGP: 650, marketPriceEGP: 1400,
    duration: { ar: "6 أسابيع (أونلاين + شهادة معتمدة)", en: "6 Weeks (Online + Verified Certificate)" },
    body: { ar: "تأهيل عملي للمحادثة ومقابلات العمل بالخارج ومصطلحات الشغل اليومية.", en: "Practical training for workplace conversation, interviews abroad, and daily communication." }
  },
  {
    id: "crs-osha", type: "course", isSeed: true,
    title: { ar: "كورس السلامة والصحة المهنية (الأوشا OSHA - 30 ساعة)", en: "Occupational Safety & Health (OSHA 30-Hour)" },
    startDate: "2027-01-16", priceEGP: 950, marketPriceEGP: 2000,
    duration: { ar: "4 أسابيع (إنشاءات وصناعات عامة + شهادة)", en: "4 Weeks (Construction & General Industry + Cert)" },
    body: { ar: "مطلوب بقوة في المقاولات والمصانع والخليج: تقييم المخاطر والارتفاعات والحرائق.", en: "High demand in contracting, factories, and Gulf: risk assessment, heights, fire safety." }
  },
  {
    id: "crs-firstaid", type: "course", isSeed: true,
    title: { ar: "كورس الإسعافات الأولية والطوارئ المهنية", en: "First Aid & Workplace Emergency Response" },
    startDate: "2027-01-18", priceEGP: 400, marketPriceEGP: 850,
    duration: { ar: "أسبوعان (عملي + شهادة معتمدة)", en: "2 Weeks (Practical + Verified Certificate)" },
    body: { ar: "التعامل السريع مع الإغماء والحروق والكسور والإنعاش القلبي وإصابات العمل.", en: "Fast response for fainting, burns, fractures, CPR, and workplace injuries." }
  },
  {
    id: "crs-entrepreneurship", type: "course", isSeed: true,
    title: { ar: "كورس ريادة الأعمال وإدارة المشاريع الصغيرة", en: "Entrepreneurship & Small Business Management" },
    startDate: "2027-01-20", priceEGP: 600, marketPriceEGP: 1300,
    duration: { ar: "4 أسابيع (جدوى + تسويق + شهادة)", en: "4 Weeks (Feasibility + Marketing + Cert)" },
    body: { ar: "إزاي تبدأ مشروعك برأس مال مناسب، تحسب التكلفة والربح صح، وتسوّق بنجاح.", en: "Launch a lean business, calculate costs and profit margins accurately, and market well." }
  }
];

const SEED_ADVICE = [
  {
    id: "adv-1", type: "advice", isSeed: true,
    title: { ar: "لا تدفع أي مبالغ قبل استلام العقد الموثّق", en: "Never Pay Before Receiving a Verified Contract" },
    body: { ar: "تأكد من رقم ترخيص مكتب إلحاق العمالة، وقانوناً العمولة لا تزيد عن 2% من راتب السنة الأولى فقط بعد استلام العقد.", en: "Verify agency license number; legally commission is max 2% of first-year salary after contract receipt." }
  },
  {
    id: "adv-2", type: "advice", isSeed: true,
    title: { ar: "راجع بنود السكن والانتقالات والتأمين الطبي", en: "Check Housing, Transport & Medical Clauses" },
    body: { ar: "تأكد أن العقد يذكر بوضوح الراتب الأساسي، بدل السكن، التذاكر، والتأمين الطبي قبل التوقيع.", en: "Confirm basic salary, housing allowance, flights, and medical insurance before signing." }
  }
];

const SEED_FEATURED = [
  {
    id: "feat-1", type: "featured", isSeed: true,
    title: { ar: "حجز مبكر لكورسات يناير 2027 بأسعار مخفضة", en: "Early Booking for Jan 2027 Courses at Discounted Rates" },
    body: { ar: "احجز مكانك الآن في الإنجليزي والأوشا والإسعافات الأولية وريادة الأعمال بشهادات موثّقة بكود QR.", en: "Reserve your seat in English, OSHA, First Aid, and Entrepreneurship with QR certificates." }
  },
  {
    id: "feat-2", type: "featured", isSeed: true,
    title: { ar: "هل تبحث شركتك عن عمالة مدربة ومتخصصين؟", en: "Looking for Trained Workers or Specialists?" },
    body: { ar: "استخدم زر (اطلب عمالة / متخصصين من آفاق) وسنتولى الترشيح والتواصل المباشر.", en: "Use (Request Workers / Specialists from Afaq) and we will match vetted talent directly." }
  }
];

const SEED_AGENCIES = [
  {
    id: "ag-001", license: "1042", verified: true,
    name: { ar: "شركة الرواد لإلحاق العمالة بالخارج", en: "Al-Rowad Overseas Recruitment" },
    city: { ar: "القاهرة - مدينة نصر", en: "Cairo - Nasr City" },
    phone: "01001042001",
    about: { ar: "مكتب مرخص متخصص في توظيف الأطباء والمهندسين والفنيين بالسعودية والإمارات.", en: "Licensed agency for doctors, engineers, and technicians in KSA & UAE." }
  },
  {
    id: "ag-002", license: "815", verified: true,
    name: { ar: "شركة النخبة للتوظيف الدولي", en: "Al-Nokhba International Recruitment" },
    city: { ar: "الجيزة - المهندسين", en: "Giza - Mohandessin" },
    phone: "01110815002",
    about: { ar: "توظيف الكوادر الطبية والتعليمية والمحاسبين لكبرى المجموعات الخليجية.", en: "Recruiting medical, education, and accounting professionals for Gulf groups." }
  }
];

const SEED_AGENCY_POSTS = [
  {
    id: "ap-01", isSeed: true, agencyId: "ag-001", posterId: "seed-ag-001",
    agencyName: { ar: "شركة الرواد لإلحاق العمالة بالخارج", en: "Al-Rowad Overseas Recruitment" },
    agencyVerified: true, specialty: "specMedical",
    title: { ar: "مطلوب دكتور باطنة وطوارئ للعمل بالرياض", en: "Internal Medicine & ER Doctor Needed in Riyadh" },
    country: { ar: "السعودية - الرياض", en: "Saudi Arabia - Riyadh" },
    salary: { ar: "14,000 ريال + سكن وتأمين", en: "14,000 SAR + Housing & Insurance" },
    requirements: { ar: "خبرة لا تقل عن 3 سنوات وبروميتريك ساري أو جاهز.", en: "Min 3 years experience, valid Prometric or ready to test." },
    createdAtMs: 1732805000000
  },
  {
    id: "ap-02", isSeed: true, agencyId: "ag-002", posterId: "seed-ag-002",
    agencyName: { ar: "شركة النخبة للتوظيف الدولي", en: "Al-Nokhba International Recruitment" },
    agencyVerified: true, specialty: "specEngineering",
    title: { ar: "مطلوب مهندسين مدني ومشرفين تنفيذ (دبي)", en: "Civil Engineers & Site Supervisors (Dubai)" },
    country: { ar: "الإمارات - دبي", en: "UAE - Dubai" },
    salary: { ar: "7,000 درهم + سكن وانتقالات", en: "7,000 AED + Housing & Transport" },
    requirements: { ar: "خبرة في تنفيذ الفيلات والأبراج وقراءة اللوحات التنفيذية.", en: "Experience executing villas & towers and reading shop drawings." },
    createdAtMs: 1732804000000
  }
];

const SEED_SERVICES = [
  {
    id: "srv-01", verified: true,
    category: { ar: "ترجمة معتمدة", en: "Certified Translation" },
    name: { ar: "مكتب البيان للترجمة المعتمدة للسفارات", en: "Al-Bayan Certified Translation" },
    city: { ar: "القاهرة - وسط البلد", en: "Cairo - Downtown" },
    phone: "01009988101",
    details: { ar: "ترجمة معتمدة لشهادات التخرج والخبرة والعقود وأوراق السفر خلال 24 ساعة.", en: "Embassy-certified translation for degrees, contracts, and travel papers in 24h." }
  },
  {
    id: "srv-02", verified: true,
    category: { ar: "تصديقات وتوثيق", en: "Document Attestation" },
    name: { ar: "مكتب إنجاز لتصديقات الخارجية والملحقية", en: "Enjaz Attestation Services" },
    city: { ar: "الجيزة - المهندسين", en: "Giza - Mohandessin" },
    phone: "01118877202",
    details: { ar: "إنهاء تصديقات وزارة الخارجية والغرفة التجارية والملحقيات الثقافية.", en: "MOFA, Chamber of Commerce, and embassy attestation handling." }
  }
];

const SEED_AFAQ_JOBS = [
  {
    id: "afaq-job-01", isSeed: true, category: "afaq", posterId: "afaq-admin",
    posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" },
    posterVerified: true, specialty: "specConstruction",
    title: { ar: "مطلوب مشرفين تنفيذ ومراقبين تشطيبات (عبر آفاق)", en: "Site & Finishing Supervisors Needed (via Afaq)" },
    country: { ar: "مصر - القاهرة الجديدة", en: "Egypt - New Cairo" },
    salary: { ar: "18,000 - 24,000 ج.م", en: "18,000 - 24,000 EGP" },
    requirements: { ar: "خبرة لا تقل عن 5 سنوات في تنفيذ الفيلات والتشطيبات، الترشح عبر آفاق.", en: "Min 5 years experience in villas & finishing. Shortlisting via Afaq." },
    createdAtMs: 1732806000000
  }
];

const SEED_SEEKERS = [
  {
    id: "sk-01", category: "seeker", isSeed: true, posterId: "seed", specialty: "specConstruction",
    title: { ar: "مشرف تنفيذ ومقاولات", en: "Site Execution Supervisor" },
    country: { ar: "القاهرة", en: "Cairo" }, salary: { ar: "9 سنوات خبرة", en: "9 yrs exp" },
    requirements: { ar: "خبرة 9 سنوات في الإشراف على تنفيذ الفيلات والأبراج السكنية والتشطيبات.", en: "9 years overseeing residential villas, towers, and turnkey finishing." },
    phone: "01012340101", email: "ahmed.site@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "أحمد محمود سالم", en: "Ahmed Mahmoud Salem" },
      jobTitle: { ar: "مشرف تنفيذ ومقاولات", en: "Site Execution Supervisor" },
      specialty: "specConstruction", experienceYears: 9,
      city: { ar: "القاهرة", en: "Cairo" }, phone: "01012340101", email: "ahmed.site@gmail.com",
      passportStatus: "valid",
      skills: { ar: "قراءة اللوحات، الإشراف الميداني، استلام الأعمال", en: "Blueprint Reading, Site Supervision, Handover" },
      bio: { ar: "خبرة 9 سنوات في الإشراف على تنفيذ الفيلات والأبراج السكنية والتشطيبات.", en: "9 years overseeing residential villas, towers, and turnkey finishing." },
      photoBase64: ""
    },
    createdAtMs: 1732800000000
  },
  {
    id: "sk-02", category: "seeker", isSeed: true, posterId: "seed", specialty: "specMedical",
    title: { ar: "طبيب باطنة وطوارئ", en: "Internal Medicine & ER Doctor" },
    country: { ar: "القاهرة", en: "Cairo" }, salary: { ar: "6 سنوات خبرة", en: "6 yrs exp" },
    requirements: { ar: "طبيب باطنة وطوارئ حاصل على ترخيص البروميتريك وجاهز للسفر.", en: "Internal medicine & ER physician with Prometric ready to relocate." },
    phone: "01033110301", email: "youssef.dr@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "د. يوسف عادل الشناوي", en: "Dr. Youssef Adel El-Shenawy" },
      jobTitle: { ar: "طبيب باطنة وطوارئ", en: "Internal Medicine & ER Doctor" },
      specialty: "specMedical", experienceYears: 6,
      city: { ar: "القاهرة", en: "Cairo" }, phone: "01033110301", email: "youssef.dr@gmail.com",
      passportStatus: "valid",
      skills: { ar: "طوارئ، رعاية مركزة، تشخيص، بروميتريك", en: "Emergency, ICU, Diagnostics, Prometric" },
      bio: { ar: "طبيب باطنة وطوارئ حاصل على ترخيص البروميتريك وجاهز للسفر.", en: "Internal medicine & ER physician with Prometric ready to relocate." },
      photoBase64: ""
    },
    createdAtMs: 1732799000000
  },
  {
    id: "sk-03", category: "seeker", isSeed: true, posterId: "seed", specialty: "specIT",
    title: { ar: "مطور مواقع وتطبيقات Full-Stack", en: "Full-Stack Web Developer" },
    country: { ar: "الجيزة", en: "Giza" }, salary: { ar: "5 سنوات خبرة", en: "5 yrs exp" },
    requirements: { ar: "بناء تطبيقات الويب والموبايل الحديثة وربط قواعد البيانات.", en: "Building modern web/PWA apps and scalable cloud backends." },
    phone: "01099110601", email: "ziad.dev@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "م. زياد حسام الدين", en: "Ziad Hossam Eldin" },
      jobTitle: { ar: "مطور مواقع وتطبيقات Full-Stack", en: "Full-Stack Web Developer" },
      specialty: "specIT", experienceYears: 5,
      city: { ar: "الجيزة", en: "Giza" }, phone: "01099110601", email: "ziad.dev@gmail.com",
      passportStatus: "valid",
      skills: { ar: "JavaScript, React, Node.js, Firebase", en: "JavaScript, React, Node.js, Firebase" },
      bio: { ar: "بناء تطبيقات الويب والموبايل الحديثة وربط قواعد البيانات.", en: "Building modern web/PWA apps and scalable cloud backends." },
      photoBase64: ""
    },
    createdAtMs: 1732798000000
  }
];

const s = {
  agenciesSubTab: "posts",
  selectedAgencyId: null,
  jobsSubTab: "afaq",
  accountSubTab: "portfolio",
  adminSubTab: "verify",
  homePosts: [],
  agencyPages: [],
  agencyPosts: [],
  jobs: [],
  myApplications: [],
  appliedJobIds: new Set(),
  myWalletRequests: [],
  myAgencyRequests: [],
  adminVerifyReqs: [],
  adminWalletReqs: [],
  adminManpowerReqs: [],
  currentAtsJob: null,
  currentAtsApplicants: [],
  tempPhotoBase64: "",
  verifyDocs: {
    idCard: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    cr: { img: "", ocrRaw: "", ocrNum: "", val: "", expiry: "", edited: false },
    tax: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    license: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false }
  },
  postModalMode: "afaq",
  initialized: false
};

const core = () => window.AfaqCore;
const isSuperAdmin = () => (core()?.state?.user?.email?.toLowerCase() || "") === SUPER_ADMIN_EMAIL;
const isVerifiedAgency = () => core()?.state?.userData?.role === "agency" && Boolean(core()?.state?.userData?.verified);
const canPostAgencyAd = () => isSuperAdmin() || isVerifiedAgency();

function compressImageFile(file, maxW = 640, maxH = 640, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = () => resolve(window.Tesseract);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function normalizeArabicDigits(str) {
  const arNums = "٠١٢٣٤٥٦٧٨٩";
  return String(str || "").replace(/[٠-٩]/g, (d) => arNums.indexOf(d));
}

function extractMainNumber(text) {
  const clean = normalizeArabicDigits(text);
  const matches = clean.match(/\d{4,16}/g);
  if (!matches) return "";
  matches.sort((a, b) => b.length - a.length);
  return matches[0] || "";
}

function formatWhatsAppUrl(phone, text = "") {
  let clean = String(phone || "").replace(/\D/g, "");
  if (clean.startsWith("01") && clean.length === 11) clean = "2" + clean;
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

function injectElements() {
  if (document.getElementById("printContainer")) return;

  const printDiv = document.createElement("div");
  printDiv.id = "printContainer";
  document.body.appendChild(printDiv);

  const modals = document.createElement("div");
  modals.innerHTML = `
    <div id="cvPreviewModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="cvModalTitle">CV (A4)</h3>
          <button class="close-modal" data-close-s3="cvPreviewModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div id="cvPreviewContent"></div>
          <div class="actions-row" style="margin-top:14px">
            <button id="btnPrintSingleCV" class="btn-primary full-width"></button>
          </div>
        </div>
      </div>
    </div>

    <div id="postJobModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="postJobModalTitle"></h3>
          <button class="close-modal" data-close-s3="postJobModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <form id="postJobForm">
            <div class="form-group">
              <label class="form-label" id="lblJobRole"></label>
              <input type="text" id="inpJobRole" class="input" required />
            </div>
            <div class="form-group">
              <label class="form-label" id="lblJobSpec"></label>
              <select id="inpJobSpec" class="select-input"></select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" id="lblJobCountry"></label>
                <input type="text" id="inpJobCountry" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" id="lblJobSalary"></label>
                <input type="text" id="inpJobSalary" class="input" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" id="lblJobReqs"></label>
              <textarea id="inpJobReqs" class="textarea" required></textarea>
            </div>
            <div id="seekerContactOpts" class="hidden" style="margin-bottom:10px;background:#F8FAFC;padding:10px;border-radius:10px;border:1px solid var(--border)">
              <div class="muted-xs" id="lblChatAlwaysOn" style="margin-bottom:6px"></div>
              <label class="checkbox-row"><input type="checkbox" id="chkShowWa" checked /> <span id="lblShowWa"></span></label>
              <label class="checkbox-row"><input type="checkbox" id="chkShowMail" checked /> <span id="lblShowMail"></span></label>
              <label class="checkbox-row"><input type="checkbox" id="chkShowPhone" checked /> <span id="lblShowPhone"></span></label>
            </div>
            <button type="submit" id="btnSubmitJob" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="manpowerModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="manpowerModalTitle"></h3>
          <button class="close-modal" data-close-s3="manpowerModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <p class="muted-sm" id="manpowerModalDesc"></p>
          <form id="manpowerForm">
            <div class="form-group">
              <label class="form-label" id="lblReqComp"></label>
              <input type="text" id="inpReqComp" class="input" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" id="lblReqSpec"></label>
                <input type="text" id="inpReqSpec" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" id="lblReqCount"></label>
                <input type="number" id="inpReqCount" class="input" min="1" value="1" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" id="lblReqPhone"></label>
              <input type="tel" id="inpReqPhone" class="input" required />
            </div>
            <div class="form-group">
              <label class="form-label" id="lblReqDetails"></label>
              <textarea id="inpReqDetails" class="textarea" required></textarea>
            </div>
            <button type="submit" id="btnSubmitManpower" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="homePostModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="homePostModalTitle"></h3>
          <button class="close-modal" data-close-s3="homePostModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <form id="homePostForm">
            <div class="form-group">
              <label class="form-label">النوع / Type</label>
              <select id="inpHomeType" class="select-input">
                <option value="advice">نصيحة سفر / Advice</option>
                <option value="course">كورس وتدريب / Course</option>
                <option value="featured">إعلان مميز / Featured Ad</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">العنوان / Title</label>
              <input type="text" id="inpHomeTitle" class="input" required />
            </div>
            <div id="homeCourseExtra" class="form-row hidden">
              <div class="form-group">
                <label class="form-label">تاريخ البدء / Start Date</label>
                <input type="date" id="inpHomeStart" class="input" value="2027-01-15" />
              </div>
              <div class="form-group">
                <label class="form-label">السعر (ج.م) / Price</label>
                <input type="number" id="inpHomePrice" class="input" value="500" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">التفاصيل / Details</label>
              <textarea id="inpHomeBody" class="textarea" required></textarea>
            </div>
            <button type="submit" id="btnSubmitHomePost" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="atsModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="atsModalTitle">ATS</h3>
          <button class="close-modal" data-close-s3="atsModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div class="actions-row" style="margin-bottom:12px">
            <button id="btnBulkPrintCVs" class="btn-primary btn-sm"></button>
            <button id="btnExportExcel" class="btn-gold btn-sm"></button>
          </div>
          <div id="atsApplicantsList"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modals);

  document.querySelectorAll("[data-close-s3]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeS3).classList.add("hidden");
    });
  });

  document.getElementById("inpHomeType").addEventListener("change", (e) => {
    document.getElementById("homeCourseExtra").classList.toggle("hidden", e.target.value !== "course");
  });

  document.getElementById("postJobForm").addEventListener("submit", handlePostJobSubmit);
  document.getElementById("manpowerForm").addEventListener("submit", handleManpowerSubmit);
  document.getElementById("homePostForm").addEventListener("submit", handleHomePostSubmit);
  document.getElementById("btnBulkPrintCVs").addEventListener("click", handleBulkPrintCVs);
  document.getElementById("btnExportExcel").addEventListener("click", handleExportExcel);
}

function buildCVHtml(portfolio, email = "", lang = core().state.lang) {
  const { t, escapeHtml, getLocalizedText } = core();
  const dir = lang === "ar" ? "rtl" : "ltr";
  const name = escapeHtml(getLocalizedText(portfolio.fullName, lang));
  const title = escapeHtml(getLocalizedText(portfolio.jobTitle, lang));
  const city = escapeHtml(getLocalizedText(portfolio.city, lang));
  const bio = escapeHtml(getLocalizedText(portfolio.bio, lang));
  const skillsList = getLocalizedText(portfolio.skills, lang).split(/[،,]/).map((x) => x.trim()).filter(Boolean);
  const specLabel = t(portfolio.specialty || "specOther");
  const passportObj = PASSPORT_STATUSES.find((p) => p.value === portfolio.passportStatus) || PASSPORT_STATUSES[0];
  const phone = escapeHtml(portfolio.phone || "");
  const finalEmail = escapeHtml(email || portfolio.email || "");

  return `
    <div class="cv-sheet" dir="${dir}">
      <div class="cv-header">
        <div>
          <div class="cv-name">${name}</div>
          <div class="cv-role">${title}</div>
          <div class="cv-contact">${phone}${phone && finalEmail ? " • " : ""}${finalEmail}${city ? ` • ${city}` : ""}</div>
        </div>
        ${portfolio.photoBase64 ? `<img src="${portfolio.photoBase64}" class="cv-photo" alt="Photo" />` : ""}
      </div>
      <div class="cv-grid">
        <div><strong>${t("specialtyLabel")}:</strong> ${escapeHtml(specLabel)}</div>
        <div><strong>${t("experienceYears")}:</strong> ${escapeHtml(portfolio.experienceYears || 0)} ${t("yearsExp")}</div>
        <div><strong>${t("cityLabel")}:</strong> ${city || "-"}</div>
        <div><strong>${t("passportStatus")}:</strong> ${escapeHtml(t(passportObj.key))}</div>
      </div>
      ${bio ? `<div class="cv-section"><div class="cv-section-title">${t("bioLabel")}</div><div class="cv-text">${bio}</div></div>` : ""}
      ${skillsList.length ? `<div class="cv-section"><div class="cv-section-title">${t("skillsLabel")}</div><div class="cv-skills">${skillsList.map((sk) => `<span class="cv-skill-item">${escapeHtml(sk)}</span>`).join("")}</div></div>` : ""}
    </div>
  `;
}

function openSingleCVPreview(portfolio, email = "") {
  const { t } = core();
  const html = buildCVHtml(portfolio, email);
  document.getElementById("cvModalTitle").textContent = t("cvTitle");
  document.getElementById("cvPreviewContent").innerHTML = html;
  const printBtn = document.getElementById("btnPrintSingleCV");
  printBtn.textContent = t("printSavePDF");
  printBtn.onclick = () => {
    document.getElementById("printContainer").innerHTML = html;
    window.print();
  };
  document.getElementById("cvPreviewModal").classList.remove("hidden");
}

function openManpowerModal() {
  const { state, t, showToast } = core();
  if (!state.user) {
    showToast(t("loginToApply"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }
  document.getElementById("manpowerModalTitle").textContent = t("requestManpowerTitle");
  document.getElementById("manpowerModalDesc").textContent = t("requestManpowerDesc");
  document.getElementById("lblReqComp").textContent = t("reqCompanyName");
  document.getElementById("lblReqSpec").textContent = t("reqNeededSpec");
  document.getElementById("lblReqCount").textContent = t("reqCount");
  document.getElementById("lblReqPhone").textContent = t("phoneLabel");
  document.getElementById("lblReqDetails").textContent = t("reqDetails");
  document.getElementById("btnSubmitManpower").textContent = t("sendManpowerReq");
  document.getElementById("manpowerForm").reset();
  document.getElementById("inpReqComp").value = state.userData?.name || "";
  document.getElementById("inpReqPhone").value = state.userData?.portfolio?.phone || "";
  document.getElementById("manpowerModal").classList.remove("hidden");
}

async function handleManpowerSubmit(e) {
  e.preventDefault();
  const { state, t, showToast } = core();
  const btn = document.getElementById("btnSubmitManpower");
  btn.disabled = true;
  try {
    await addDoc(collection(db, "agency_requests"), {
      requestType: "manpower",
      userId: state.user.uid,
      userEmail: state.user.email,
      companyName: document.getElementById("inpReqComp").value.trim(),
      neededSpec: document.getElementById("inpReqSpec").value.trim(),
      count: Number(document.getElementById("inpReqCount").value || 1),
      phone: document.getElementById("inpReqPhone").value.trim(),
      details: document.getElementById("inpReqDetails").value.trim(),
      status: "pending",
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });
    document.getElementById("manpowerModal").classList.add("hidden");
    showToast(t("manpowerReqSent"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
  }
}

function renderHomeTab() {
  const container = document.getElementById("homeDynamicContent");
  if (!container) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const allHome = [...s.homePosts, ...SEED_ADVICE, ...SEED_COURSES, ...SEED_FEATURED];
  const advices = allHome.filter((x) => x.type === "advice");
  const courses = allHome.filter((x) => x.type === "course");
  const featured = allHome.filter((x) => x.type === "featured");

  container.innerHTML = `
    <div class="manpower-cta-card">
      <div>
        <div style="font-size:15px;font-weight:800">${t("requestManpowerBtn")}</div>
        <p>${t("requestManpowerDesc")}</p>
      </div>
      <button id="btnHomeManpower" class="btn-gold">${t("requestManpowerBtn")}</button>
    </div>

    ${isSuperAdmin() ? `<div style="margin-bottom:14px"><button id="btnOpenHomePost" class="btn-primary full-width">${t("addHomePostBtn")}</button></div>` : ""}

    <div class="home-block">
      <div class="home-block-title"><span>💡 ${t("homeAdviceTitle")}</span></div>
      ${advices.map((a) => `
        <div class="advice-card">
          <h3>${escapeHtml(getLocalizedText(a.title))}</h3>
          <p>${escapeHtml(getLocalizedText(a.body))}</p>
          ${isSuperAdmin() && !a.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:6px" data-id="${a.id}">${t("deleteJob")}</button>` : ""}
        </div>
      `).join("")}
    </div>

    <div class="home-block">
      <div class="home-block-title"><span>🎓 ${t("homeCoursesTitle")}</span></div>
      ${courses.map((c) => `
        <div class="course-card">
          <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
          <div class="course-meta">
            <span class="job-tag">📅 ${t("courseStarts")} ${escapeHtml(c.startDate || "2027-01-15")}</span>
            ${c.duration ? `<span class="job-tag">⏱ ${escapeHtml(getLocalizedText(c.duration))}</span>` : ""}
          </div>
          <p class="job-desc">${escapeHtml(getLocalizedText(c.body))}</p>
          <div class="course-prices">
            <div>
              ${c.marketPriceEGP ? `<div class="price-old">${t("marketPriceLabel")} ${c.marketPriceEGP} ${t("egp")}</div>` : ""}
              <div class="price-new">${t("afaqPriceLabel")} ${c.priceEGP || 0} ${t("egp")}</div>
            </div>
            <div class="actions-row" style="margin-top:0">
              <button class="btn-primary btn-sm btn-enroll-course" data-id="${c.id}" data-price="${c.priceEGP || 0}" data-title="${escapeHtml(getLocalizedText(c.title))}">${t("enrollNowBtn")}</button>
              ${isSuperAdmin() && !c.isSeed ? `<button class="btn-danger-outline btn-del-home" data-id="${c.id}">${t("deleteJob")}</button>` : ""}
            </div>
          </div>
        </div>
      `).join("")}
    </div>

    <div class="home-block">
      <div class="home-block-title"><span>⭐ ${t("homeFeaturedTitle")}</span></div>
      ${featured.map((f) => `
        <div class="featured-card">
          <h3>⭐ ${escapeHtml(getLocalizedText(f.title))}</h3>
          <p>${escapeHtml(getLocalizedText(f.body))}</p>
          ${isSuperAdmin() && !f.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:6px" data-id="${f.id}">${t("deleteJob")}</button>` : ""}
        </div>
      `).join("")}
    </div>
  `;

  document.getElementById("btnHomeManpower")?.addEventListener("click", openManpowerModal);
  document.getElementById("btnOpenHomePost")?.addEventListener("click", () => {
    document.getElementById("homePostModalTitle").textContent = t("addHomePostBtn");
    document.getElementById("btnSubmitHomePost").textContent = t("publishJob");
    document.getElementById("homePostForm").reset();
    document.getElementById("homeCourseExtra").classList.add("hidden");
    document.getElementById("homePostModal").classList.remove("hidden");
  });

  container.querySelectorAll(".btn-del-home").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm(t("confirmDeleteJob"))) return;
      await deleteDoc(doc(db, "home_posts", btn.dataset.id));
      core().showToast(t("jobDeleted"));
      await loadAllData();
    });
  });

  container.querySelectorAll(".btn-enroll-course").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!state.user) {
        core().showToast(t("loginToApply"));
        document.getElementById("authModal")?.classList.remove("hidden");
        return;
      }
      if (!confirm(t("enrollConfirmMsg"))) return;
      const price = Number(btn.dataset.price || 0);
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "course_booking",
        userId: state.user.uid,
        userEmail: state.user.email,
        userName: state.userData?.name || "",
        courseId: btn.dataset.id,
        courseTitle: btn.dataset.title,
        amountEGP: price,
        method: "wallet",
        reference: `COURSE-${btn.dataset.id}`,
        status: "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
      const bal = Number(state.userData?.balanceEGP || 0);
      core().showToast(bal >= price ? t("enrolledSuccess") : t("insufficientBalance"));
      await loadAllData();
    });
  });
}

async function handleHomePostSubmit(e) {
  e.preventDefault();
  const { t, createBilingualText, showToast } = core();
  const btn = document.getElementById("btnSubmitHomePost");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const type = document.getElementById("inpHomeType").value;
    const [titleBi, bodyBi] = await Promise.all([
      createBilingualText(document.getElementById("inpHomeTitle").value),
      createBilingualText(document.getElementById("inpHomeBody").value)
    ]);
    const payload = { type, title: titleBi, body: bodyBi, createdAt: serverTimestamp(), createdAtMs: Date.now() };
    if (type === "course") {
      payload.startDate = document.getElementById("inpHomeStart").value || "2027-01-15";
      payload.priceEGP = Number(document.getElementById("inpHomePrice").value || 0);
    }
    await addDoc(collection(db, "home_posts"), payload);
    document.getElementById("homePostModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = t("publishJob");
  }
}

function renderAgenciesTab() {
  const tab = document.getElementById("tab-agencies");
  if (!tab) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const allAgencies = [...s.agencyPages, ...SEED_AGENCIES];
  const allPosts = [...s.agencyPosts, ...SEED_AGENCY_POSTS];

  if (s.selectedAgencyId) {
    const ag = allAgencies.find((a) => a.id === s.selectedAgencyId);
    if (!ag) { s.selectedAgencyId = null; renderAgenciesTab(); return; }
    const agPosts = allPosts.filter((p) => p.agencyId === ag.id);
    tab.innerHTML = `
      <button id="btnBackAgencies" class="btn-outline btn-sm" style="margin-bottom:12px">${t("backToAgencies")}</button>
      <div class="agency-profile-banner">
        <div class="agency-name-row">
          <h2 style="font-size:18px;color:#fff">${escapeHtml(getLocalizedText(ag.name))}</h2>
          ${ag.verified ? `<span class="blue-check">✓</span>` : ""}
        </div>
        <div style="font-size:12px;color:#F0D98C;margin-top:4px">${ag.license ? `${t("licenseNo")} ${escapeHtml(ag.license)} • ` : ""}${escapeHtml(getLocalizedText(ag.city))}</div>
        <p>${escapeHtml(getLocalizedText(ag.about))}</p>
        ${ag.phone ? `<div class="actions-row"><a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(ag.phone)}">💬 ${t("contactWhatsApp")}</a><a class="btn-contact btn-call" href="tel:${escapeHtml(ag.phone)}">📞 ${escapeHtml(ag.phone)}</a></div>` : ""}
      </div>
      <div class="home-block-title"><span>${t("subTabAgencyPosts")} (${agPosts.length})</span></div>
      <div id="singleAgencyPostsArea"></div>
    `;
    document.getElementById("btnBackAgencies").addEventListener("click", () => { s.selectedAgencyId = null; renderAgenciesTab(); });
    renderAgencyPostsList(document.getElementById("singleAgencyPostsArea"), agPosts);
    return;
  }

  const prevQ = document.getElementById("agenciesSearchInput")?.value || "";
  const placeholder = s.agenciesSubTab === "posts" ? t("searchAgencyPostsPlaceholder") : s.agenciesSubTab === "pages" ? t("searchAgencyPagesPlaceholder") : t("searchServicesPlaceholder");

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("agenciesTitle")}</h2>
      ${canPostAgencyAd() ? `<button id="btnOpenAgencyPost" class="btn-gold btn-sm">${t("postAgencyAdBtn")}</button>` : ""}
    </div>
    <div class="sub-tabs">
      <button class="sub-tab-btn ${s.agenciesSubTab === "posts" ? "active" : ""}" data-agtab="posts">${t("subTabAgencyPosts")}</button>
      <button class="sub-tab-btn ${s.agenciesSubTab === "pages" ? "active" : ""}" data-agtab="pages">${t("subTabAgencyPages")}</button>
      <button class="sub-tab-btn ${s.agenciesSubTab === "services" ? "active" : ""}" data-agtab="services">${t("subTabTravelServices")}</button>
    </div>
    <div class="search-box"><input type="text" id="agenciesSearchInput" placeholder="${placeholder}" value="${escapeHtml(prevQ)}" /></div>
    <div id="agenciesContentArea"></div>
    <div class="legal-notice"><strong>${t("legalTitle")}</strong> <span>${t("legalText")}</span></div>
  `;

  tab.querySelectorAll("[data-agtab]").forEach((btn) => {
    btn.addEventListener("click", () => { s.agenciesSubTab = btn.dataset.agtab; renderAgenciesTab(); });
  });
  document.getElementById("btnOpenAgencyPost")?.addEventListener("click", () => {
    if (state.isAccountSuspended) return core().showToast(t("suspendedCantPost"));
    openPostJobModal("agency");
  });
  const searchInp = document.getElementById("agenciesSearchInput");
  searchInp.addEventListener("input", () => renderAgenciesSubContent(searchInp.value));
  renderAgenciesSubContent(prevQ);
}

function renderAgenciesSubContent(searchQ = "") {
  const area = document.getElementById("agenciesContentArea");
  if (!area) return;
  const { t, escapeHtml, getLocalizedText } = core();
  const q = (searchQ || "").trim().toLowerCase();
  const allAgencies = [...s.agencyPages, ...SEED_AGENCIES];
  const allPosts = [...s.agencyPosts, ...SEED_AGENCY_POSTS];

  if (s.agenciesSubTab === "posts") {
    const filtered = allPosts.filter((p) => [p.title?.ar, p.title?.en, p.country?.ar, p.country?.en, p.agencyName?.ar, p.agencyName?.en, p.requirements?.ar, p.requirements?.en, t(p.specialty || "specOther")].filter(Boolean).join(" ").toLowerCase().includes(q));
    renderAgencyPostsList(area, filtered);
    return;
  }

  if (s.agenciesSubTab === "pages") {
    const filtered = allAgencies.filter((a) => [a.name?.ar, a.name?.en, a.city?.ar, a.city?.en, a.license].filter(Boolean).join(" ").toLowerCase().includes(q));
    if (!filtered.length) { area.innerHTML = `<div class="card empty-state"><p>${t("noResults")}</p></div>`; return; }
    area.innerHTML = filtered.map((ag) => {
      const count = allPosts.filter((p) => p.agencyId === ag.id).length;
      return `<div class="job-card"><div class="job-card-head"><div><div class="agency-name-row"><span class="job-title">${escapeHtml(getLocalizedText(ag.name))}</span>${ag.verified ? `<span class="blue-check">✓</span>` : ""}</div><div class="job-company">${ag.license ? `${t("licenseNo")} ${escapeHtml(ag.license)} • ` : ""}${escapeHtml(getLocalizedText(ag.city))}</div></div><span class="job-tag">${count} ${t("agencyPostsCount")}</span></div><p class="job-desc">${escapeHtml(getLocalizedText(ag.about))}</p><button class="btn-primary btn-sm btn-open-ag-page" data-ag-id="${ag.id}">${t("openAgencyPage")}</button></div>`;
    }).join("");
    area.querySelectorAll(".btn-open-ag-page").forEach((btn) => btn.addEventListener("click", () => { s.selectedAgencyId = btn.dataset.agId; renderAgenciesTab(); }));
    return;
  }

  const filteredSrv = SEED_SERVICES.filter((srv) => [srv.name.ar, srv.name.en, srv.category.ar, srv.category.en, srv.city.ar, srv.city.en, srv.details.ar, srv.details.en].join(" ").toLowerCase().includes(q));
  if (!filteredSrv.length) { area.innerHTML = `<div class="card empty-state"><p>${t("noResults")}</p></div>`; return; }
  area.innerHTML = filteredSrv.map((srv) => `<div class="job-card"><span class="service-cat-pill">${escapeHtml(getLocalizedText(srv.category))}</span><div class="agency-name-row"><span class="job-title">${escapeHtml(getLocalizedText(srv.name))}</span>${srv.verified ? `<span class="blue-check">✓</span>` : ""}</div><div class="job-company">📍 ${escapeHtml(getLocalizedText(srv.city))}</div><p class="job-desc">${escapeHtml(getLocalizedText(srv.details))}</p><div class="contact-actions-bar"><a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(srv.phone)}">💬 ${t("contactWhatsApp")}</a><a class="btn-contact btn-call" href="tel:${escapeHtml(srv.phone)}">📞 ${escapeHtml(srv.phone)}</a></div></div>`).join("");
}

function renderAgencyPostsList(container, posts) {
  const { t, escapeHtml, getLocalizedText } = core();
  if (!posts.length) { container.innerHTML = `<div class="card empty-state"><p>${t("noResults")}</p></div>`; return; }
  container.innerHTML = posts.map((post) => {
    const applied = s.appliedJobIds.has(post.id);
    return `<div class="job-card"><div class="job-card-head"><div><div class="job-title">${escapeHtml(getLocalizedText(post.title))}</div><div class="job-company">${escapeHtml(getLocalizedText(post.agencyName))} ${post.agencyVerified ? `<span class="blue-check">✓</span>` : ""}</div></div></div><div class="job-tags"><span class="job-tag">${escapeHtml(t(post.specialty || "specOther"))}</span><span class="job-tag">📍 ${escapeHtml(getLocalizedText(post.country))}</span><span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(post.salary))}</span></div><div class="job-desc">${escapeHtml(getLocalizedText(post.requirements))}</div><div class="actions-row">${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-any" data-source="agency" data-id="${post.id}">${t("applyNow")}</button>`}${post.agencyId && !s.selectedAgencyId ? `<button class="btn-outline btn-sm btn-go-ag" data-ag-id="${post.agencyId}">${t("openAgencyPage")}</button>` : ""}</div></div>`;
  }).join("");
  container.querySelectorAll(".btn-apply-any").forEach((btn) => btn.addEventListener("click", () => handleApply(btn.dataset.id, "agency", btn)));
  container.querySelectorAll(".btn-go-ag").forEach((btn) => btn.addEventListener("click", () => { s.selectedAgencyId = btn.dataset.agId; renderAgenciesTab(); }));
}

function renderJobsTab() {
  const tab = document.getElementById("tab-jobs");
  if (!tab) return;
  const { state, t, escapeHtml } = core();
  const showAts = isSuperAdmin() || isVerifiedAgency();
  const isCompany = state.userData?.role === "company" && !isSuperAdmin();
  if (s.jobsSubTab === "ats" && !showAts) s.jobsSubTab = "afaq";

  const prevQ = document.getElementById("jobSearchInput")?.value || "";
  const prevSpec = document.getElementById("jobSpecFilter")?.value || "all";

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("jobsTitle")}</h2>
      <div class="actions-row" style="margin-top:0">
        ${isSuperAdmin() ? `<button id="btnPostAfaqJob" class="btn-gold btn-sm">${t("postAfaqJobBtn")}</button>` : ""}
        ${!isCompany ? `<button id="btnPostSeeker" class="btn-primary btn-sm">${t("postSeekerBtn")}</button>` : ""}
      </div>
    </div>
    ${isCompany ? `<div class="company-info-banner"><div>${t("companyNotice")}</div><button id="btnCompanyManpower" class="btn-primary btn-sm" style="margin-top:8px">${t("requestManpowerBtn")}</button></div>` : ""}
    <div class="sub-tabs">
      <button class="sub-tab-btn ${s.jobsSubTab === "afaq" ? "active" : ""}" data-jtab="afaq">${t("subTabAfaqJobs")}</button>
      <button class="sub-tab-btn ${s.jobsSubTab === "seekers" ? "active" : ""}" data-jtab="seekers">${t("subTabSeekers")}</button>
      ${showAts ? `<button class="sub-tab-btn ${s.jobsSubTab === "ats" ? "active" : ""}" data-jtab="ats">${t("subTabMyATS")}</button>` : ""}
    </div>
    ${s.jobsSubTab !== "ats" ? `
      <div class="filter-bar">
        <select id="jobSpecFilter" class="select-input">
          <option value="all">${t("allSpecialties")}</option>
          ${SPECIALTY_KEYS.map((k) => `<option value="${k}" ${prevSpec === k ? "selected" : ""}>${t(k)}</option>`).join("")}
        </select>
        <input type="text" id="jobSearchInput" class="input" style="margin-bottom:0" placeholder="${t("searchJobsPlaceholder")}" value="${escapeHtml(prevQ)}" />
      </div>
    ` : ""}
    <div id="jobsListArea"></div>
  `;

  tab.querySelectorAll("[data-jtab]").forEach((btn) => btn.addEventListener("click", () => { s.jobsSubTab = btn.dataset.jtab; renderJobsTab(); }));
  document.getElementById("btnPostAfaqJob")?.addEventListener("click", () => openPostJobModal("afaq"));
  document.getElementById("btnCompanyManpower")?.addEventListener("click", openManpowerModal);
  document.getElementById("btnPostSeeker")?.addEventListener("click", () => {
    if (!state.user) { core().showToast(t("loginToApply")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
    openPostJobModal("seeker");
  });

  const searchInp = document.getElementById("jobSearchInput");
  const specSel = document.getElementById("jobSpecFilter");
  const onFilter = () => renderJobsListContent(searchInp?.value || "", specSel?.value || "all");
  searchInp?.addEventListener("input", onFilter);
  specSel?.addEventListener("change", onFilter);
  renderJobsListContent(prevQ, prevSpec);
}

function renderJobsListContent(searchQ = "", specFilter = "all") {
  const listEl = document.getElementById("jobsListArea");
  if (!listEl) return;
  const { state, t, escapeHtml, getLocalizedText } = core();
  const q = (searchQ || "").trim().toLowerCase();

  if (s.jobsSubTab === "ats") {
    const combined = [...s.jobs.filter((j) => j.category === "afaq" && (isSuperAdmin() || j.posterId === state.user?.uid)), ...s.agencyPosts.filter((p) => isSuperAdmin() || p.posterId === state.user?.uid)];
    if (!combined.length) { listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`; return; }
    listEl.innerHTML = combined.map((item) => `<div class="job-card"><div class="job-title">${escapeHtml(getLocalizedText(item.title))}</div><div class="job-tags"><span class="job-tag">${escapeHtml(t(item.specialty || "specOther"))}</span><span class="job-tag">📍 ${escapeHtml(getLocalizedText(item.country))}</span></div><div class="actions-row"><button class="btn-primary btn-sm btn-open-ats" data-id="${item.id}">${t("viewApplicants")}</button></div></div>`).join("");
    listEl.querySelectorAll(".btn-open-ats").forEach((btn) => btn.addEventListener("click", () => { const found = combined.find((x) => x.id === btn.dataset.id); if (found) openAtsModal(found); }));
    return;
  }

  if (s.jobsSubTab === "afaq") {
    const allAfaq = [...s.jobs.filter((j) => j.category === "afaq"), ...SEED_AFAQ_JOBS];
    const filtered = allAfaq.filter((j) => (specFilter === "all" || j.specialty === specFilter) && [j.title?.ar, j.title?.en, j.country?.ar, j.country?.en, j.requirements?.ar, j.requirements?.en, t(j.specialty || "specOther")].filter(Boolean).join(" ").toLowerCase().includes(q));
    if (!filtered.length) { listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`; return; }
    listEl.innerHTML = filtered.map((job) => {
      const applied = s.appliedJobIds.has(job.id);
      return `<div class="job-card"><div class="job-title">${escapeHtml(getLocalizedText(job.title))}</div><div class="job-company">${escapeHtml(getLocalizedText(job.posterName))} <span class="blue-check">✓</span></div><div class="job-tags"><span class="job-tag afaq-badge">آفاق | Afaq</span><span class="job-tag">${escapeHtml(t(job.specialty || "specOther"))}</span><span class="job-tag">📍 ${escapeHtml(getLocalizedText(job.country))}</span><span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(job.salary))}</span></div><div class="job-desc">${escapeHtml(getLocalizedText(job.requirements))}</div><div class="actions-row">${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-afaq" data-id="${job.id}">${t("applyNow")}</button>`}${isSuperAdmin() && !job.isSeed ? `<button class="btn-danger-outline btn-del-job" data-id="${job.id}">${t("deleteJob")}</button>` : ""}</div></div>`;
    }).join("");
    listEl.querySelectorAll(".btn-apply-afaq").forEach((btn) => btn.addEventListener("click", () => handleApply(btn.dataset.id, "afaq", btn)));
    listEl.querySelectorAll(".btn-del-job").forEach((btn) => btn.addEventListener("click", async () => { if (!confirm(t("confirmDeleteJob"))) return; await deleteDoc(doc(db, "jobs", btn.dataset.id)); core().showToast(t("jobDeleted")); await loadAllData(); }));
    return;
  }

  const allSeekers = [...s.jobs.filter((j) => j.category === "seeker"), ...SEED_SEEKERS];
  const filtered = allSeekers.filter((sk) => {
    if (specFilter !== "all" && sk.specialty !== specFilter) return false;
    const pf = sk.portfolio || {};
    return [sk.title?.ar, sk.title?.en, pf.fullName?.ar, pf.fullName?.en, sk.country?.ar, sk.country?.en, pf.skills?.ar, pf.skills?.en, sk.requirements?.ar, sk.requirements?.en, t(sk.specialty || "specOther")].filter(Boolean).join(" ").toLowerCase().includes(q);
  });

  if (!filtered.length) { listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`; return; }

  listEl.innerHTML = filtered.map((sk, idx) => {
    const pf = sk.portfolio || {};
    const name = escapeHtml(getLocalizedText(pf.fullName) || getLocalizedText(sk.posterName));
    const phone = sk.phone || pf.phone || "";
    const email = sk.email || pf.email || "";
    const prefs = sk.contactPrefs || { whatsapp: true, gmail: Boolean(email), phone: true, chat: true };

    return `
      <div class="job-card">
        <div class="job-card-head">
          <div>
            <div class="job-title">${escapeHtml(getLocalizedText(sk.title))}</div>
            <div class="job-company">👤 ${name}</div>
          </div>
          <button class="btn-outline btn-sm btn-view-sk-cv" data-idx="${idx}">${t("viewCVBtn")}</button>
        </div>
        <div class="job-tags">
          <span class="job-tag">${escapeHtml(t(sk.specialty || "specOther"))}</span>
          <span class="job-tag">📍 ${escapeHtml(getLocalizedText(sk.country))}</span>
          <span class="job-tag salary">⭐ ${escapeHtml(getLocalizedText(sk.salary))}</span>
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(sk.requirements))}</div>
        <div class="contact-actions-bar">
          <button class="btn-contact btn-chat btn-start-chat">💬 ${t("contactChat")}</button>
          ${prefs.whatsapp && phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(phone, `مرحباً ${name} - بخصوص إعلانك على منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
          ${prefs.gmail && email ? `<a class="btn-contact btn-mail" href="mailto:${escapeHtml(email)}">✉️ ${t("contactGmail")}</a>` : ""}
          ${prefs.phone && phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(phone)}">📞 ${escapeHtml(phone)}</a>` : ""}
        </div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll(".btn-view-sk-cv").forEach((btn) => btn.addEventListener("click", () => { const sk = filtered[Number(btn.dataset.idx)]; if (sk?.portfolio) openSingleCVPreview(sk.portfolio, sk.email || ""); }));
  listEl.querySelectorAll(".btn-start-chat").forEach((btn) => btn.addEventListener("click", () => { core().showToast(t("chatStartingSoon")); document.querySelector('[data-tab="chat"]')?.click(); }));
}

function openPostJobModal(mode) {
  const { t, state } = core();
  s.postModalMode = mode;
  const titleKey = mode === "afaq" ? "postAfaqJobBtn" : mode === "agency" ? "postAgencyAdBtn" : "postSeekerBtn";
  document.getElementById("postJobModalTitle").textContent = t(titleKey);
  document.getElementById("lblJobRole").textContent = t("jobRoleLabel");
  document.getElementById("inpJobRole").placeholder = t("searchProfessionsPlaceholder");
  document.getElementById("lblJobSpec").textContent = t("specialtyLabel");
  document.getElementById("inpJobSpec").innerHTML = SPECIALTY_KEYS.map((k) => `<option value="${k}">${t(k)}</option>`).join("");
  document.getElementById("lblJobCountry").textContent = t("countryLabel");
  document.getElementById("lblJobSalary").textContent = mode === "seeker" ? t("experienceYears") : t("salaryLabel");
  document.getElementById("lblJobReqs").textContent = t("requirementsLabel");
  document.getElementById("btnSubmitJob").textContent = t("publishJob");

  const seekerOpts = document.getElementById("seekerContactOpts");
  seekerOpts.classList.toggle("hidden", mode !== "seeker");
  document.getElementById("lblChatAlwaysOn").textContent = t("chatAlwaysOnNote");
  document.getElementById("lblShowWa").textContent = t("showWhatsAppOpt");
  document.getElementById("lblShowMail").textContent = t("showGmailOpt");
  document.getElementById("lblShowPhone").textContent = t("showPhoneOpt");

  document.getElementById("postJobForm").reset();
  if (mode === "seeker" && state.userData?.portfolio) {
    const pf = state.userData.portfolio;
    document.getElementById("inpJobRole").value = core().getLocalizedText(pf.jobTitle);
    document.getElementById("inpJobSpec").value = pf.specialty || "specOther";
    document.getElementById("inpJobCountry").value = core().getLocalizedText(pf.city);
    document.getElementById("inpJobSalary").value = `${pf.experienceYears || 0} ${t("yearsExp")}`;
    document.getElementById("inpJobReqs").value = core().getLocalizedText(pf.bio);
  }
  document.getElementById("postJobModal").classList.remove("hidden");
}

async function handlePostJobSubmit(e) {
  e.preventDefault();
  const { state, t, createBilingualText, showToast } = core();
  const btn = document.getElementById("btnSubmitJob");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const [titleBi, countryBi, salaryBi, reqsBi] = await Promise.all([
      createBilingualText(document.getElementById("inpJobRole").value),
      createBilingualText(document.getElementById("inpJobCountry").value),
      createBilingualText(document.getElementById("inpJobSalary").value),
      createBilingualText(document.getElementById("inpJobReqs").value)
    ]);
    const spec = document.getElementById("inpJobSpec").value;

    if (s.postModalMode === "agency") {
      await addDoc(collection(db, "agency_posts"), {
        agencyId: state.user.uid, posterId: state.user.uid,
        agencyName: state.userData?.companyName || await createBilingualText(state.userData?.name || state.user.email),
        agencyVerified: Boolean(state.userData?.verified),
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } else if (s.postModalMode === "afaq") {
      await addDoc(collection(db, "jobs"), {
        category: "afaq", posterId: state.user.uid,
        posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" }, posterVerified: true,
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } else {
      const pf = state.userData?.portfolio || {
        fullName: await createBilingualText(state.userData?.name || state.user.email),
        jobTitle: titleBi, specialty: spec, experienceYears: 0, city: countryBi,
        phone: state.userData?.portfolio?.phone || "", passportStatus: "valid", bio: reqsBi, skills: { ar: "", en: "" }
      };
      await addDoc(collection(db, "jobs"), {
        category: "seeker", posterId: state.user.uid, posterName: pf.fullName,
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        phone: pf.phone || "", email: state.user.email,
        contactPrefs: {
          chat: true,
          whatsapp: document.getElementById("chkShowWa").checked,
          gmail: document.getElementById("chkShowMail").checked,
          phone: document.getElementById("chkShowPhone").checked
        },
        portfolio: pf, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    }
    document.getElementById("postJobModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = t("publishJob");
  }
}

async function handleApply(itemId, source, btnEl) {
  const { state, t, showToast } = core();
  if (!state.user || !state.userData) { showToast(t("loginToApply")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  const pf = state.userData.portfolio;
  if (!pf || !pf.jobTitle || !pf.phone) { showToast(t("completePortfolioFirst")); document.querySelector('[data-tab="account"]')?.click(); return; }
  const allTargets = source === "agency" ? [...s.agencyPosts, ...SEED_AGENCY_POSTS] : [...s.jobs, ...SEED_AFAQ_JOBS];
  const item = allTargets.find((x) => x.id === itemId);
  if (!item) return;
  btnEl.disabled = true;
  try {
    await setDoc(doc(db, "applications", `${itemId}_${state.user.uid}`), {
      jobId: itemId, source, jobTitle: item.title,
      companyName: item.agencyName || item.posterName || { ar: "منصة آفاق", en: "Afaq" },
      posterId: item.posterId || "afaq-admin", applicantId: state.user.uid, applicantEmail: state.user.email,
      portfolioSnapshot: pf, status: "new", agencyNote: "", createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    showToast(t("applySuccess"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
    btnEl.disabled = false;
  }
}

function renderAccountExtras() {
  const container = document.getElementById("step3AccountExtra");
  if (!container) return;
  const { state, t } = core();
  if (!state.user || !state.userData) { container.innerHTML = ""; return; }

  const showAdmin = isSuperAdmin();
  if (s.accountSubTab === "admin" && !showAdmin) s.accountSubTab = "portfolio";

  container.innerHTML = `
    <div class="sub-tabs" style="margin-top:12px">
      <button class="sub-tab-btn ${s.accountSubTab === "portfolio" ? "active" : ""}" data-acctab="portfolio">${t("accTabPortfolio")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "requests" ? "active" : ""}" data-acctab="requests">${t("accTabRequests")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "wallet" ? "active" : ""}" data-acctab="wallet">${t("accTabWallet")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "verify" ? "active" : ""}" data-acctab="verify">${t("accTabVerify")}</button>
      ${showAdmin ? `<button class="sub-tab-btn ${s.accountSubTab === "admin" ? "active" : ""}" data-acctab="admin">${t("accTabAdmin")}</button>` : ""}
    </div>
    <div id="accountSubContent"></div>
  `;

  container.querySelectorAll("[data-acctab]").forEach((btn) => btn.addEventListener("click", () => { s.accountSubTab = btn.dataset.acctab; renderAccountExtras(); }));

  const body = document.getElementById("accountSubContent");
  if (s.accountSubTab === "portfolio") renderPortfolioSection(body);
  else if (s.accountSubTab === "requests") renderMyRequestsSection(body);
  else if (s.accountSubTab === "wallet") renderWalletSection(body);
  else if (s.accountSubTab === "verify") renderCameraVerifySection(body);
  else if (s.accountSubTab === "admin") renderAdminPanelSection(body);
}

function renderPortfolioSection(body) {
  const { state, t, escapeHtml, getLocalizedText } = core();
  const u = state.userData;
  const p = u.portfolio || {};
  s.tempPhotoBase64 = p.photoBase64 || "";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">${t("portfolioTitle")}</div>
      <p class="muted-sm">${t("portfolioSubtitle")}</p>
      <form id="portfolioForm">
        <div class="form-group">
          <label class="form-label">${t("photoLabel")}</label>
          <div class="photo-upload-row">
            <img id="portfolioAvatarPreview" class="avatar-preview" src="${s.tempPhotoBase64 || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}" alt="Avatar" />
            <input type="file" id="inpPortfolioPhoto" accept="image/*" style="font-size:12px;max-width:100%" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">${t("fullName")}</label>
          <input type="text" id="pfFullName" class="input" required value="${escapeHtml(getLocalizedText(p.fullName) || u.name || "")}" />
        </div>
        <div class="form-group">
          <label class="form-label">${t("jobTitleLabel")}</label>
          <input type="text" id="pfJobTitle" class="input" required placeholder="${t("jobTitlePlaceholder")}" value="${escapeHtml(getLocalizedText(p.jobTitle))}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("specialtyLabel")}</label>
            <select id="pfSpecialty" class="select-input">${SPECIALTY_KEYS.map((k) => `<option value="${k}" ${p.specialty === k ? "selected" : ""}>${t(k)}</option>`).join("")}</select>
          </div>
          <div class="form-group">
            <label class="form-label">${t("experienceYears")}</label>
            <input type="number" id="pfExpYears" class="input" min="0" max="60" value="${escapeHtml(p.experienceYears ?? "")}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("cityLabel")}</label>
            <input type="text" id="pfCity" class="input" placeholder="${t("cityPlaceholder")}" value="${escapeHtml(getLocalizedText(p.city))}" />
          </div>
          <div class="form-group">
            <label class="form-label">${t("phoneLabel")}</label>
            <input type="tel" id="pfPhone" class="input" required placeholder="${t("phonePlaceholder")}" value="${escapeHtml(p.phone || "")}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">${t("passportStatus")}</label>
          <select id="pfPassport" class="select-input">${PASSPORT_STATUSES.map((ps) => `<option value="${ps.value}" ${p.passportStatus === ps.value ? "selected" : ""}>${t(ps.key)}</option>`).join("")}</select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("bioLabel")}</label>
          <textarea id="pfBio" class="textarea" placeholder="${t("bioPlaceholder")}">${escapeHtml(getLocalizedText(p.bio))}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">${t("skillsLabel")}</label>
          <input type="text" id="pfSkills" class="input" placeholder="${t("skillsPlaceholder")}" value="${escapeHtml(getLocalizedText(p.skills))}" />
        </div>
        <div class="actions-row">
          <button type="submit" id="btnSavePortfolio" class="btn-primary full-width">${t("savePortfolio")}</button>
          ${p.jobTitle ? `<button type="button" id="btnPreviewMyCV" class="btn-outline full-width">${t("previewPrintCV")}</button>` : ""}
        </div>
      </form>
    </div>
  `;

  document.getElementById("inpPortfolioPhoto").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempPhotoBase64 = await compressImageFile(file, 240, 280, 0.72);
    document.getElementById("portfolioAvatarPreview").src = s.tempPhotoBase64;
  });

  document.getElementById("portfolioForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSavePortfolio");
    btn.disabled = true;
    btn.textContent = t("translatingSaving");
    try {
      const [fullNameBi, jobTitleBi, cityBi, bioBi, skillsBi] = await Promise.all([
        core().createBilingualText(document.getElementById("pfFullName").value),
        core().createBilingualText(document.getElementById("pfJobTitle").value),
        core().createBilingualText(document.getElementById("pfCity").value),
        core().createBilingualText(document.getElementById("pfBio").value),
        core().createBilingualText(document.getElementById("pfSkills").value)
      ]);
      const portfolio = {
        fullName: fullNameBi, jobTitle: jobTitleBi, specialty: document.getElementById("pfSpecialty").value,
        experienceYears: Number(document.getElementById("pfExpYears").value || 0),
        city: cityBi, phone: document.getElementById("pfPhone").value.trim(), email: state.user.email,
        passportStatus: document.getElementById("pfPassport").value, bio: bioBi, skills: skillsBi,
        photoBase64: s.tempPhotoBase64 || "", updatedAtMs: Date.now()
      };
      await setDoc(doc(db, "users", state.user.uid), { portfolio }, { merge: true });
      state.userData.portfolio = portfolio;
      core().showToast(t("portfolioSaved"));
      renderPortfolioSection(body);
    } catch (err) {
      core().showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = t("savePortfolio");
    }
  });

  document.getElementById("btnPreviewMyCV")?.addEventListener("click", () => openSingleCVPreview(state.userData.portfolio, state.user.email));
}

function getReqStatusBadge(status) {
  const { t } = core();
  const map = {
    new: ["status-new", "statusNew"], pending: ["status-pending", "reqStatusPending"],
    interview: ["status-interview", "statusInterview"], hired: ["status-hired", "statusHired"],
    approved: ["status-approved", "reqStatusApproved"], rejected: ["status-rejected", "reqStatusRejected"]
  };
  const [cls, key] = map[status] || map.pending;
  return `<span class="status-badge ${cls}">${t(key)}</span>`;
}

function renderMyRequestsSection(body) {
  const { t, escapeHtml, getLocalizedText } = core();
  const manpowerReqs = s.myAgencyRequests.filter((r) => r.requestType === "manpower");
  const verifyReqs = s.myAgencyRequests.filter((r) => r.requestType === "office_verify");
  if (!s.myApplications.length && !s.myWalletRequests.length && !s.myAgencyRequests.length) {
    body.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`;
    return;
  }
  body.innerHTML = `
    ${s.myApplications.length ? `<div class="section-card" style="margin-top:0"><div class="section-title">${t("myAppsSection")}</div>${s.myApplications.map((a) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(a.jobTitle))}</div><div class="muted-xs">${t("postedBy")} ${escapeHtml(getLocalizedText(a.companyName))}</div></div>${getReqStatusBadge(a.status)}</div>${a.agencyNote ? `<div class="note-box"><strong>${t("interviewNoteLabel")}</strong> ${escapeHtml(a.agencyNote)}</div>` : ""}</div>`).join("")}</div>` : ""}
    ${s.myWalletRequests.length ? `<div class="section-card"><div class="section-title">${t("myWalletReqsSection")}</div>${s.myWalletRequests.map((w) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${w.requestType === "course_booking" ? escapeHtml(w.courseTitle) : `${w.amountEGP} ${t("egp")} (${escapeHtml(w.method)})`}</div><div class="muted-xs">${escapeHtml(w.reference || "")}</div></div>${getReqStatusBadge(w.status)}</div></div>`).join("")}</div>` : ""}
    ${manpowerReqs.length ? `<div class="section-card"><div class="section-title">${t("myManpowerReqsSection")}</div>${manpowerReqs.map((m) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div><div class="muted-xs">${escapeHtml(m.companyName)}</div></div>${getReqStatusBadge(m.status)}</div></div>`).join("")}</div>` : ""}
    ${verifyReqs.length ? `<div class="section-card"><div class="section-title">${t("myVerifyReqsSection")}</div>${verifyReqs.map((v) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(v.officeName || t("accTabVerify"))}</div><div class="muted-xs">${v.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div></div>${getReqStatusBadge(v.status)}</div></div>`).join("")}</div>` : ""}
  `;
}

function renderWalletSection(body) {
  const { state, t, showToast } = core();
  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="wallet-box"><span>${t("walletBalance")}</span><span class="wallet-amount">${state.userData?.balanceEGP || 0} ${t("egp")}</span></div>
      <div class="section-title">${t("topUpTitle")}</div>
      <form id="topUpForm" style="margin-top:8px">
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("topUpAmount")}</label><input type="number" id="inpTopUpAmount" class="input" min="50" required placeholder="500" /></div>
          <div class="form-group"><label class="form-label">${t("topUpMethod")}</label><select id="inpTopUpMethod" class="select-input"><option value="Vodafone Cash">${t("methodVodafone")}</option><option value="InstaPay">${t("methodInstaPay")}</option><option value="Bank Transfer">${t("methodBank")}</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">${t("topUpRef")}</label><input type="text" id="inpTopUpRef" class="input" required placeholder="010xxxxxxxx / Ref #" /></div>
        <button type="submit" id="btnSendTopUp" class="btn-primary full-width">${t("sendTopUpBtn")}</button>
      </form>
    </div>
  `;
  document.getElementById("topUpForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSendTopUp");
    btn.disabled = true;
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "topup", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: Number(document.getElementById("inpTopUpAmount").value || 0),
        method: document.getElementById("inpTopUpMethod").value, reference: document.getElementById("inpTopUpRef").value.trim(),
        status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      showToast(t("topUpSent"));
      document.getElementById("topUpForm").reset();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });
}

function renderCameraVerifySection(body) {
  const { state, t, escapeHtml, showToast } = core();
  const docsConfig = [
    { key: "idCard", title: t("docIdCard"), fieldLabel: t("extractedIdNumber") },
    { key: "cr", title: t("docCommercialReg"), fieldLabel: t("extractedCrNumber"), hasExpiry: true },
    { key: "tax", title: t("docTaxCard"), fieldLabel: t("extractedTaxNumber") },
    { key: "license", title: t("docLaborLicense"), fieldLabel: t("extractedLicenseNumber") }
  ];

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">📷 ${t("verifyTitle")}</div>
      <p class="muted-sm">${t("verifyDesc")}</p>
      <div class="form-group"><label class="form-label">${t("reqCompanyName")}</label><input type="text" id="inpVerifyOfficeName" class="input" value="${escapeHtml(state.userData?.name || "")}" /></div>
      ${docsConfig.map((d) => {
        const cur = s.verifyDocs[d.key];
        return `
          <div class="doc-capture-box">
            <div class="doc-capture-head"><strong style="font-size:13px;color:var(--navy)">${d.title}</strong><label class="btn-camera">${t("captureByCameraBtn")}<input type="file" accept="image/*" capture="environment" class="hidden cam-file-input" data-dockey="${d.key}" /></label></div>
            <div id="ocrStatus-${d.key}" class="ocr-status">${cur.img ? t("ocrDone") : ""}</div>
            ${cur.img ? `<img src="${cur.img}" class="doc-preview-img" alt="${d.key}" />` : ""}
            <div class="form-group" style="margin-bottom:4px"><label class="form-label">${d.fieldLabel}</label><input type="text" class="input ocr-val-input" style="margin-bottom:0" data-dockey="${d.key}" value="${escapeHtml(cur.val)}" /></div>
            ${cur.ocrNum ? `<div class="ocr-original-hint">${t("ocrOriginalLabel")} <b>${escapeHtml(cur.ocrNum)}</b></div>` : ""}
            <div id="ocrWarn-${d.key}" class="ocr-edit-alert ${cur.edited ? "" : "hidden"}">${t("ocrEditedWarn")}</div>
            ${d.hasExpiry ? `<div class="form-group" style="margin-top:8px;margin-bottom:0"><label class="form-label">${t("extractedCrExpiry")}</label><input type="date" id="inpVerifyCrExpiry" class="input" style="margin-bottom:0" value="${escapeHtml(cur.expiry || "")}" /></div>` : ""}
          </div>
        `;
      }).join("")}
      <button id="btnSubmitVerifyDocs" class="btn-primary full-width">${t("submitVerifyBtn")}</button>
    </div>
  `;

  body.querySelectorAll(".cam-file-input").forEach((inp) => {
    inp.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const key = inp.dataset.dockey;
      document.getElementById(`ocrStatus-${key}`).textContent = t("ocrScanning");
      try {
        const compressed = await compressImageFile(file, 720, 720, 0.7);
        s.verifyDocs[key].img = compressed;
        let detectedNum = "", rawText = "";
        try {
          const Tesseract = await loadTesseract();
          const res = await Tesseract.recognize(compressed, "ara+eng");
          rawText = (res?.data?.text || "").trim().slice(0, 250);
          detectedNum = extractMainNumber(rawText);
        } catch (_) {}
        s.verifyDocs[key].ocrRaw = rawText;
        s.verifyDocs[key].ocrNum = detectedNum;
        s.verifyDocs[key].val = detectedNum;
        s.verifyDocs[key].edited = false;
        renderCameraVerifySection(body);
      } catch (err) { showToast(err.message); }
    });
  });

  body.querySelectorAll(".ocr-val-input").forEach((inp) => {
    inp.addEventListener("input", () => {
      const key = inp.dataset.dockey;
      const val = inp.value.trim();
      s.verifyDocs[key].val = val;
      const isEdited = Boolean(s.verifyDocs[key].ocrNum) && val !== s.verifyDocs[key].ocrNum;
      s.verifyDocs[key].edited = isEdited;
      document.getElementById(`ocrWarn-${key}`)?.classList.toggle("hidden", !isEdited);
    });
  });

  document.getElementById("inpVerifyCrExpiry")?.addEventListener("change", (e) => { s.verifyDocs.cr.expiry = e.target.value; });

  document.getElementById("btnSubmitVerifyDocs").addEventListener("click", async () => {
    if (!s.verifyDocs.idCard.img && !s.verifyDocs.cr.img) { showToast(t("captureRequiredErr")); return; }
    const btn = document.getElementById("btnSubmitVerifyDocs");
    btn.disabled = true;
    try {
      const hasManualEdits = Object.values(s.verifyDocs).some((d) => d.edited);
      await addDoc(collection(db, "agency_requests"), {
        requestType: "office_verify", userId: state.user.uid, userEmail: state.user.email,
        officeName: document.getElementById("inpVerifyOfficeName").value.trim() || state.userData?.name || "",
        requestedRole: state.userData?.role === "service" ? "service" : "agency",
        docs: s.verifyDocs, crExpiry: s.verifyDocs.cr.expiry || "", hasManualEdits,
        status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      showToast(t("verifyReqSent"));
      await loadAllData();
      s.accountSubTab = "requests";
      renderAccountExtras();
    } catch (err) { showToast(err.message); btn.disabled = false; }
  });
}

function renderAdminPanelSection(body) {
  const { t, escapeHtml, showToast } = core();
  body.innerHTML = `
    <div class="sub-tabs" style="margin-top:0">
      <button class="sub-tab-btn ${s.adminSubTab === "verify" ? "active" : ""}" data-admtab="verify">${t("adminTabVerifyReqs")} (${s.adminVerifyReqs.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "wallet" ? "active" : ""}" data-admtab="wallet">${t("adminTabWalletReqs")} (${s.adminWalletReqs.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "manpower" ? "active" : ""}" data-admtab="manpower">${t("adminTabManpowerReqs")} (${s.adminManpowerReqs.length})</button>
    </div>
    <div id="adminSubContent"></div>
  `;
  body.querySelectorAll("[data-admtab]").forEach((btn) => btn.addEventListener("click", () => { s.adminSubTab = btn.dataset.admtab; renderAdminPanelSection(body); }));
  const sub = document.getElementById("adminSubContent");

  if (s.adminSubTab === "verify") {
    if (!s.adminVerifyReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminVerifyReqs.map((r) => {
      const entries = Object.entries(r.docs || {}).filter(([, d]) => d?.img || d?.val);
      return `<div class="admin-audit-card"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(r.officeName)}</div><div class="muted-xs">${escapeHtml(r.userEmail)}</div></div>${getReqStatusBadge(r.status)}</div><div class="${r.hasManualEdits ? "admin-audit-warn" : "admin-audit-ok"}">${r.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div><div class="audit-thumbs-grid">${entries.map(([k, d]) => `<div class="audit-thumb">${d.img ? `<img src="${d.img}" onclick="window.open('${d.img}')" alt="${k}" />` : ""}<span>${k.toUpperCase()}: ${escapeHtml(d.val || "-")}</span></div>`).join("")}</div>${r.status === "pending" ? `<div class="actions-row"><button class="btn-success btn-adm-approve-ver" data-id="${r.id}">${t("adminApproveBtn")}</button><button class="btn-danger-outline btn-adm-reject-ver" data-id="${r.id}">${t("adminRejectBtn")}</button></div>` : ""}</div>`;
    }).join("");
    sub.querySelectorAll(".btn-adm-approve-ver").forEach((btn) => btn.addEventListener("click", async () => {
      const req = s.adminVerifyReqs.find((x) => x.id === btn.dataset.id);
      if (!req) return;
      await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
      await setDoc(doc(db, "users", req.userId), { role: req.requestedRole || "agency", verified: true, companyName: await core().createBilingualText(req.officeName), commercialRegisterExpiry: req.crExpiry || null }, { merge: true });
      showToast(t("reqStatusApproved"));
      await loadAllData();
    }));
    sub.querySelectorAll(".btn-adm-reject-ver").forEach((btn) => btn.addEventListener("click", async () => { await updateDoc(doc(db, "agency_requests", btn.dataset.id), { status: "rejected" }); showToast(t("reqStatusRejected")); await loadAllData(); }));
    return;
  }

  if (s.adminSubTab === "wallet") {
    if (!s.adminWalletReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminWalletReqs.map((w) => `<div class="admin-audit-card"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(w.userName || w.userEmail)} — ${w.amountEGP} ${t("egp")}</div><div class="muted-xs">${escapeHtml(w.method)} • ${escapeHtml(w.reference)}</div></div>${getReqStatusBadge(w.status)}</div>${w.status === "pending" ? `<div class="actions-row"><button class="btn-success btn-adm-approve-wal" data-id="${w.id}">${t("adminApproveBtn")}</button><button class="btn-danger-outline btn-adm-reject-wal" data-id="${w.id}">${t("adminRejectBtn")}</button></div>` : ""}</div>`).join("");
    sub.querySelectorAll(".btn-adm-approve-wal").forEach((btn) => btn.addEventListener("click", async () => {
      const w = s.adminWalletReqs.find((x) => x.id === btn.dataset.id);
      if (!w) return;
      await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved" });
      if (w.requestType === "topup") {
        const uSnap = await getDoc(doc(db, "users", w.userId));
        await updateDoc(doc(db, "users", w.userId), { balanceEGP: Number(uSnap.data()?.balanceEGP || 0) + Number(w.amountEGP || 0) });
      }
      showToast(t("reqStatusApproved"));
      await loadAllData();
    }));
    sub.querySelectorAll(".btn-adm-reject-wal").forEach((btn) => btn.addEventListener("click", async () => { await updateDoc(doc(db, "wallet_requests", btn.dataset.id), { status: "rejected" }); showToast(t("reqStatusRejected")); await loadAllData(); }));
    return;
  }

  if (!s.adminManpowerReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
  sub.innerHTML = s.adminManpowerReqs.map((m) => `<div class="admin-audit-card"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div><div class="muted-xs">${escapeHtml(m.companyName)} • 📞 ${escapeHtml(m.phone)}</div></div>${getReqStatusBadge(m.status)}</div><div class="job-desc">${escapeHtml(m.details)}</div><div class="contact-actions-bar"><a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(m.phone)}">💬 ${t("contactWhatsApp")}</a><a class="btn-contact btn-call" href="tel:${escapeHtml(m.phone)}">📞 ${escapeHtml(m.phone)}</a></div></div>`).join("");
}

async function openAtsModal(job) {
  const { t, getLocalizedText } = core();
  s.currentAtsJob = job;
  document.getElementById("atsModalTitle").textContent = `${t("viewApplicants")} — ${getLocalizedText(job.title)}`;
  document.getElementById("btnBulkPrintCVs").textContent = t("bulkPrintCVs");
  document.getElementById("btnExportExcel").textContent = t("exportExcel");
  document.getElementById("atsApplicantsList").innerHTML = `<p class="muted-sm">...</p>`;
  document.getElementById("atsModal").classList.remove("hidden");
  try {
    const snap = await getDocs(query(collection(db, "applications"), where("jobId", "==", job.id)));
    s.currentAtsApplicants = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    renderAtsApplicants();
  } catch (err) { document.getElementById("atsApplicantsList").innerHTML = `<p class="error-msg">${err.message}</p>`; }
}

function renderAtsApplicants() {
  const listEl = document.getElementById("atsApplicantsList");
  const { t, escapeHtml, getLocalizedText } = core();
  const apps = s.currentAtsApplicants;
  if (!apps.length) { listEl.innerHTML = `<p class="muted-sm">${t("noApplicantsYet")}</p>`; return; }
  listEl.innerHTML = apps.map((app, idx) => {
    const pf = app.portfolioSnapshot || {};
    return `<div class="applicant-card"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(pf.fullName))}</div><div class="muted-xs">${escapeHtml(getLocalizedText(pf.jobTitle))} • ${pf.experienceYears || 0} ${t("yearsExp")}</div><div class="muted-xs">📞 ${escapeHtml(pf.phone || "")} • ${escapeHtml(app.applicantEmail || "")}</div></div>${getReqStatusBadge(app.status)}</div><div class="actions-row"><button class="btn-outline btn-sm btn-view-app-cv" data-idx="${idx}">${t("viewCVBtn")}</button></div><div class="applicant-controls"><select class="select-input app-status-select" data-app-id="${app.id}"><option value="new" ${app.status === "new" ? "selected" : ""}>${t("statusNew")}</option><option value="interview" ${app.status === "interview" ? "selected" : ""}>${t("statusInterview")}</option><option value="hired" ${app.status === "hired" ? "selected" : ""}>${t("statusHired")}</option><option value="rejected" ${app.status === "rejected" ? "selected" : ""}>${t("statusRejected")}</option></select><input type="text" class="input app-note-input" style="margin-bottom:0" data-app-id="${app.id}" placeholder="${t("interviewNotePlaceholder")}" value="${escapeHtml(app.agencyNote || "")}" /><button class="btn-primary btn-sm btn-save-app-status" data-app-id="${app.id}">${t("updateStatus")}</button></div></div>`;
  }).join("");
  listEl.querySelectorAll(".btn-view-app-cv").forEach((btn) => btn.addEventListener("click", () => { const app = apps[Number(btn.dataset.idx)]; if (app?.portfolioSnapshot) openSingleCVPreview(app.portfolioSnapshot, app.applicantEmail); }));
  listEl.querySelectorAll(".btn-save-app-status").forEach((btn) => btn.addEventListener("click", async () => {
    const appId = btn.dataset.appId;
    const newStatus = listEl.querySelector(`.app-status-select[data-app-id="${appId}"]`).value;
    const note = listEl.querySelector(`.app-note-input[data-app-id="${appId}"]`).value.trim();
    await updateDoc(doc(db, "applications", appId), { status: newStatus, agencyNote: note });
    const app = apps.find((a) => a.id === appId);
    if (app) { app.status = newStatus; app.agencyNote = note; }
    core().showToast(t("statusUpdated"));
    renderAtsApplicants();
  }));
}

function handleBulkPrintCVs() {
  const { t, showToast } = core();
  if (!s.currentAtsApplicants.length) return showToast(t("noApplicantsYet"));
  document.getElementById("printContainer").innerHTML = s.currentAtsApplicants.map((app, i) => `<div class="${i < s.currentAtsApplicants.length - 1 ? "cv-page-break" : ""}">${buildCVHtml(app.portfolioSnapshot || {}, app.applicantEmail)}</div>`).join("");
  window.print();
}

function handleExportExcel() {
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

async function loadAllData() {
  renderHomeTab();
  renderAgenciesTab();
  renderJobsTab();
  renderAccountExtras();

  try {
    const [homeSnap, agPagesSnap, agPostsSnap, jobsSnap] = await Promise.all([
      getDocs(collection(db, "home_posts")),
      getDocs(collection(db, "agency_pages")),
      getDocs(collection(db, "agency_posts")),
      getDocs(collection(db, "jobs"))
    ]);
    s.homePosts = homeSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.agencyPages = agPagesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    s.agencyPosts = agPostsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.jobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (_) {}

  const user = core().state.user;
  s.myApplications = []; s.appliedJobIds = new Set();
  s.myWalletRequests = []; s.myAgencyRequests = [];
  s.adminVerifyReqs = []; s.adminWalletReqs = []; s.adminManpowerReqs = [];

  if (user) {
    try {
      const [appSnap, walSnap, agReqSnap] = await Promise.all([
        getDocs(query(collection(db, "applications"), where("applicantId", "==", user.uid))),
        getDocs(query(collection(db, "wallet_requests"), where("userId", "==", user.uid))),
        getDocs(query(collection(db, "agency_requests"), where("userId", "==", user.uid)))
      ]);
      s.myApplications = appSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myApplications.forEach((a) => s.appliedJobIds.add(a.jobId));
      s.myWalletRequests = walSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myAgencyRequests = agReqSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    } catch (_) {}

    if (isSuperAdmin()) {
      try {
        const [allAgReqs, allWalReqs] = await Promise.all([
          getDocs(collection(db, "agency_requests")),
          getDocs(collection(db, "wallet_requests"))
        ]);
        const agList = allAgReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        s.adminVerifyReqs = agList.filter((x) => x.requestType === "office_verify");
        s.adminManpowerReqs = agList.filter((x) => x.requestType === "manpower");
        s.adminWalletReqs = allWalReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      } catch (_) {}
    }
  }

  renderHomeTab();
  renderAgenciesTab();
  renderJobsTab();
  renderAccountExtras();
}

export function initStep3() {
  if (!s.initialized) {
    injectElements();
    s.initialized = true;
  }
  loadAllData();
}

export function refreshStep3Language() {
  renderHomeTab();
  renderAgenciesTab();
  renderJobsTab();
  renderAccountExtras();
}

window.AfaqStep3 = { init: initStep3, refreshLanguage: refreshStep3Language, reload: loadAllData };
