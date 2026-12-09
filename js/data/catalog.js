/* ===== Afaq Global Catalog (v29): 28 Sectors • 715+ Bilingual Professions • 840 Seekers • 25 Closed Afaq Jobs • 40 Foreign Companies (Unregistered) • 105 Egypt Agencies (Unregistered) • 40 Trainers • 50 Past Courses ===== */

import { EXTRA_PROFESSIONS_BY_SECTOR, EXTRA_SPECIALTY_KEYS } from "./world-professions.js?v=31";
import { EXTRA2_PROFESSIONS_BY_SECTOR } from "./world-professions-2.js?v=31";

export const SPECIALTY_KEYS = [
  "specConstruction", "specEngineering", "specMedical", "specAccounting",
  "specEducation", "specIT", "specHospitality", "specSales",
  "specDriving", "specTech", "specAgriculture", "specSafety",
  "specOilGas", "specAviation", "specLaw", "specMedia",
  "specDesign", "specManufacturing", "specTelecom", "specRealEstate",
  "specBanking", "specBeauty", "specSports", "specDomestic",
  "specTranslation", "specScience", "specPublic", "specOther"
];

export const DEFAULT_TRANSFER_SETTINGS = {
  currencySymbol: "ج.م",
  officesFreeMode: true,
  subscriptionsFreeNow: true,
  featuredPrice7d: 100,
  featuredPrice30d: 250,
  featuredPrice7EGP: 100,
  featuredPrice30EGP: 250,
  courseDepositEGP: 100,
  trainerDepositEGP: 100,
  courseCommissionPct: 15,
  hardcopyCertPriceEGP: 300,
  paymobEnabled: false,
  paymobApplePayEnabled: true,
  paymobGooglePayEnabled: true,
  paymobPaymentLink: "",
  paymobWorkerUrl: "",
  paymobIframeUrl: "",
  paymobNote: "الدفع الإلكتروني الفوري عبر Paymob (فيزا / ماستركارد / Apple Pay / Google Pay / محافظ إلكترونية)",
  ewallet: "",
  ewalletName: "",
  instapay: "",
  instapayLink: "",
  instapayName: "",
  instapayBankName: "",
  bankName: "",
  bank: "",
  bankAccountNo: "",
  bankIban: "",
  bankAccountName: "",
  supportEmail: "",
  facebookUrl: "",
  showDemoCatalog: true
};

// ===== 1. الكتالوج الشامل للمهن والتخصصات العالمية والعربية والمصرية (715+ مهنة مقسمة على 28 قطاع) =====
export const PROFESSIONS_BY_SECTOR = {
  specConstruction: [
    ["مشرف تنفيذ ومقاولات","Site Execution Supervisor"],["مراقب تشطيبات وديكور","Finishing Foreman"],["مساح أراضي ومواقع","Land Surveyor"],["مراقب خرسانة وصب","Concrete Foreman"],["فورمان نجارة مسلحة","Formwork Foreman"],
    ["فورمان حدادة مسلحة","Steel Fixing Foreman"],["نجار مسلح","Shuttering Carpenter"],["حداد مسلح","Steel Fixer"],["فني محارة وبياض","Plasterer"],["فني دهانات ونقاشة","Painter & Decorator"],
    ["فني سيراميك وبورسلين","Ceramic & Porcelain Setter"],["فني رخام وجرانيت","Marble & Granite Installer"],["فني جبس بورد وأسقف معلقة","Gypsum Board Technician"],["فني ألوميتال وزجاج سيكوريت","Aluminum & Glass Technician"],["فني عزل مائي وحراري","Waterproofing Technician"],
    ["بناء ومعماري طوب","Mason / Bricklayer"],["فني سقالات وشدات معدنية","Scaffolding Technician"],["فني تركيب واجهات كلادينج","Cladding & Curtain Wall Tech"],["فني أرضيات إيبوكسي وهليكوبتر","Epoxy & Power Trowel Tech"],["فني أرضيات باركيه وHDF","Parquet & HDF Installer"],
    ["فني تركيب انترلوك وبردورات","Interlock & Curbstone Installer"],["مقاول باطن عظم وتشطيبات","Subcontractor (Core & Finishing)"],["أمين مخزن موقع مقاولات","Site Storekeeper"],["مراقب طرق وأسفلت","Road & Asphalt Foreman"],["فني حفر وآبار وخوازيق","Piling & Drilling Tech"],
    ["فني صيانة مباني شاملة","Building Maintenance Tech"],["عامل بناء ومساعد فني","Construction Helper"]
  ],
  specEngineering: [
    ["مهندس مدني موقع","Civil Site Engineer"],["مهندس مدني إنشائي وتصميم","Structural Design Engineer"],["مهندس معماري","Architect"],["مهندس تصميم داخلي وديكور","Interior Architect"],["مهندس كهرباء قوى","Electrical Power Engineer"],
    ["مهندس ميكانيكا وتكييف HVAC","Mechanical HVAC Engineer"],["مهندس ميكانيكا حريق وصحي MEP","MEP Fire & Plumbing Engineer"],["مهندس مكتب فني","Technical Office Engineer"],["مهندس حصر كميات وعقود QS","Quantity Surveyor (QS)"],["مهندس تخطيط ومشاريع بريمافيرا","Planning Engineer (Primavera)"],
    ["مهندس طرق وكباري وأنفاق","Roads, Bridges & Tunnels Engineer"],["مهندس BIM وريفيت","BIM / Revit Coordinator"],["مهندس صناعي وإنتاج","Industrial & Production Engineer"],["مهندس طاقة شمسية ومتجددة","Solar & Renewable Energy Engineer"],["مهندس ميكاترونكس وأتمتة","Mechatronics & Automation Engineer"],
    ["مهندس مساحة وجيوماتكس","Geomatics & Survey Engineer"],["مهندس تربة وأساسات جيوتقني","Geotechnical Engineer"],["مهندس مياه وصرف وبنية تحتية","Infrastructure & Water Engineer"],["مهندس تسعير ومناقصات","Tendering & Estimation Engineer"],["مهندس ضبط جودة مدني QA/QC","Civil QA/QC Engineer"],
    ["مهندس ضبط جودة كهرباء وميكانيكا","MEP QA/QC Engineer"],["مهندس تقييم عقاري وهندسي","Engineering Valuation Specialist"],["مهندس كيميائي عمليات","Chemical Process Engineer"],["مهندس طبي أجهزة مستشفيات","Biomedical Engineer"],["رسام هندسي أوتوكاد","AutoCAD Draftsman"],
    ["مهندس تطوير حضري وتخطيط عمراني","Urban Planning Engineer"],["مدير مشاريع هندسية","Engineering Project Director"]
  ],
  specMedical: [
    ["طبيب عام وممارس","General Practitioner"],["طبيب باطنة وطوارئ","Internal Medicine & ER Doctor"],["طبيب جراحة عامة","General Surgeon"],["طبيب أطفال وحديثي ولادة","Pediatrician & Neonatologist"],["طبيب نساء وتوليد","OB/GYN Specialist"],
    ["طبيب عظام ومفاصل","Orthopedic Surgeon"],["طبيب قلب وأوعية دموية","Cardiologist"],["طبيب جلدية وتجميل وليزر","Dermatologist & Laser Specialist"],["طبيب عيون وجراحة شبكية","Ophthalmologist"],["طبيب تخدير وعناية مركزة","Anesthesiologist / ICU Doctor"],
    ["طبيب أسنان عام وتجميل","General & Cosmetic Dentist"],["طبيب تقويم وجراحة فم وأسنان","Orthodontist & Oral Surgeon"],["طبيب أنف وأذن وحنجرة","ENT Specialist"],["طبيب مخ وأعصاب","Neurologist"],["طبيب مسالك بولية","Urologist"],
    ["طبيب أشعة تشخيصية","Radiologist"],["طبيب نفسي وعلاج سلوكي","Psychiatrist"],["طبيب أورام وأمراض دم","Oncologist"],["صيدلي إكلينيكي وصيدليات","Clinical & Retail Pharmacist"],["أخصائي تمريض عام وعناية","Registered Nurse (RN / ICU)"],
    ["ممرض طوارئ وعمليات","ER & Operating Room Nurse"],["قابلة وتمريض ولادة","Midwife / Maternity Nurse"],["فني أشعة رنين ومقطعية","MRI / CT Radiology Tech"],["أخصائي تحاليل طبية","Medical Lab Technologist"],["فني أسنان وتركيبات","Dental Lab Technician"],
    ["مسعف وطوارئ طبية","Paramedic / EMT"],["أخصائي تغذية علاجية","Clinical Nutritionist"],["أخصائي نطق وتخاطب","Speech Pathologist"],["أخصائي نفسي إكلينيكي","Clinical Psychologist"],["أخصائي تعقيم ومكافحة عدوى","Infection Control Specialist"]
  ],
  specAccounting: [
    ["محاسب عام","General Accountant"],["محاسب مالي أول","Senior Financial Accountant"],["محاسب تكاليف ومصانع","Cost Accountant"],["محاسب مخازن ومشتريات","Inventory & Payables Accountant"],["محاسب عملاء وتحصيل","Accounts Receivable Accountant"],
    ["محاسب مقاولات ومستخلصات","Contracting & Billing Accountant"],["محاسب ضرائب وزكاة","Tax & Zakat Accountant"],["مراجع حسابات داخلي وخارجي","Internal & External Auditor"],["مدير حسابات","Chief Accountant"],["مدير مالي CFO","Finance Director / CFO"],
    ["محلل مالي وميزانيات FP&A","Financial Analyst (FP&A)"],["محاسب رواتب وأجور","Payroll Specialist"],["محاسب أنظمة ERP / SAP / Odoo","ERP Financial Accountant"],["أخصائي موارد بشرية HR","HR Specialist"],["أخصائي توظيف واستقطاب كفاءات","Talent Acquisition Specialist"],
    ["مدير موارد بشرية","HR Manager"],["مدير شؤون إدارية وموظفين","Administration & Personnel Manager"],["مدير تشغيل وعمليات COO","Operations Manager"],["مدير مشاريع PMP","Certified Project Manager (PMP)"],["مدير مكتب وسكرتارية تنفيذية","Office Manager & Executive Secretary"],
    ["مدخل بيانات ومنسق إداري","Data Entry & Admin Coordinator"],["أمين خزينة وصندوق","Cashier / Treasury Officer"],["أخصائي تطوير تنظيمي OD","Organizational Development Specialist"],["أخصائي تخطيط استراتيجي","Strategic Planning Specialist"],["مساعد إداري","Administrative Assistant"]
  ],
  specEducation: [
    ["معلم لغة إنجليزية","English Language Teacher"],["معلم لغة عربية","Arabic Language Teacher"],["معلم رياضيات Math","Mathematics Teacher"],["معلم فيزياء","Physics Teacher"],["معلم كيمياء","Chemistry Teacher"],
    ["معلم أحياء وعلوم","Biology & Science Teacher"],["معلم حاسب آلي وبرمجة","Computer Science Teacher"],["معلم رياض أطفال ومونتيسوري","KG & Montessori Teacher"],["معلم تأسيس صفوف أولية","Primary Foundation Teacher"],["معلم لغة فرنسية","French Teacher"],
    ["معلم لغة ألمانية","German Teacher"],["معلم دراسات اجتماعية وتاريخ","Social Studies & History Teacher"],["معلم تربية فنية وموسيقية","Art & Music Teacher"],["معلم تربية بدنية","Physical Education Teacher"],["أخصائي تربية خاصة وصعوبات تعلم","Special Education Specialist"],
    ["أخصائي تخاطب وتعديل سلوك","Behavior & Speech Therapist"],["محفظ قرآن وتربية إسلامية","Quran & Islamic Studies Teacher"],["معلم مدارس دولية IG / SAT / IB","International Curriculum Teacher (IG/IB)"],["محاضر وأستاذ جامعي","University Professor / Lecturer"],["معيد وباحث أكاديمي","Teaching Assistant & Researcher"],
    ["مدير ومشرف مدرسة","School Principal / Supervisor"],["مرشد طلابي وتربوي","Student & Academic Counselor"],["مدرب مهارات وتنمية بشرية","Soft Skills Trainer"],["مصمم مناهج وحقائب تدريبية","Curriculum & Instructional Designer"],["مدرب لغة إنجليزية IELTS/TOEFL","IELTS / TOEFL Instructor"]
  ],
  specIT: [
    ["مطور مواقع Full-Stack","Full-Stack Web Developer"],["مطور واجهات Front-End","Front-End Developer (React/Vue)"],["مطور خوادم Back-End","Back-End Developer (Node/Python/PHP)"],["مطور تطبيقات موبايل Flutter","Flutter Mobile Developer"],["مطور تطبيقات iOS / Android","Native iOS / Android Developer"],
    ["مهندس ذكاء اصطناعي وتعلم آلي","AI & Machine Learning Engineer"],["مهندس بيانات Big Data","Data Engineer"],["عالم ومحلل بيانات","Data Scientist / Analyst"],["مهندس أمن سيبراني وحماية","Cybersecurity Engineer"],["مختبر اختراق Ethical Hacker","Penetration Tester"],
    ["مهندس سحابة وDevOps","Cloud & DevOps Engineer (AWS/GCP)"],["مهندس شبكات وسيرفرات","Network & Systems Engineer"],["أخصائي دعم فني IT Helpdesk","IT Support & Helpdesk Specialist"],["مهندس اختبار جودة برمجيات QA","QA & Automation Tester"],["مصمم تجربة وواجهة مستخدم UI/UX","UI/UX Product Designer"],
    ["مدير منتج رقمي Product Manager","Digital Product Manager"],["سكرم ماستر Agile","Scrum Master / Agile Coach"],["مطور ألعاب إلكترونية Unity/Unreal","Game Developer"],["مطور بلوك تشين وWeb3","Blockchain Developer"],["مطور أنظمة ERP / SAP / Odoo","ERP Technical Developer"],
    ["مطور ووردبريس ومتاجر إلكترونية","WordPress & Shopify Developer"],["مهندس قواعد بيانات DBA","Database Administrator (DBA)"],["مهندس أنظمة مدمجة Embedded","Embedded Systems Engineer"],["أخصائي أتمتة RPA","RPA Automation Specialist"],["مهندس معمارية برمجيات","Software Architect"]
  ],
  specHospitality: [
    ["شيف عمومي تنفيذي","Executive Chef"],["شيف مطبخ شرقي ومشاوي","Oriental & Grill Chef"],["شيف مطبخ غربي وإيطالي","Western & Italian Chef"],["شيف حلواني ومخبوزات","Pastry & Bakery Chef"],["شيف بيتزا ومعجنات","Pizza & Dough Chef"],
    ["شيف سوشي ومطبخ آسيوي","Sushi & Asian Cuisine Chef"],["مساعد شيف وتجهيزات","Commis / Line Cook"],["باريستا قهوة مختصة","Specialty Coffee Barista"],["عصائر ومشروبات (بارمان)","Juice & Mocktail Maker"],["مقدم طعام (ويتر / كابتن صالة)","Waiter / Floor Captain"],
    ["موظف استقبال فنادق Front Desk","Hotel Front Desk Receptionist"],["مدير مطعم وكافيه","Restaurant & Cafe Manager"],["مدير أغذية ومشروبات F&B","Food & Beverage Manager"],["مدير فندق ومنتجع","Hotel / Resort Manager"],["مشرف إشراف داخلي فنادق","Housekeeping Supervisor"],
    ["موظف نظافة وغرف فنادق","Hotel Room Attendant"],["مرشد سياحي متعدد اللغات","Multilingual Tour Guide"],["موظف حجوزات طيران أماديوس","Travel & Amadeus Ticketing Agent"],["منسق برامج سياحة دينية وحج وعمرة","Hajj & Umrah Coordinator"],["مسؤول حجوزات فنادق وسياحة داخلية","Tourism & Hotel Reservations Agent"],
    ["مضيف ومستقبل ضيوف Host","Restaurant Host / Hostess"],["كاشير مطاعم وفنادق","Hospitality Cashier"],["مشرف تموين وكيترنج وحفلات","Catering & Banquet Supervisor"],["أخصائي سلامة غذاء فنادق HACCP","Hotel Food Safety Officer (HACCP)"],["منظم رحلات سفاري وسياحة بحرية","Safari & Marine Tour Coordinator"]
  ],
  specSales: [
    ["مندوب مبيعات خارجية وتوزيع","Outdoor & Van Sales Rep"],["موظف مبيعات معارض وتجزئة","Retail Showroom Sales"],["مدير مبيعات وتطوير أعمال","Sales & Business Development Manager"],["مشرف مبيعات مناطق","Area Sales Supervisor"],["مندوب دعاية طبية وأدوية","Medical Sales Representative"],
    ["مبيعات شركات B2B","B2B Corporate Sales Executive"],["مبيعات عبر الهاتف Telesales","Telesales Representative"],["مسؤول حسابات كبار العملاء KAM","Key Account Manager"],["مدير تسويق إلكتروني ورقمي","Digital Marketing Manager"],["ميديا باير وإعلانات ممولة","Performance Media Buyer"],
    ["أخصائي تحسين محركات بحث SEO","SEO Specialist"],["مدير سوشيال ميديا ومحتوى","Social Media Manager"],["مودريشن ورد على العملاء","Social Media Moderator"],["ممثل خدمة عملاء وكول سنتر","Customer Service / Call Center"],["قائد فريق كول سنتر","Call Center Team Leader"],
    ["أخصائي تجارة إلكترونية ومتاجر","E-Commerce Operations Specialist"],["منسق عروض وبضائع Merchandiser","Retail Merchandiser"],["أخصائي أبحاث سوق وتسويق","Market Research Analyst"],["أخصائي نمو وتسويق Growth","Growth Marketer"],["مدير فروع تجارية وسلاسل","Retail Branch Manager"],
    ["مبيعات سيارات ومعارض","Automotive Sales Consultant"],["أخصائي علاقات وتجربة عملاء CX","Customer Experience Specialist"],["مسوق بالعمولة ومبيعات أونلاين","Affiliate & Online Sales Specialist"],["أخصائي تسويق علامات تجارية","Brand Manager"],["منسق تسويق ميداني وفعاليات","Field Marketing Coordinator"]
  ],
  specDriving: [
    ["سائق نقل ثقيل وتريلا (أولى)","Heavy Truck & Trailer Driver"],["سائق شاحنة ومقطورة دولي","International Truck Driver"],["سائق رخصة ثانية ومهنية","Commercial Light Truck Driver"],["سائق خاص وعائلي وتنفيذي","Private & Executive Driver"],["سائق باص وسياحة ومواصلات","Bus & Coach Driver"],
    ["سائق حافلة مدرسية","School Bus Driver"],["سائق كلارك ورافعة شوكية","Forklift Operator"],["سائق ونش برجي","Tower Crane Operator"],["سائق ونش موبايل كرين","Mobile Crane Operator"],["مشغل حفار وجاك هامر","Excavator Operator"],
    ["مشغل لودر وجريدر وبلدوزر","Loader, Grader & Bulldozer Operator"],["مشغل بوب كات وهراس","Bobcat & Roller Operator"],["مشغل مضخة خرسانة وخلاطة","Concrete Pump & Mixer Driver"],["مندوب توصيل طلبات (موتوسيكل)","Motorcycle Delivery Courier"],["مندوب توصيل وشحن (فان / سيارة)","Van & Parcel Delivery Driver"],
    ["سائق إسعاف وطوارئ","Ambulance Driver"],["مشرف حركة وأسطول سيارات","Fleet & Transport Supervisor"],["منسق عمليات نقل وتوزيع","Dispatch & Routing Coordinator"],["فاحص ومفتش مركبات","Vehicle Fleet Inspector"],["سائق نقل مواد بترولية وخطرة","Hazmat Tanker Driver"]
  ],
  specTech: [
    ["فني تكييف مركزي وتشيلر VRF","Central HVAC & Chiller Tech"],["فني تكييف سبليت وتبريد","Split AC & Refrigeration Tech"],["كهربائي سلسيون ومباني","Building Electrician"],["كهربائي لوحات تحكم وPLC","Industrial Control & PLC Tech"],["فني لف مواتير ومحولات","Motor Rewinding Technician"],
    ["فني سباكة وصحية وحريق","Plumber & Firefighting Pipefitter"],["ميكانيكي سيارات بنزين وحديثة","Automotive Mechanic"],["ميكانيكي ديزل وشاحنات ومعدات","Heavy Diesel & Equipment Mechanic"],["كهربائي وفحص كمبيوتر سيارات","Auto Electrician & Diagnostics"],["فني سمكرة ودهان سيارات","Auto Body & Paint Technician"],
    ["فني عفشة وزوايا وإطارات","Suspension & Tire Technician"],["فني لحام 6G وأرجون وكهرباء","Certified 6G / TIG / MIG Welder"],["حداد كريتال ومشغولات معدنية","Metal & Steel Fabricator"],["فني خراطة ومعادن CNC","CNC Machinist & Turner"],["نجار أثاث وموبيليا ومطابخ","Furniture & Kitchen Carpenter"],
    ["فني أسترجي ودهان أخشاب","Wood Painter & Polisher"],["فني تنجيد أثاث ومفروشات","Upholstery Technician"],["فني مصاعد وسلالم كهربائية","Elevator & Escalator Technician"],["فني صيانة أجهزة منزلية وغسالات","Home Appliances Repair Tech"],["فني صيانة موبايلات وهاردوير","Mobile Phone Repair Tech"],
    ["فني صيانة كمبيوتر ولابتوب وطابعات","PC, Laptop & Printer Tech"],["فني مولدات كهرباء ديزل","Diesel Generator Technician"],["فني تركيب وصيانة طاقة شمسية","Solar Panels Installation Tech"],["فني صيانة ماكينات قهوة ومطاعم","Kitchen & Espresso Machine Tech"],["فني غاز طبيعي وتمديدات","Natural Gas Piping Tech"],
    ["فني زجاج ومرايا وبراويز","Glass & Mirror Tech"],["فني مفاتيح وأقفال إلكترونية","Locksmith & Smart Lock Tech"],["فني مضخات مياه وغواطس","Water Pump Technician"]
  ],
  specAgriculture: [
    ["مهندس زراعي لاندسكيب وحدائق","Landscape Agricultural Engineer"],["مهندس صوبات وزراعة محمية","Greenhouse Production Engineer"],["مهندس محاصيل وإنتاج نباتي","Agronomist / Crop Engineer"],["مهندس بستنة وفواكه ونخيل","Horticulture & Palm Engineer"],["مهندس وقاية نبات ومبيدات","Plant Protection & Pest Engineer"],
    ["مهندس تربة وتسميد وري","Soil, Fertilization & Irrigation Eng"],["مهندس تصنيع غذائي وألبان","Food Processing & Dairy Engineer"],["أخصائي سلامة وجودة أغذية ISO 22000","Food Safety & ISO 22000 Specialist"],["مهندس إنتاج حيواني ومزارع","Animal Production Engineer"],["طبيب بيطري خيول وماشية","Large Animal & Equine Veterinarian"],
    ["طبيب بيطري دواجن وأسماك","Poultry & Aquaculture Veterinarian"],["طبيب بيطري حيوانات أليفة","Small Animal Veterinarian"],["مشرف مزارع دواجن وتسمين","Poultry Farm Supervisor"],["مشرف مزارع ألبان وحلابات","Dairy Farm Supervisor"],["مشرف مزارع سمكية واستزراع","Aquaculture Farm Supervisor"],
    ["مهندس ميكنة وجرارات زراعية","Agricultural Machinery Engineer"],["فني شبكات ري حديث وتنقيط","Modern Irrigation Systems Tech"],["فني مشاتل وتطعيم أشجار","Nursery & Grafting Technician"],["بستاني وتنسيق حدائق وملاعب","Gardener & Turf Specialist"],["نحال وإنتاج عسل","Beekeeper & Apiary Specialist"],
    ["أخصائي زراعة عضوية وهيدروبونيك","Organic & Hydroponic Specialist"],["مهندس مبيعات مبيدات وبذور وأسمدة","Agri-Inputs Sales Engineer"],["مراقب تصدير ومحطات تعبئة فواكه","Packhouse & Agri-Export Inspector"],["مهندس غابات وتشجير","Forestry & Afforestation Engineer"]
  ],
  specSafety: [
    ["مدير سلامة وصحة مهنية HSE","HSE Manager (NEBOSH / OSHA)"],["مشرف وأخصائي سلامة مهنية","HSE Safety Officer"],["مراقب سلامة إنشاءات وطرق","Construction Safety Inspector"],["فني إطفاء وسلامة حرائق","Firefighting & Fire Safety Tech"],["مراقب جودة شامل QA/QC","Quality Assurance / Control Inspector"],
    ["أخصائي أنظمة جودة ISO 9001","ISO Quality Systems Specialist"],["مدير مخازن ومستودعات","Warehouse & Stores Manager"],["مشرف وأمين مخزن","Warehouse Supervisor / Storekeeper"],["مدير سلاسل إمداد ولوجستيات","Supply Chain & Logistics Manager"],["أخصائي مشتريات محلية ودولية","Local & International Procurement"],
    ["مخلص جمركي وشحن دولي","Customs Clearance Broker"],["منسق استيراد وتصدير","Import & Export Coordinator"],["مدير أمن وحراسة منشآت","Security Operations Manager"],["مشرف وفرد أمن إداري","Security Supervisor / Guard"],["مشغل غرفة مراقبة وكاميرات CCTV","CCTV Control Room Operator"],
    ["أخصائي استمرارية أعمال ومخاطر","Risk & Business Continuity Specialist"],["مخطط إنتاج ومخزون","Inventory & Demand Planner"],["أخصائي صحة بيئية واستدامة","Environmental & Sustainability Officer"],["منسق نقل وبضائع ولوجستيات","Logistics Operations Coordinator"],["فاحص ومراقب مطابقة بضائع","Cargo & Pre-Shipment Inspector"]
  ],
  specOilGas: [
    ["مهندس بترول وإنتاج","Petroleum Production Engineer"],["مهندس حفر آبار بترول","Drilling Engineer"],["مهندس مكامن نفط وغاز","Reservoir Engineer"],["مهندس تكرير وبتروكيماويات","Refining & Petrochemical Engineer"],["جيولوجي بترول واستكشاف","Exploration Geologist"],
    ["مهندس تعدين ومناجم ومحاجر","Mining & Quarrying Engineer"],["مهندس خطوط أنابيب بترول","Pipelines Integrity Engineer"],["فني تشغيل منصات حفر (رِج)","Rig & Drilling Floor Operator"],["فني أجهزة قياس وتحكم دقيق","Instrumentation & Control Tech"],["مهندس محطات كهرباء وتوربينات","Power Plant & Turbine Engineer"],
    ["مهندس غاز طبيعي وإسالة LNG","Natural Gas & LNG Engineer"],["فني فحص غير إتلافي NDT","NDT Inspection Technician"],["فني لحام أنابيب بترول معتمد","API Pipeline Welder"],["مفتش طلاء وعزل بترول BGAS/NACE","Coating Inspector (NACE/BGAS)"],["مهندس طاقة رياح وكهرومائية","Wind & Hydro Power Engineer"],
    ["مشغل محطات معالجة نفط وغاز","Oil & Gas Process Operator"],["مهندس تآكل وحماية كاثودية","Corrosion & Cathodic Protection Eng"],["مهندس تفتيش معدات ضغط API","API Equipment Inspector"],["مخطط صيانة مصافي ومحطات","Shutdown & Turnaround Planner"],["مسؤول سلامة بترول وحقول","Oilfield HSE Advisor"]
  ],
  specAviation: [
    ["طيار تجاري وكابتن طائرة","Commercial Airline Pilot"],["مساعد طيار","First Officer / Co-Pilot"],["مهندس صيانة هياكل ومحركات طائرات","Aircraft Maintenance Engineer (B1)"],["مهندس إلكترونيات طيران Avionics","Avionics Engineer (B2)"],["مراقب حركة جوية","Air Traffic Controller"],
    ["مرحّل جوي Flight Dispatcher","Flight Dispatcher"],["مضيف ومضيفة طيران","Cabin Crew / Flight Attendant"],["موظف خدمات أرضية ومطارات","Airport Ground Operations Agent"],["منسق شحن جوي وبضائع","Air Cargo Operations Coordinator"],["ضابط أمن مطارات وطيران","Aviation Security Officer"],
    ["قبطان وضابط بحري سفن","Ship Captain / Marine Deck Officer"],["مهندس بحري سفن ومحركات","Marine Chief / Second Engineer"],["فني كهرباء وميكانيكا سفن","Marine Electrical / Mechanical Tech"],["بحار وطاقم سطح سفن","Able Seaman / Deck Crew"],["مشرف عمليات موانئ وحاويات","Port & Container Terminal Supervisor"],
    ["مشغل أوناش موانئ عملاقة","Port Gantry Crane Operator"],["مرشد سفن وملاحة بحرية","Marine Pilot"],["منسق شحن بحري وتوكيلات ملاحية","Shipping & Maritime Agency Coord"],["مهندس بناء وإصلاح سفن","Naval Architect & Shipbuilding Eng"],["غواص تجاري وفحص بحري","Commercial Offshore Diver"]
  ],
  specLaw: [
    ["مستشار قانوني شركات وعقود","Corporate Legal Counsel"],["محامي تقاضي ومنازعات","Litigation Lawyer"],["محامي تجاري واستثمار","Commercial & Investment Lawyer"],["محامي عقارات ومقاولات FIDIC","Real Estate & FIDIC Contracts Lawyer"],["محامي عمالي وقانون عمل","Labor & Employment Lawyer"],
    ["محامي ملكية فكرية وبراءات","IP & Trademark Attorney"],["محكم تجاري دولي","International Commercial Arbitrator"],["أخصائي امتثال وحوكمة ومكافحة غسل أموال","Compliance & AML Officer"],["باحث ومساعد قانوني Paralegal","Legal Researcher / Paralegal"],["معقب وعلاقات حكومية PRO","Government Relations Officer (PRO)"],
    ["أخصائي شؤون قانونية وتراخيص","Licensing & Legal Affairs Specialist"],["كاتب عقود وموثّق معاملات","Contracts Drafter & Notary Asst"],["محامي بحري وتأمين دولي","Maritime & Insurance Lawyer"],["محامي جرائم إلكترونية وخصوصية","Cyber Law & Data Privacy Counsel"],["محامي ضرائب ومنازعات مالية","Tax Litigation Lawyer"],
    ["مسؤول علاقات عمالية ونقابية","Employee Relations Specialist"],["مدير إدارة قانونية","Head of Legal Department"],["محامي شؤون هجرة وتأشيرات","Immigration Legal Consultant"],["أخصائي مناقصات وعقود حكومية","Public Procurement Legal Specialist"],["محامي بنوك وتمويل","Banking & Finance Lawyer"]
  ],
  specMedia: [
    ["صحفي ومحرر أخبار","Journalist & News Editor"],["مذيع ومقدم برامج تلفزيونية","TV Presenter & Anchor"],["معلق صوتي Voice-Over","Voice-Over Artist"],["مصور فوتوغرافي محترف","Professional Photographer"],["مصور فيديو وسينما Videographer","Videographer & Cinematographer"],
    ["مصور درون جوي Drone","Licensed Drone Operator"],["مونتير فيديو وبرامج Premiere/DaVinci","Video Editor"],["مصمم موشن جرافيك After Effects","Motion Graphics Designer"],["مخرج إعلانات وأفلام وميديا","Film & Commercial Director"],["منتج ومعد برامج ومحتوى","Producer & Content Creator"],
    ["مهندس صوت وإذاعة وبودكاست","Audio & Podcast Sound Engineer"],["مهندس إضاءة واستوديو","Studio Lighting Technician"],["مهندس بث مباشر ونقل تلفزيوني","Broadcast & Live Streaming Engineer"],["مدير قنوات يوتيوب ومنصات رقمية","YouTube & Channel Manager"],["أخصائي علاقات عامة وإعلام PR","Public Relations & Media Specialist"],
    ["كاتب سيناريو وحوار","Scriptwriter & Screenwriter"],["مصمم مؤثرات بصرية VFX","VFX Compositor"],["محرر صور وتعديل ألوان","Photo Retoucher & Colorist"],["مراسل ميداني ورياضي","Field & Sports Correspondent"],["مدير إنتاج إعلامي","Media Production Manager"]
  ],
  specDesign: [
    ["مصمم جرافيك وهوية بصرية","Graphic & Brand Designer"],["مدير فني Art Director","Art Director"],["مصمم إعلانات وسوشيال ميديا","Social Media Visual Designer"],["مصمم ثلاثي الأبعاد 3D Max/Blender","3D Artist & Visualizer"],["مصمم رسوم متحركة 2D/3D","2D / 3D Animator"],
    ["مصمم ديكور ومعارض ومؤتمرات","Exhibition & Event Booth Designer"],["مصمم منتجات صناعية وتغليف","Industrial & Packaging Designer"],["مصمم مطبوعات وكتب ومجلات","Editorial & Print Designer"],["خطاط ومصمم تايبوجرافي عربي","Arabic Calligrapher & Typographer"],["رسام رقمي وإلستريتور","Digital Illustrator & Concept Artist"],
    ["مصمم أزياء وملابس","Fashion Designer"],["مصمم باترون وتفصيل أزياء","Pattern Maker & Cutter"],["ترزي وخياط محترف","Master Tailor / Dressmaker"],["مصمم مجوهرات وحلي","Jewelry Designer"],["مصمم أثاث ومطابخ","Furniture & Kitchen Designer"],
    ["مصمم حدائق وديكور خارجي","Exterior & Landscape Designer"],["مصمم مسرح وإضاءة استعراضية","Stage & Set Designer"],["فنان تشكيلي وجداريات","Fine Artist & Muralist"],["مصمم واجهات محلات وعلامات","Retail & Signage Designer"],["مصمم عروض تقديمية إنفوجرافيك","Presentation & Infographic Designer"]
  ],
  specManufacturing: [
    ["مدير مصنع وإنتاج","Factory & Plant Manager"],["مهندس إنتاج وتخطيط تصنيع","Production & Planning Engineer"],["مهندس صيانة مصانع وخطوط","Plant Maintenance Engineer"],["مشرف خط إنتاج ومصنع","Production Line Supervisor"],["فني تشغيل ماكينات CNC وليزر","CNC & Laser Machine Operator"],
    ["فني حقن وبثق بلاستيك","Plastic Injection & Extrusion Tech"],["فني تصنيع وتشغيل معادن","Metal Fabrication Operator"],["مشرف مصانع ملابس ونسيج","Garment & Textile Line Supervisor"],["فني صيانة ماكينات خياطة صناعية","Industrial Sewing Machine Tech"],["فني طباعة أوفست وفليكسو وتغليف","Offset / Flexo Printing & Packaging Tech"],
    ["فني تصنيع أغذية ومشروبات","Food & Beverage Production Tech"],["فني تصنيع أدوية ومستحضرات","Pharmaceutical Production Tech"],["فني تعبئة وتغليف آلي","Automated Filling & Packaging Tech"],["مراقب جودة إنتاج ومصانع","Manufacturing QC Inspector"],["فني تشكيل زجاج وسيراميك","Glass & Ceramics Production Tech"],
    ["فني مصانع ورق وكرتون","Paper & Corrugated Box Tech"],["فني مصانع دهانات وكيماويات","Paints & Chemicals Plant Operator"],["فني مصانع أسمنت وحديد وصلب","Cement & Steel Plant Technician"],["مهندس تحسين عمليات Lean Six Sigma","Lean Six Sigma Engineer"],["عامل إنتاج وتجهيز مصانع","Factory Production Worker"]
  ],
  specTelecom: [
    ["مهندس اتصالات وشبكات 4G/5G","Telecom 4G/5G RF Engineer"],["مهندس أبراج ومحطات إرسال","BTS & Telecom Site Engineer"],["فني ألياف ضوئية ولحام فايبر","Fiber Optic Splicing Technician"],["فني شبكات إنترنت وراوترات","ISP & Network Cabling Tech"],["فني كاميرات مراقبة وتيار خفيف","CCTV & Low Current Technician"],
    ["فني أنظمة إنذار حريق وسرقة","Fire & Intrusion Alarm Tech"],["فني سنترالات وشبكات صوتية VoIP","PBX & VoIP Systems Tech"],["فني أنظمة منازل ذكية Smart Home","Smart Home & BMS Technician"],["مهندس إلكترونيات وإنترنت الأشياء IoT","Electronics & IoT Engineer"],["فني لحام وصيانة بوردات إلكترونية","PCB & Micro-Soldering Tech"],
    ["مهندس أقمار صناعية وبث فضائي","Satellite Communications Engineer"],["فني أنظمة دخول وحضور Access Control","Access Control & Biometrics Tech"],["فني شبكات صوتيات ومؤتمرات AV","Audio-Visual (AV) Systems Tech"],["مهندس أمن شبكات وسيسكو CCNP","Cisco Network Security Engineer"],["فني تركيب وصيانة ماكينات ATM/POS","ATM & POS Hardware Technician"],
    ["مهندس تخطيط شبكات اتصالات","Telecom Network Planning Eng"],["فني كابلات أرضية واتصالات","Underground Telecom Cable Tech"],["مشغل مركز مراقبة شبكات NOC","NOC Monitoring Engineer"],["فني أطباق وإشارات استقبال","Satellite Dish & MATV Tech"],["مهندس تصميم دوائر إلكترونية","Hardware Circuit Design Engineer"]
  ],
  specRealEstate: [
    ["مستشار مبيعات عقارية","Real Estate Sales Consultant"],["وسيط وسمسار عقاري","Real Estate Broker"],["مدير مبيعات تطوير عقاري","Real Estate Sales Director"],["مدير إدارة أملاك ومرافق FM","Facilities Manager (FM)"],["مشرف تشغيل وصيانة كمبوند ومول","Mall & Compound Operations Sup"],
    ["مثمن ومقيم عقاري معتمد","Certified Real Estate Appraiser"],["أخصائي تأجير عقاري تجاري وسكني","Leasing Specialist"],["منسق عقود وتسجيل عقاري","Real Estate Contracts & Conveyancing"],["محلل استثمار ودراسات جدوى عقارية","Real Estate Investment Analyst"],["مدير تسويق عقاري","Real Estate Marketing Manager"],
    ["مسؤول تسليم وحدات وخدمة ملاك","Unit Handover & HOA Officer"],["مشرف مجمعات سكنية وفنادق شقق","Property Community Manager"],["أخصائي تطوير أراضي ومشاريع","Land & Project Development Officer"],["مسؤول علاقات مستثمرين عقاريين","Real Estate Investor Relations"],["مسؤول متابعة أقساط وتحصيل عقاري","Real Estate Collections Officer"],
    ["مشرف نظافة وصيانة مرافق","Soft & Hard FM Supervisor"],["منسق مبيعات معارض عقارية","Real Estate Expo Coordinator"],["مدير أصول عقارية","Real Estate Asset Manager"],["مستشار استثمار عقاري دولي","International Property Advisor"],["أخصائي تصاريح بناء وتراخيص","Building Permits Coordinator"]
  ],
  specBanking: [
    ["موظف بنك وخدمة عملاء بنكية","Bank Teller & Customer Service"],["محلل ائتمان وقروض شركات","Corporate Credit Analyst"],["مسؤول تمويل أفراد وقروض","Retail Banking & Loans Officer"],["مدير فرع بنك","Bank Branch Manager"],["محلل استثمار وأسواق مال وبورصة","Investment & Equity Analyst"],
    ["وسيط تداول أوراق مالية","Stock & Securities Broker"],["أخصائي إدارة ثروات ومحافظ","Wealth & Portfolio Manager"],["أخصائي تمويل إسلامي ومرابحة","Islamic Banking Specialist"],["أخصائي خزينة وصرف أجنبي","Treasury & FX Dealer"],["أخصائي مدفوعات إلكترونية FinTech","FinTech & Digital Payments Specialist"],
    ["أخصائي مكافحة غسل أموال ومخاطر بنكية","Banking Risk & AML Analyst"],["وسيط ومستشار تأمين طبي وعام","Medical & General Insurance Broker"],["مكتتب ومقيّم مخاطر تأمين","Insurance Underwriter"],["أخصائي تعويضات ومطالبات تأمين","Insurance Claims Adjuster"],["خبير اكتواري تأمين","Actuarial Analyst"],
    ["أخصائي تمويل متناهي الصغر","Microfinance Officer"],["أخصائي تمويل عقاري وتأجير تمويلي","Mortgage & Leasing Specialist"],["مسؤول عمليات بنكية واعتمادات مستندية","Trade Finance & LC Specialist"],["مراجع داخلي بنوك","Bank Internal Auditor"],["مستشار مالي شخصي وضرائب","Personal Financial Advisor"]
  ],
  specBeauty: [
    ["حلاق رجالي محترف","Master Men's Barber"],["مصففة وكوافيرة شعر نسائي","Women's Hairstylist"],["خبيرة صبغة وعلاج شعر","Hair Colorist & Treatment Specialist"],["خبيرة تجميل ومكياج عرائس","Bridal & Pro Makeup Artist"],["أخصائية عناية بالبشرة وتنظيف","Esthetician & Skincare Specialist"],
    ["فنية ليزر وإزالة شعر","Laser Hair Removal Technician"],["أخصائية أظافر ومنيكير وبديكير","Nail Technician (Manicure/Pedicure)"],["أخصائية رموش وحواجب","Lash & Brow Artist"],["أخصائي وأخصائية مساج وسبا","Massage & Spa Therapist"],["أخصائي حمام مغربي وعناية جسم","Moroccan Bath & Body Care Specialist"],
    ["مدير صالون تجميل وسبا","Salon & Spa Manager"],["استقبال وحجوزات صالونات وسبا","Salon & Spa Receptionist"],["مستشار عطور ومستحضرات تجميل","Fragrance & Cosmetics Advisor"],["خبيرة حناء ونقش","Henna Artist"],["أخصائي تركيب شعر وبواريك","Hair Extensions & Wig Specialist"],
    ["مصمم عطور وتركيبات طبيعية","Perfumer & Natural Formulator"],["خبير تصنيع صابون وزيوت طبيعية","Natural Soap & Oils Formulator"],["مدربة تجميل ومكياج","Beauty & Makeup Trainer"],["مصفف شعر سينمائي وإعلانات","Film & TV Hair & Makeup Artist"],["أخصائية عناية قدم طبية","Medical Pedicure Specialist"]
  ],
  specSports: [
    ["أخصائي علاج طبيعي وتأهيل","Physiotherapist & Rehab Specialist"],["أخصائي إصابات ملاعب وتأهيل رياضي","Sports Injury & Rehab Specialist"],["مدرب لياقة بدنية وجيم شخصي","Personal Fitness Trainer (PT)"],["مدرب كروس فيت وتمارين وظيفية","CrossFit & Functional Coach"],["مدرب سباحة ومنقذ مائي","Swimming Coach & Certified Lifeguard"],
    ["مدرب كرة قدم","Football / Soccer Coach"],["مدرب كرة سلة / طائرة / يد","Basketball / Volleyball / Handball Coach"],["مدرب فنون قتالية وملاكمة وكاراتيه","Martial Arts & Boxing Coach"],["مدرب تنس وبادل وإسكواش","Tennis, Padel & Squash Coach"],["مدرب جمباز وبيلاتس ويوجا","Gymnastics, Pilates & Yoga Instructor"],
    ["أخصائي تغذية رياضية","Sports Nutritionist"],["مدير نادي رياضي وصالة جيم","Gym & Sports Club Manager"],["حكم ومنظم بطولات رياضية","Sports Referee & Tournament Coord"],["مدرب فروسية وركوب خيل","Equestrian & Horse Riding Coach"],["مدرب غوص وألعاب مائية","PADI Scuba Diving Instructor"],
    ["مدرب لياقة أطفال ومدارس","Youth Athletics Coach"],["محلل أداء رياضي","Sports Performance Analyst"],["مدلك رياضي","Sports Massage Therapist"],["مسؤول مبيعات واشتراكات أندية","Fitness Club Membership Advisor"],["مدير ملاعب ومنشآت رياضية","Sports Facility Manager"]
  ],
  specDomestic: [
    ["مربية أطفال (ناني)","Childcare Nanny"],["جليسة ومرافقة كبار سن","Elderly Caregiver / Companion"],["ممرضة رعاية منزلية","Home Care Nurse"],["مدبرة منزل وخدمات ضيافة","Housekeeper & Home Manager"],["طباخ / طباخة منزلية","Private Home Cook"],
    ["مساعد رعاية ذوي احتياجات خاصة","Special Needs Care Assistant"],["مدير قصر أو فيلا سكنية","Estate / Villa Butler & Manager"],["عامل نظافة مباني ومكاتب","Office & Commercial Cleaner"],["فني غسيل سجاد ومفروشات","Carpet & Sofa Cleaning Tech"],["فني تنظيف واجهات زجاجية","High-Rise Glass Cleaning Tech"],
    ["فني مكافحة حشرات وقوارض","Pest Control Technician"],["فني صيانة وتنظيف مسابح","Swimming Pool Maintenance Tech"],["فني مغاسل ودراي كلين وكي","Laundry & Dry Cleaning Tech"],["سائق وعامل خدمات أسرية","Family Driver & Errands"],["حارس عقار وبواب أمني","Building Caretaker & Concierge"],
    ["مساعد تنسيق وتنظيم منازل","Home Organization Specialist"],["مربي ومعتني بالحيوانات الأليفة","Pet Sitter & Groomer"],["خياطة وتعديل ملابس منزلية","Home Seamstress"],["منسق خدمات ضيافة ومجالس","Majlis & Hospitality Steward"],["مشرف شركات نظافة وخدمات","Cleaning Services Supervisor"]
  ],
  specTranslation: [
    ["مترجم قانوني ومعتمد","Certified Legal Translator"],["مترجم فوري مؤتمرات","Simultaneous Conference Interpreter"],["مترجم طبي وعلمي","Medical & Scientific Translator"],["مترجم تقني وهندسي","Technical & Engineering Translator"],["مترجم مالي وتجاري","Financial & Business Translator"],
    ["مترجم أفلام وترجمة شاشة Subtitling","Subtitling & Dubbing Translator"],["مترجم فرنسي / ألماني / إسباني","French / German / Spanish Translator"],["مترجم صيني / روسي / تركي","Chinese / Russian / Turkish Translator"],["كاتب محتوى تسويقي Copywriter","Marketing Copywriter"],["كاتب محتوى SEO ومقالات","SEO Content Writer"],
    ["كاتب تقني وأدلة مستخدم","Technical Writer"],["مدقق ومصحح لغوي عربي وإنجليزي","Arabic & English Proofreader"],["محرر كتب ومحتوى نشر","Book & Publishing Editor"],["أخصائي توطين تطبيقات ومواقع L10n","Software Localization Specialist"],["كاتب مقترحات ومنح ومناقصات","Grant & Proposal Writer"],
    ["كاتب سيرة ذاتية وملفات مهنية","Resume & LinkedIn Writer"],["مترجم لغة إشارة","Sign Language Interpreter"],["باحث محتوى وتلخيص تقارير","Research & Report Writer"],["مترجم إيطالي / ياباني / كوري","Italian / Japanese / Korean Translator"],["مدير مشاريع ترجمة","Translation Project Manager"]
  ],
  specScience: [
    ["كيميائي معامل ومصانع","Industrial / Analytical Chemist"],["أخصائي ميكروبيولوجي وأحياء دقيقة","Microbiologist"],["أخصائي كيمياء حيوية وجينات","Biochemist & Geneticist"],["أخصائي تحلية ومعالجة مياه","Water Treatment & Desalination Spec"],["فني مختبر تربة وخرسانة وأسفلت","Soil, Concrete & Asphalt Lab Tech"],
    ["باحث علمي وتطوير R&D","R&D Research Scientist"],["أخصائي جودة ومختبرات أغذية","Food Lab & Quality Analyst"],["أخصائي بيئة وتقييم أثر بيئي","Environmental Impact Specialist"],["فيزيائي ومختبرات معايرة","Calibration & Metrology Specialist"],["فني مختبرات كيميائية وصيدلانية","Chemical & Pharma Lab Technician"],
    ["أخصائي نظم معلومات جغرافية GIS","GIS & Remote Sensing Specialist"],["أخصائي أرصاد جوية ومناخ","Meteorologist & Climate Analyst"],["أخصائي طاقة نووية وإشعاعية","Nuclear & Radiation Safety Spec"],["أخصائي علوم بحار وبيئة مائية","Marine Biologist"],["إحصائي ومحلل بيانات بحثية","Statistician & Research Analyst"],
    ["أخصائي مواد وبوليمرات","Materials & Polymer Scientist"],["مهندس وراثة وتقنية حيوية","Biotechnology Specialist"],["أخصائي علم حشرات وآفات","Entomologist"],["أخصائي جيوكيمياء ومعادن","Geochemist"],["مشرف مختبرات جامعية ومدرسية","Academic Laboratory Supervisor"]
  ],
  specPublic: [
    ["منسق مشاريع تنموية وإنسانية NGO","NGO & Humanitarian Coordinator"],["مدير برامج ومنح دولية","Grants & Programs Manager"],["أخصائي متابعة وتقييم M&E","Monitoring & Evaluation (M&E) Spec"],["أخصائي خدمة اجتماعية ومجتمعية","Social Worker & Community Officer"],["منظم مؤتمرات وفعاليات ومعارض","Events & Conferences Planner"],
    ["أخصائي بروتوكول ومراسم","Protocol & VIP Relations Officer"],["أخصائي علاقات دولية ودبلوماسية","International Relations Specialist"],["أخصائي تطوير أعمال وريادة","Entrepreneurship & Incubator Advisor"],["أمين مكتبة وأرشفة وتوثيق","Librarian & Archiving Specialist"],["أخصائي إحصاء وتعداد ومسوحات","Survey & Field Data Specialist"],
    ["منسق متطوعين ومبادرات شبابية","Volunteer & Youth Coordinator"],["أخصائي جمع تبرعات وشراكات CSR","Fundraising & CSR Specialist"],["مدير جمعية أو مؤسسة أهلية","Non-Profit Executive Director"],["أخصائي إدارة أزمات وكوارث","Crisis & Disaster Management Spec"],["أخصائي تدريب مهني وتأهيل عمالة","Vocational Training Coordinator"],
    ["مستشار سياسات عامة واقتصادية","Public Policy & Economic Advisor"],["منسق شؤون إدارية وحكومية","Public Administration Coordinator"],["أخصائي تنمية مستدامة ESG","ESG & Sustainability Consultant"],["مسؤول علاقات مؤسسية","Institutional Relations Officer"],["منسق خدمات مجتمعية وثقافية","Cultural & Community Programs Coord"]
  ],
  specOther: [
    ["فني بصريات ونظارات طبية","Optician & Eyewear Specialist"],["صائغ ومصمم وخبير ذهب ومجوهرات","Goldsmith & Jewelry Appraiser"],["فني ساعات وميكانيكا دقيقة","Watchmaker & Horologist"],["حرفي جلود وأحذية وحقائب","Leathercraft & Footwear Artisan"],["صانع فخار وخزف وحرف يدوية","Pottery & Handicraft Artisan"],
    ["منسق زهور وتغليف هدايا","Florist & Event Bouquet Designer"],["خطاط ورسام لافتات","Sign Painter & Calligrapher"],["فني طباعة تيشيرتات وسبليميشن","Screen & Sublimation Print Tech"],["فني تركيب ستائر ومفروشات","Curtains & Blinds Installer"],["صاحب عمل حر Freelancer","Independent Freelancer"],
    ["مؤهل بكالوريوس / ليسانس","Bachelor's Degree"],["مؤهل ماجستير / دكتوراه","Master's / PhD Degree"],["مؤهل دبلوم فني صناعي","Industrial Technical Diploma"],["مؤهل دبلوم تجارة / زراعة / فندقي","Commercial / Agri / Hotel Diploma"],["مؤهل معهد فني فوق متوسط","Higher Technical Institute"],
    ["ثانوية عامة / أزهرية","High School Diploma"],["بدون مؤهل عالٍ (خبرة عملية)","Vocational / Practical Experience"]
  ]
};

// مصفوفة مسطحة متوافقة مع كل شاشات البحث والـ CV ([ar, en, specKey])
// v31: دمج كتالوج المهن العالمي الموسّع (قطاعات جديدة + مهن إضافية) مع منع التكرار
for (const [specKey, list] of [...Object.entries(EXTRA_PROFESSIONS_BY_SECTOR), ...Object.entries(EXTRA2_PROFESSIONS_BY_SECTOR)]) {
  const existing = PROFESSIONS_BY_SECTOR[specKey] || (PROFESSIONS_BY_SECTOR[specKey] = []);
  const seen = new Set(existing.map(([ar, en]) => `${ar}|${String(en).toLowerCase()}`));
  for (const [ar, en] of list) {
    const k = `${ar}|${String(en).toLowerCase()}`;
    if (!seen.has(k)) { existing.push([ar, en]); seen.add(k); }
  }
}

export const GLOBAL_PROFESSIONS = (() => {
  const seen = new Set();
  return Object.entries(PROFESSIONS_BY_SECTOR).flatMap(([specKey, list]) =>
    list.map(([ar, en]) => [ar, en, specKey])
  ).filter(([ar, en]) => { const k = `${ar}|${String(en).toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; });
})();

// ===== 2. الكورسات: 4 كورسات قادمة (يناير 2027) + 50 كورس منتهي (أكتوبر حتى 6 ديسمبر 2026) =====
const UPCOMING_COURSES = [
  {
    id: "crs-english", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq", providerType: "afaq", deliveryMode: "online",
    title: { ar: "كورس اللغة الإنجليزية للمحادثة والعمل والسفر", en: "English for Work, Interviews & Travel" },
    startDate: "2027-01-15", timeFrom: "20:00", timeTo: "22:00", priceEGP: 650, marketPriceEGP: 1400,
    duration: { ar: "6 أسابيع (أونلاين تفاعلي + شهادة معتمدة)", en: "6 Weeks (Interactive Online + Verified Certificate)" },
    body: { ar: "تأهيل عملي للمحادثة ومقابلات العمل بالخارج ومصطلحات الشغل اليومية بدون تعقيد.", en: "Practical training for workplace conversation, job interviews abroad, and daily communication." }
  },
  {
    id: "crs-osha", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq", providerType: "afaq", deliveryMode: "online",
    title: { ar: "كورس السلامة والصحة المهنية (الأوشا OSHA - 30 ساعة)", en: "Occupational Safety & Health (OSHA 30-Hour)" },
    startDate: "2027-01-16", timeFrom: "19:00", timeTo: "21:00", priceEGP: 950, marketPriceEGP: 2000,
    duration: { ar: "4 أسابيع (إنشاءات وصناعات عامة + شهادة)", en: "4 Weeks (Construction & General Industry + Cert)" },
    body: { ar: "مطلوب بقوة في المقاولات والمصانع والخليج: تقييم المخاطر، العمل على ارتفاعات، والحرائق.", en: "High demand in contracting, factories, and Gulf jobs: risk assessment, working at heights, and fire safety." }
  },
  {
    id: "crs-firstaid", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq", providerType: "afaq", deliveryMode: "online",
    title: { ar: "كورس الإسعافات الأولية والطوارئ المهنية", en: "First Aid & Workplace Emergency Response" },
    startDate: "2027-01-18", timeFrom: "20:00", timeTo: "22:00", priceEGP: 400, marketPriceEGP: 850,
    duration: { ar: "أسبوعان (تطبيق عملي + شهادة معتمدة)", en: "2 Weeks (Practical Training + Verified Certificate)" },
    body: { ar: "التعامل السريع مع حالات الإغماء والحروق والكسور والإنعاش القلبي CPR وإصابات مواقع العمل.", en: "Fast response for fainting, burns, fractures, CPR, and workplace injuries." }
  },
  {
    id: "crs-entrepreneurship", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq", providerType: "afaq", deliveryMode: "online",
    title: { ar: "كورس ريادة الأعمال وإدارة المشاريع الصغيرة", en: "Entrepreneurship & Small Business Management" },
    startDate: "2027-01-20", timeFrom: "19:30", timeTo: "21:30", priceEGP: 600, marketPriceEGP: 1300,
    duration: { ar: "4 أسابيع (دراسة جدوى + خطة تسويق + شهادة)", en: "4 Weeks (Feasibility Study + Marketing + Cert)" },
    body: { ar: "إزاي تبدأ مشروعك برأس مال مناسب، تحسب التكلفة والربح صح، وتسوّق لخدمتك أو منتجك بنجاح.", en: "How to launch a lean business, calculate costs and margins accurately, and market effectively." }
  }
];

const PAST_COURSE_TOPICS = [
  ["دبلومة الإشراف الميداني وتنفيذ المواقع","Site Supervision & Construction Execution Diploma",850,"online"],
  ["إعداد مهندس المكتب الفني وحصر الكميات QS","Technical Office & Quantity Surveying (QS)",950,"online"],
  ["تصميم الشبكات والكهرباء المعمارية AutoCAD","Electrical Design & AutoCAD Mastery",750,"online"],
  ["أساسيات التكييف المركزي والتبريد HVAC","Central HVAC & Chiller Systems Essentials",800,"hybrid"],
  ["دورة الأوشا للسلامة الإنشائية OSHA 30h","OSHA 30-Hour Construction Safety",900,"online"],
  ["دورة إعداد وتأهيل اختبار البروميتريك الطبي","Medical Prometric Exam Preparation",1100,"online"],
  ["الإسعافات الأولية والإنعاش القلبي CPR","First Aid & CPR Emergency Workshop",400,"offline"],
  ["المحاسبة المالية العملية وإعداد الميزانيات","Practical Financial Accounting & Balance Sheets",700,"online"],
  ["محاسبة المقاولات والمستخلصات والضرائب","Contracting Accounting, Billing & Tax",850,"online"],
  ["احتراف إكسل المحاسبي وتحليل البيانات المالية","Advanced Excel for Finance & Dashboards",550,"online"],
  ["إدارة الموارد البشرية والتوظيف الحديث HR","Modern HR Management & Recruitment",750,"online"],
  ["إدارة المشاريع الاحترافية PMP المكثفة","Intensive PMP Project Management Prep",1200,"online"],
  ["تطوير تطبيقات الويب الحديثة Full-Stack","Full-Stack Modern Web Development Bootcamp",1400,"online"],
  ["بناء تطبيقات الموبايل باستخدام Flutter","Mobile App Development with Flutter",1300,"online"],
  ["أساسيات الأمن السيبراني وحماية الشبكات","Cybersecurity & Network Defense Fundamentals",1150,"online"],
  ["تحليل البيانات بـ Power BI و SQL","Data Analytics with Power BI & SQL",950,"online"],
  ["تصميم واجهات وتجربة المستخدم UI/UX","UI/UX Product Design Practical Track",850,"online"],
  ["الذكاء الاصطناعي وتطبيقاته في الأعمال","AI Productivity & Prompt Engineering",600,"online"],
  ["التسويق الرقمي وإعلانات الميديا باينج","Digital Marketing & Paid Media Buying",750,"online"],
  ["احتراف المبيعات والتفاوض العقاري والتجاري","B2B & Real Estate Sales Negotiation",650,"online"],
  ["إدارة المتاجر الإلكترونية والتجارة الرقمية","E-Commerce Store Launch & Operations",700,"online"],
  ["اللغة الإنجليزية لمقابلات العمل في الخليج","English for Gulf & International Interviews",600,"online"],
  ["تأهيل اختبار الآيلتس الأكاديمي IELTS","IELTS Academic & General Preparation",950,"online"],
  ["اللغة الألمانية للمستوى التأسيسي A1/A2","German Language Foundation A1/A2",850,"online"],
  ["إدارة المطاعم والفنادق والضيافة العالمية","Hotel & Restaurant F&B Operations",800,"offline"],
  ["فن القهوة المختصة وتأهيل الباريستا المحترف","Specialty Coffee & Barista Mastery",650,"offline"],
  ["سلامة الغذاء ونظام الهاسب HACCP","Food Safety & HACCP Certification Prep",750,"online"],
  ["سلاسل الإمداد والمشتريات واللوجستيات","Supply Chain, Procurement & Logistics",900,"online"],
  ["التخليص الجمركي وإجراءات الاستيراد والتصدير","Customs Clearance & Import/Export Procedures",800,"online"],
  ["الجودة الشاملة ومراجعة معايير ISO 9001","ISO 9001 Quality Management & Auditing",950,"online"],
  ["تصميم الجرافيك والهوية البصرية التجارية","Graphic Design & Commercial Branding",700,"online"],
  ["مونتاج الفيديو والموشن جرافيك للمنصات","Video Editing & Motion Graphics Workshop",800,"online"],
  ["قراءة المخططات الهندسية والتشطيبات المعمارية","Architectural Blueprint Reading & Finishing",650,"online"],
  ["برنامج البريمافيرا لتخطيط المشاريع P6","Primavera P6 Project Planning Course",950,"online"],
  ["نمذجة معلومات المباني BIM وريفيت معماري","BIM & Revit Architecture Practical Course",1100,"online"],
  ["برمجة لوحات التحكم الصناعية PLC","Industrial PLC Control & Automation",1050,"hybrid"],
  ["تشخيص أعطال السيارات الحديثة بالكمبيوتر","Modern Automotive Computer Diagnostics",900,"offline"],
  ["أساسيات اللحام الصناعي وفحص الجودة","Industrial Welding Standards & Inspection",850,"offline"],
  ["تخطيط وإدارة مزارع الصوبات والري الحديث","Greenhouse & Modern Irrigation Management",750,"online"],
  ["إدارة الجودة وسلامة المنتجات الزراعية","Agri-Export Quality & Food Safety",700,"online"],
  ["صياغة العقود التجارية وعقود المقاولات","Commercial & Contracting Agreements Drafting",950,"online"],
  ["الامتثال المالي ومكافحة غسل الأموال AML","Financial Compliance & AML Essentials",1000,"online"],
  ["الترجمة القانونية والتجارية المعتمدة","Certified Legal & Business Translation",800,"online"],
  ["مهارات خدمة العملاء ومراكز الاتصال الاحترافية","Customer Service & Call Center Excellence",450,"online"],
  ["التدريب المهني وإعداد المدربين TOT","Training of Trainers (TOT) Professional",950,"online"],
  ["إدارة المرافق والمنشآت والعقارات FM","Facilities & Property Management (FM)",900,"online"],
  ["الطاقة الشمسية وتصميم الأنظمة الكهروضوئية","Solar PV Systems Design & Sizing",1000,"online"],
  ["العناية الطبيعية وتركيبات الزيوت والصابون","Natural Skincare, Oils & Soap Formulation",600,"online"],
  ["تأهيل إصابات الملاعب والعلاج الرياضي","Sports Injury Rehabilitation Workshop",850,"hybrid"],
  ["بناء الهوية المهنية وكتابة الـ CV الاحترافي","Career Readiness & Executive CV Workshop",350,"online"]
];

function buildPastCompletedCourses() {
  const startBase = new Date("2026-10-08T00:00:00Z").getTime();
  const endBase = new Date("2026-12-06T00:00:00Z").getTime();
  const step = Math.floor((endBase - startBase) / (PAST_COURSE_TOPICS.length - 1));

  return PAST_COURSE_TOPICS.map((c, idx) => {
    const dt = new Date(startBase + idx * step);
    const iso = dt.toISOString().slice(0, 10);
    const trainIdx = (idx % 40) + 1;
    const price = c[2];
    const mode = c[3];
    return {
      id: `crs-past-${String(idx + 1).padStart(2, "0")}`,
      type: "course",
      isSeed: true,
      isDemo: true,
      completedDemo: true,
      cancelled: false,
      approvalStatus: "approved",
      trainerId: `seed-trn-${String(trainIdx).padStart(2, "0")}`,
      providerType: idx % 4 === 0 ? "center" : "trainer",
      providerName: "منصة آفاق | Afaq",
      deliveryMode: mode,
      city: mode === "online" ? "أونلاين" : "القاهرة",
      title: { ar: c[0], en: c[1] },
      startDate: iso,
      endDate: iso,
      timeFrom: "19:00",
      timeTo: "21:00",
      priceEGP: price,
      marketPriceEGP: Math.round(price * 1.85),
      duration: { ar: "تم التنفيذ بنجاح • شهادة معتمدة", en: "Completed Successfully • Verified Certificate" },
      body: {
        ar: `برنامج تدريبي تطبيقي معتمد تم تنفيذه عبر منصة آفاق بمشاركة متدربين من مصر والوطن العربي (${iso}).`,
        en: `Practical accredited program delivered via Afaq Platform (${iso}).`
      },
      createdAtMs: dt.getTime() - 7 * 86400000
    };
  }).reverse();
}

export const SEED_COURSES = [...UPCOMING_COURSES, ...buildPastCompletedCourses()];

// ===== 3. دليل المدربين (40 مدرب بتخصصات وتقييمات متفاوتة) =====
const RAW_TRAINERS = [
  ["م. طارق محمود العزب","Eng. Tarek El-Azab","الهندسة المدنية وتنفيذ المواقع","Civil & Site Execution","القاهرة","Cairo",4.9,42],
  ["د. سارة أحمد المنشاوي","Dr. Sara El-Menshawy","الطب والطوارئ والإسعافات الأولية","Medical & First Aid","القاهرة","Cairo",4.8,37],
  ["م. كريم حسام الجندي","Eng. Karim El-Gendy","البرمجة وتطوير الويب وFlutter","Web & Flutter Engineering","الجيزة","Giza",4.9,51],
  ["أ. محمد عبد الرحمن شوقي","Mohamed Shawky","المحاسبة المالية والضرائب وERP","Financial Accounting & ERP","الإسكندرية","Alexandria",4.7,29],
  ["م. خالد مصطفى الشريف","Eng. Khaled El-Sherif","السلامة والصحة المهنية OSHA / NEBOSH","HSE & OSHA Safety","القاهرة","Cairo",4.8,46],
  ["د. ندى وليد البلتاجي","Dr. Nada El-Beltagy","اللغة الإنجليزية والآيلتس ومقابلات العمل","English & IELTS Coaching","الجيزة","Giza",4.9,63],
  ["م. أحمد فؤاد السعيد","Eng. Ahmed Fouad","التكييف المركزي HVAC وMEP","Central HVAC & MEP","الدقهلية","Dakahlia",4.6,24],
  ["أ. ياسمين عادل سلامة","Yasmin Salama","الموارد البشرية والتوظيف HR","HR & Talent Acquisition","القاهرة","Cairo",4.8,33],
  ["م. عمرو أشرف الديب","Eng. Amr El-Deeb","إدارة المشاريع PMP والبريمافيرا","PMP & Primavera P6","الإسكندرية","Alexandria",4.7,31],
  ["أ. هشام نبيل غنيم","Hesham Ghoneim","التسويق الرقمي والميديا باينج","Digital Marketing & Media Buying","القاهرة","Cairo",4.5,27],
  ["م. شريف علاء الدين","Eng. Sherif Alaa","الأمن السيبراني والشبكات","Cybersecurity & Networks","الجيزة","Giza",4.8,22],
  ["د. أيمن سعيد حجازي","Dr. Ayman Hegazy","تأهيل اختبارات البروميتريك والصيدلة","Prometric & Clinical Pharmacy","القاهرة","Cairo",4.7,38],
  ["أ. رانيا حسني كامل","Rania Hosny","تصميم الجرافيك والهوية البصرية","Graphic & Brand Design","الإسكندرية","Alexandria",4.6,19],
  ["م. محمود صبري زكي","Eng. Mahmoud Sabry","المكتب الفني وحصر الكميات QS","Technical Office & QS","الجيزة","Giza",4.9,44],
  ["أ. إسلام محمد عفيفي","Islam Afifi","تحليل البيانات Power BI وExcel","Data Analytics & Power BI","القاهرة","Cairo",4.7,26],
  ["م. وائل جمال عبد الحي","Eng. Wael Gamal","الكهرباء الصناعية ولوحات PLC","Industrial Electricity & PLC","الشرقية","Sharqia",4.5,18],
  ["شيف حسام الدين فوزي","Chef Hossam Fawzy","إدارة المطاعم وفنون الطهي والضيافة","Hospitality & Culinary Arts","القاهرة","Cairo",4.8,35],
  ["أ. ميادة طه الشاذلي","Mayada El-Shazly","التخليص الجمركي واللوجستيات","Customs & Supply Chain","الإسكندرية","Alexandria",4.4,15],
  ["م. باسم رمزي جرجس","Eng. Bassem Ramzy","نمذجة المباني BIM والريفيت","BIM & Revit Modeling","القاهرة","Cairo",4.8,28],
  ["د. حسام عاطف نصر","Dr. Hossam Nasr","سلامة الغذاء والهاسب والزراعة الحديثة","Food Safety HACCP & Agri","المنوفية","Menoufia",4.6,21],
  ["أ. دينا مجدي سليمان","Dina Magdy","تصميم واجهات المستخدم UI/UX","UI/UX Product Design","القاهرة","Cairo",4.7,25],
  ["م. تامر يحيى البدري","Eng. Tamer El-Badry","الطاقة الشمسية والأنظمة المتجددة","Solar & Renewable Energy","الجيزة","Giza",4.5,17],
  ["أ. علاء الدين مرسي","Alaa Morsi","المبيعات العقارية والتفاوض B2B","Real Estate & B2B Sales","القاهرة","Cairo",4.4,23],
  ["المستشار حاتم رشدي","Counselor Hatem Roshdy","صياغة العقود التجارية وعقود FIDIC","Commercial & FIDIC Law","القاهرة","Cairo",4.9,30],
  ["أ. مروة فتحي الجزار","Marwa El-Gazzar","اللغة الألمانية والترجمة المعتمدة","German & Certified Translation","الإسكندرية","Alexandria",4.6,20],
  ["م. عمر عصام الخولي","Eng. Omar El-Kholy","الذكاء الاصطناعي وعلوم البيانات","AI & Data Science","القاهرة","Cairo",4.8,34],
  ["أ. وليد سامي بركات","Waleed Barakat","ريادة الأعمال ودراسات الجدوى","Entrepreneurship & Feasibility","الجيزة","Giza",4.7,29],
  ["م. أيمن عبد العزيز","Eng. Ayman Abdelaziz","تشخيص أعطال السيارات والميكانيكا","Automotive Diagnostics","القليوبية","Qalyubia",4.3,14],
  ["أ. نهال مصطفى عمار","Nehal Ammar","إعداد المدربين TOT ومهارات العرض","TOT & Presentation Skills","القاهرة","Cairo",4.8,32],
  ["م. مصطفى جمال رضوان","Eng. Mostafa Radwan","اللحام الصناعي وفحص الجودة NDT","Welding & NDT Inspection","السويس","Suez",4.5,16],
  ["أ. محمد هاني العشري","Mohamed El-Ashry","المونتاج والموشن جرافيك","Video Editing & Motion","القاهرة","Cairo",4.6,21],
  ["د. عمرو سليمان الفقي","Dr. Amr El-Feki","إصابات الملاعب والعلاج الطبيعي","Sports Rehab & Physio","الجيزة","Giza",4.7,19],
  ["أ. شيرين نبيل داود","Sherine Dawoud","إدارة المتاجر الإلكترونية والتصدير","E-Commerce & Export","القاهرة","Cairo",4.5,18],
  ["م. رامي وجيه صادق","Eng. Ramy Sadek","إدارة المرافق والمنشآت FM","Facilities Management (FM)","القاهرة","Cairo",4.4,13],
  ["أ. أحمد صلاح الدين","Ahmed Salah","الجودة الشاملة ومعايير ISO 9001","ISO 9001 & Quality Audit","الغربية","Gharbia",4.6,22],
  ["أ. منة الله أشرف","Menna Ashraf","خدمة العملاء ومراكز الاتصال","Customer Experience & Call Center","القاهرة","Cairo",4.2,12],
  ["أ. عبد الله ناصر","Abdallah Nasser","فنون القهوة المختصة والباريستا","Specialty Coffee & Barista","الإسكندرية","Alexandria",4.7,26],
  ["أ. هبة الله محمود","Heba Mahmoud","التركيبات الطبيعية وصناعة الصابون","Natural Cosmetics & Soap","الجيزة","Giza",4.8,24],
  ["م. يوسف سمير قنديل","Eng. Youssef Kandil","شبكات الألياف الضوئية والتيار الخفيف","Fiber Optics & Low Current","القاهرة","Cairo",4.3,15],
  ["أ. ماجد عيسى عوض","Maged Awad","الامتثال البنكي والتمويل والتحليل المالي","Banking Compliance & Finance","القاهرة","Cairo",4.6,20]
];

export const SEED_TRAINERS = RAW_TRAINERS.map((r, idx) => ({
  id: `seed-trn-${String(idx + 1).padStart(2, "0")}`,
  officeType: "trainer",
  isSeed: true,
  isDemo: true,
  verified: true,
  activated: true,
  ratingAvg: r[6],
  ratingCount: r[7],
  name: { ar: r[0], en: r[1] },
  specialtyLabel: { ar: r[2], en: r[3] },
  city: { ar: r[4], en: r[5] },
  about: {
    ar: `مدرب معتمد في مجال ${r[2]} — يقدم برامج تدريبية تطبيقية عبر منصة آفاق.`,
    en: `Verified instructor in ${r[3]} delivering practical courses via Afaq Platform.`
  }
}));

// ===== 4. 40 شركة من خارج مصر (كلها بشارة واضحة «غير مسجلة على آفاق بعد») =====
const RAW_FOREIGN_COMPANIES = [
  ["fco-01","شركة المدار الخليجي للمقاولات","Gulf Orbit Contracting Co.","السعودية - الرياض","Saudi Arabia - Riyadh","المقاولات والإنشاءات"],
  ["fco-02","مجموعة نجد الهندسية والتطوير","Najd Engineering & Dev Group","السعودية - جدة","Saudi Arabia - Jeddah","الهندسة والمعمار"],
  ["fco-03","شركة الرؤية السعودية للرعاية الصحية","Saudi Vision Healthcare","السعودية - الدمام","Saudi Arabia - Dammam","الطب والرعاية الصحية"],
  ["fco-04","مجموعة البحر الأحمر للضيافة والفنادق","Red Sea Hospitality Group","السعودية - مكة والمدينة","Saudi Arabia - Makkah","الفنادق والضيافة"],
  ["fco-05","شركة آفاق الجزيرة للوجستيات والنقل","Jazira Logistics & Freight","السعودية - الخبر","Saudi Arabia - Khobar","النقل واللوجستيات"],
  ["fco-06","شركة الإمارات المتقدمة للإنشاءات","Emirates Advanced Construction","الإمارات - دبي","UAE - Dubai","المقاولات والإنشاءات"],
  ["fco-07","مجموعة أبوظبي للطاقة والخدمات البترولية","Abu Dhabi Energy & Oilfield","الإمارات - أبوظبي","UAE - Abu Dhabi","البترول والطاقة"],
  ["fco-08","دبي ديجيتال للبرمجيات والذكاء الاصطناعي","Dubai Digital & AI Systems","الإمارات - دبي","UAE - Dubai","البرمجة وتقنية المعلومات"],
  ["fco-09","مجموعة الشارقة لإدارة المرافق والصيانة","Sharjah Facilities Management","الإمارات - الشارقة","UAE - Sharjah","إدارة المرافق والصيانة"],
  ["fco-10","شركة الخليج للتجارة والتجزئة","Gulf Retail & Trading LLC","الإمارات - دبي","UAE - Dubai","المبيعات والتجارة"],
  ["fco-11","شركة الدوحة للبنية التحتية والمشاريع","Doha Infrastructure & Projects","قطر - الدوحة","Qatar - Doha","الهندسة والبنية التحتية"],
  ["fco-12","مجموعة اللؤلؤة للفنادق والمطاعم","Al-Pearl Hotels & Dining","قطر - الدوحة","Qatar - Doha","الفنادق والمطاعم"],
  ["fco-13","قطر للخدمات الفنية والهندسية","Qatar Technical Services Co.","قطر - لوسيل","Qatar - Lusail","الفنيين والصيانة"],
  ["fco-14","الشركة الكويتية للتعمير والمقاولات","Kuwait Construction & Building","الكويت - مدينة الكويت","Kuwait - Kuwait City","المقاولات والتشطيبات"],
  ["fco-15","مجموعة الكويت الطبية التخصصية","Kuwait Specialty Medical Group","الكويت - حولي","Kuwait - Hawalli","الطب والصيدلة"],
  ["fco-16","الكويت للصناعات الغذائية والزراعية","Kuwait Food & Agri Industries","الكويت - الشويخ","Kuwait - Shuwaikh","الأغذية والزراعة"],
  ["fco-17","شركة مسقط للهندسة والطاقة المتجددة","Muscat Renewable & Engineering","عمان - مسقط","Oman - Muscat","الطاقة والهندسة"],
  ["fco-18","مجموعة صلالة للسياحة والمنتجعات","Salalah Tourism & Resorts","عمان - صلالة","Oman - Salalah","السياحة والفنادق"],
  ["fco-19","شركة المنامة للخدمات المالية والبنكية","Manama Financial Services","البحرين - المنامة","Bahrain - Manama","المالية والمحاسبة"],
  ["fco-20","البحرين للشحن البحري والخدمات اللوجستية","Bahrain Maritime & Logistics","البحرين - المحرق","Bahrain - Muharraq","الملاحة والشحن"],
  ["fco-21","مجموعة عمّان للصناعات الدوائية","Amman Pharma Industries","الأردن - عمّان","Jordan - Amman","الصيدلة والتصنيع"],
  ["fco-22","العقبة للموانئ والخدمات الفنية","Aqaba Ports & Technical Co.","الأردن - العقبة","Jordan - Aqaba","الموانئ والهندسة"],
  ["fco-23","بافاريا تك للهندسة الصناعية والسيارات","BavariaTech Industrial GmbH","ألمانيا - ميونخ","Germany - Munich","الهندسة والتصنيع"],
  ["fco-24","راين كير للمستشفيات والرعاية الطبية","RheinCare Medical Clinics","ألمانيا - فرانكفورت","Germany - Frankfurt","الطب والتمريض"],
  ["fco-25","برلين سوفتوير للحلول السحابية","Berlin Cloud Software AG","ألمانيا - برلين","Germany - Berlin","البرمجة وتكنولوجيا المعلومات"],
  ["fco-26","لندن بريدج للهندسة وإدارة المشاريع","London Bridge Engineering Ltd","بريطانيا - لندن","UK - London","الهندسة وإدارة المشاريع"],
  ["fco-27","مانشستر هيلث كير جروب","Manchester Healthcare Group","بريطانيا - مانشستر","UK - Manchester","التمريض والطب"],
  ["fco-28","روتردام ماريتايم آند لوجستكس","Rotterdam Maritime Logistics","هولندا - روتردام","Netherlands - Rotterdam","اللوجستيات والموانئ"],
  ["fco-29","أمستردام أجري تك للزراعة الحديثة","Amsterdam AgriTech B.V.","هولندا - أمستردام","Netherlands - Amsterdam","الزراعة الحديثة"],
  ["fco-30","باريس للضيافة والسياحة الأوروبية","Paris European Hospitality","فرنسا - باريس","France - Paris","السياحة والفنادق"],
  ["fco-31","ميلانو للتصميم والإنشاءات المعمارية","Milano Arch & Design S.r.l.","إيطاليا - ميلانو","Italy - Milan","المعمار والتصميم"],
  ["fco-32","مدريد للطاقة الشمسية والبنية التحتية","Madrid Solar & Infra S.A.","إسبانيا - مدريد","Spain - Madrid","الطاقة الشمسية"],
  ["fco-33","تورونتو نورث للإنشاءات والميكانيكا","Toronto North Contracting Inc.","كندا - تورونتو","Canada - Toronto","المقاولات والفنيين"],
  ["fco-34","فانكوفر تك للبرمجة والذكاء الاصطناعي","Vancouver AI & Tech Corp.","كندا - فانكوفر","Canada - Vancouver","الذكاء الاصطناعي والبرمجة"],
  ["fco-35","أتلانتيك ميديكال آند لابز","Atlantic Medical & Labs LLC","أمريكا - نيويورك","USA - New York","الطب والمختبرات"],
  ["fco-36","تكساس إنيرجي آند إنجينيرنج","Texas Energy & Engineering","أمريكا - هيوستن","USA - Houston","البترول والهندسة"],
  ["fco-37","سيدني باسيفيك للإنشاءات","Sydney Pacific Builders Pty","أستراليا - سيدني","Australia - Sydney","الإنشاءات والمقاولات"],
  ["fco-38","ملبورن للضيافة والسياحة","Melbourne Hospitality Group","أستراليا - ملبورن","Australia - Melbourne","الفنادق والمطاعم"],
  ["fco-39","سنغافورة تك آند لوجستكس هب","Singapore Tech & Logistics Hub","سنغافورة","Singapore","التكنولوجيا والشحن"],
  ["fco-40","زيورخ للخدمات المالية والتقنية","Zurich FinTech & Advisory AG","سويسرا - زيورخ","Switzerland - Zurich","المالية والتكنولوجيا"]
];

export const SEED_COMPANIES = RAW_FOREIGN_COMPANIES.map((r) => ({
  id: r[0],
  officeType: "company",
  isSeed: true,
  unregisteredDirectory: true,
  verified: false,
  activated: false,
  countryScope: "foreign",
  sectorLabel: r[5],
  name: { ar: r[1], en: r[2] },
  city: { ar: r[3], en: r[4] },
  about: {
    ar: `شركة دولية خارج مصر في مجال ${r[5]} — مدرجة بدليل آفاق (غير مسجلة على آفاق بعد).`,
    en: `International company outside Egypt (${r[5]}) — listed in Afaq directory (Not registered on Afaq yet).`
  }
}));

// ===== 5. 105 مكتب إلحاق عمالة مصري (كلها بشارة واضحة «غير مسجلة بعد» وبدون أرقام تراخيص غير مؤكدة) =====
const AGENCY_PREFIXES = [
  ["شركة القاهرة","Cairo"],["شركة النيل الدولي","Al-Nil International"],["شركة المعالي","Al-Maali"],["شركة الرواد","Al-Rowad"],["شركة النخبة","Al-Nokhba"],
  ["شركة الفرسان","Al-Forsan"],["شركة الإسكندرية","Alexandria"],["شركة الدلتا","Delta"],["شركة الخليج العربي","Arabian Gulf"],["شركة السلام","Al-Salam"],
  ["شركة المتحدة","United"],["شركة الأفق","Al-Ofok"],["شركة الشرق الأوسط","Middle East"],["شركة العالمية","Al-Alamiya"],["شركة الهلال","Al-Helal"],
  ["شركة الصعيد","Upper Egypt"],["شركة الماسة","Al-Masa"],["شركة الثقة","Al-Theqa"],["شركة النور","Al-Nour"],["شركة المستقبل","Al-Mostakbal"],
  ["شركة الصفوة","Al-Safwa"],["شركة التميز","Al-Tamayoz"],["شركة الوفاء","Al-Wafaa"],["شركة الأمل","Al-Amal"],["شركة الإخلاص","Al-Ekhlas"],
  ["شركة الأمانة","Al-Amana"],["شركة البركة","Al-Baraka"],["شركة الحرمين","Al-Haramain"],["شركة الرياض","Al-Riyadh"],["شركة الجزيرة","Al-Jazira"],
  ["شركة العروبة","Al-Orouba"],["شركة الوادي","Al-Wadi"],["شركة الشروق","Al-Shorouk"],["شركة العبور","Al-Obour"],["شركة القمة","Al-Qemma"],
  ["شركة الريادة","Al-Reyada"],["شركة الإنجاز","Al-Engaz"],["شركة النجاح","Al-Nagah"],["شركة الفجر","Al-Fagr"],["شركة البشائر","Al-Bashaer"],
  ["شركة المنار","Al-Manar"],["شركة السفير","Al-Safeer"],["شركة المشرق","Al-Mashreq"],["شركة التعاون","Al-Taawon"],["شركة الاتحاد","Al-Etihad"],
  ["شركة الكنانة","Al-Kenana"],["شركة الفراعنة","Pharaohs"],["شركة الأهرام","Al-Ahram"],["شركة مصر الحديثة","Modern Egypt"],["شركة المحروسة","Al-Mahrousa"],
  ["شركة البدر","Al-Badr"],["شركة الهدى","Al-Hoda"],["شركة التقوى","Al-Taqwa"],["شركة الإيمان","Al-Eman"],["شركة التوفيق","Al-Tawfik"],
  ["شركة الرضا","Al-Reda"],["شركة اليسر","Al-Yosr"],["شركة الخير","Al-Khair"],["شركة العطاء","Al-Ataa"],["شركة البنيان","Al-Bonyan"],
  ["شركة الصرح","Al-Sarh"],["شركة التعمير","Al-Taameer"],["شركة النهضة","Al-Nahda"],["شركة الازدهار","Al-Ezdehar"],["شركة التقدم","Al-Taqadom"],
  ["شركة الابتكار","Al-Ebtekar"],["شركة المهارات","Skills"],["شركة الكفاءات","Competencies"],["شركة الخبراء","Experts"],["شركة المحترفين","Professionals"],
  ["شركة الطلائع","Al-Talaea"],["شركة الأوائل","Al-Awael"],["شركة الصدارة","Al-Sadara"],["شركة الأصالة","Al-Asala"],["شركة الجسر العربي","Arab Bridge"],
  ["شركة البوابة الذهبية","Golden Gate"],["شركة المدار","Al-Madar"],["شركة المسار","Al-Masar"],["شركة الوجهة","Al-Wegha"],["شركة العبور الدولي","International Crossing"],
  ["شركة سنابل","Sanabel"],["شركة زمزم","Zamzam"],["شركة طيبة","Taiba"],["شركة مكة والمدينة","Makkah & Madinah"],["شركة الخليج المتحد","United Gulf"],
  ["شركة البحر الأحمر","Red Sea"],["شركة سيناء","Sinai"],["شركة القناة","Al-Qanah"],["شركة بورسعيد","Port Said"],["شركة السويس","Suez"],
  ["شركة الإسماعيلية","Ismailia"],["شركة المنصورة","Mansoura"],["شركة طنطا","Tanta"],["شركة الزقازيق","Zagazig"],["شركة المحلة","El-Mahalla"],
  ["شركة دمنهور","Damanhour"],["شركة كفر الشيخ","Kafr El-Sheikh"],["شركة شبين الكوم","Shebin El-Kom"],["شركة بنها","Banha"],["شركة الفيوم","Fayoum"],
  ["شركة بني سويف","Beni Suef"],["شركة المنيا","Minya"],["شركة أسيوط","Assiut"],["شركة سوهاج","Sohag"],["شركة قنا والأقصر","Qena & Luxor"]
];

const AGENCY_CITIES = [
  ["القاهرة - مدينة نصر","Cairo - Nasr City"],["الجيزة - المهندسين","Giza - Mohandessin"],["القاهرة - مصر الجديدة","Cairo - Heliopolis"],
  ["القاهرة - وسط البلد","Cairo - Downtown"],["الجيزة - الدقي","Giza - Dokki"],["القاهرة - المعادي","Cairo - Maadi"],
  ["الإسكندرية - سموحة","Alexandria - Smouha"],["الدقهلية - المنصورة","Dakahlia - Mansoura"],["الجيزة - الهرم","Giza - Haram"],
  ["القاهرة - شبرا","Cairo - Shubra"],["الإسكندرية - محطة الرمل","Alexandria - Raml"],["القاهرة - عين شمس","Cairo - Ain Shams"],
  ["الجيزة - فيصل","Giza - Faisal"],["الشرقية - الزقازيق","Sharqia - Zagazig"],["الغربية - طنطا","Gharbia - Tanta"],
  ["أسيوط - حي شرق","Assiut - East"],["القاهرة - حدائق القبة","Cairo - Hadayek El-Kobba"],["الجيزة - العجوزة","Giza - Agouza"],
  ["المنوفية - شبين الكوم","Menoufia - Shebin El-Kom"],["القليوبية - بنها","Qalyubia - Banha"],["بورسعيد - حي الشرق","Port Said"],
  ["الإسماعيلية - حي ثالث","Ismailia"],["السويس - الأربعين","Suez"],["البحيرة - دمنهور","Beheira - Damanhour"],
  ["المنيا - كورنيش النيل","Minya"],["سوهاج - مدينة ناصر","Sohag"],["قنا - وسط البلد","Qena"]
];

export const SEED_AGENCIES = AGENCY_PREFIXES.map((p, idx) => {
  const city = AGENCY_CITIES[idx % AGENCY_CITIES.length];
  return {
    id: `ag-${String(idx + 1).padStart(3, "0")}`,
    officeType: "agency",
    isSeed: true,
    unregisteredDirectory: true,
    verified: false,
    activated: false,
    name: { ar: `${p[0]} لإلحاق العمالة بالخارج`, en: `${p[1]} Overseas Recruitment` },
    city: { ar: city[0], en: city[1] },
    about: {
      ar: "مكتب إلحاق عمالة مصري مدرج في دليل آفاق (غير مسجل ومُفعّل على آفاق بعد — يمكن لصاحب المكتب التسجيل والتوثيق مجاناً حالياً).",
      en: "Egyptian recruitment office listed in Afaq directory (Not registered on Afaq yet)."
    }
  };
});

// ===== 6. 10 نصائح للسفر والتوظيف الآمن + إعلانات مميزة =====
export const SEED_ADVICE = [
  { id: "adv-1", type: "advice", isSeed: true, title: { ar: "1. لا تدفع أي مبالغ قبل استلام العقد الموثّق", en: "1. Never Pay Fees Before Receiving a Verified Contract" }, body: { ar: "تأكد من رقم ترخيص شركة إلحاق العمالة، وقانوناً الحد الأقصى للعمولة هو 2% من راتب السنة الأولى فقط بعد استلام العقد الموثّق.", en: "Verify the agency license number. By law, commission cannot exceed 2% of first-year salary after contract receipt." } },
  { id: "adv-2", type: "advice", isSeed: true, title: { ar: "2. راجع بنود السكن والانتقالات والتأمين الطبي", en: "2. Review Housing, Transport & Medical Insurance Clauses" }, body: { ar: "قبل توقيع أي عقد عمل بالخارج، تأكد من وضوح الراتب الأساسي، بدل السكن، المواصلات، التذاكر السنوية، والتأمين الطبي.", en: "Confirm basic salary, housing allowance, transport, annual flights, and medical insurance are clearly written." } },
  { id: "adv-3", type: "advice", isSeed: true, title: { ar: "3. تأكد من صلاحية جواز السفر (أكثر من 6 أشهر)", en: "3. Check Passport Validity (Over 6 Months Remaining)" }, body: { ar: "معظم السفارات ترفض إصدار التأشيرة إذا كانت صلاحية الجواز أقل من 6 أشهر؛ جدّد جوازك مبكراً وطابق الاسم بالإنجليزية لشهاداتك.", en: "Most embassies require at least 6 months validity; renew early and ensure English name matches your degrees." } },
  { id: "adv-4", type: "advice", isSeed: true, title: { ar: "4. افهم ساعات العمل والعمل الإضافي (الأوفر تايم)", en: "4. Clarify Working Hours, Days Off & Overtime Pay" }, body: { ar: "اسأل بوضوح عن ساعات الدوام اليومي، يوم الراحة الأسبوعي، وكيفية احتساب ساعات العمل الإضافي وفترة التجربة.", en: "Clarify daily shift length, weekly rest days, overtime rate, and probation terms in advance." } },
  { id: "adv-5", type: "advice", isSeed: true, title: { ar: "5. تحقق من صحة التأشيرة ومسمى المهنة قبل السفر", en: "5. Verify Visa Authenticity & Job Title Before Departure" }, body: { ar: "تأكد إلكترونياً من صدور التأشيرة على الموقع الرسمي لدولة السفر، وراجع مطابقة المهنة المكتوبة عليها لطبيعة عملك الفعلي.", en: "Verify your visa online via the destination country's official portal and check that the profession matches." } },
  { id: "adv-6", type: "advice", isSeed: true, title: { ar: "6. لا تسلّم جواز سفرك بدون إيصال رسمي مختوم", en: "6. Protect Your Passport & Official Documents" }, body: { ar: "عند تسليم الجواز لمكتب إلحاق عمالة مرخّص لإنهاء التأشيرة، احصل دائماً على إيصال استلام رسمي مختوم ببيانات المكتب.", en: "Always get an official stamped receipt when handing your passport to a licensed agency." } },
  { id: "adv-7", type: "advice", isSeed: true, title: { ar: "7. جهّز تصديقات شهاداتك وأوراقك الرسمية مبكراً", en: "7. Complete Degree Attestations Early" }, body: { ar: "تأكد من استكمال تصديقات وزارة الخارجية والملحقية الثقافية والغرفة التجارية لشهادات التخرج والخبرة قبل السفر بوقت كافٍ.", en: "Finish MOFA, cultural attaché, and embassy attestations well ahead of travel." } },
  { id: "adv-8", type: "advice", isSeed: true, title: { ar: "8. احتفظ بنسخ رقمية ومطبوعة لكل أوراقك المهمة", en: "8. Keep Digital & Printed Copies of All Papers" }, body: { ar: "احتفظ على موبايلك وإيميلك بصور واضحة من الجواز، العقد، التأشيرة، الفحص الطبي، وتذكرة الطيران للطوارئ.", en: "Store clear scans of passport, contract, visa, medical report, and ticket on your phone and email." } },
  { id: "adv-9", type: "advice", isSeed: true, title: { ar: "9. استعد لمقابلة العمل بـ CV ثنائي اللغة نظيف", en: "9. Prepare Real Work Examples & a Clean Bilingual CV" }, body: { ar: "جهّز بورتفوليو واضحاً باللغتين العربية والإنجليزية على آفاق، واشرح في المقابلة المشاريع والمهام التي أنجزتها بالأرقام.", en: "Keep your bilingual Afaq portfolio updated and walk interviewers through real achievements." } },
  { id: "adv-10", type: "advice", isSeed: true, title: { ar: "10. ادرس تكلفة المعيشة قبل قبول العرض", en: "10. Research Living Costs Before Accepting an Offer" }, body: { ar: "قارن صافي الراتب مع تكاليف السكن والطعام والمواصلات في مدينة السفر للتأكد أن العرض مناسب ومجزٍ فعلاً.", en: "Compare net salary against local rent, food, and transport costs before accepting." } }
];

export const SEED_FEATURED = [
  { id: "feat-1", type: "featured", isSeed: true, title: { ar: "حجز مبكر لكورسات يناير 2027 بأسعار مخفضة", en: "Early Booking for Jan 2027 Courses at Discounted Rates" }, body: { ar: "احجز مكانك الآن في الإنجليزي والأوشا والإسعافات الأولية وريادة الأعمال بشهادات معتمدة تنزل تلقائياً في بورتفوليوك بكود QR.", en: "Reserve your seat in English, OSHA, First Aid, and Entrepreneurship with QR certificates added to your portfolio." } },
  { id: "feat-2", type: "featured", isSeed: true, title: { ar: "هل تبحث شركتك عن عمالة مدربة ومتخصصين؟", en: "Looking for Trained Workers or Specialists?" }, body: { ar: "استخدم زر (اطلب عمالة / متخصصين من آفاق) وسنتولى ترشيح أفضل الكفاءات وفتح شات متابعة مباشر معك.", en: "Use (Request Workers from Afaq) and we will match vetted talent with direct follow-up chat." } }
];

export const SEED_AGENCY_POSTS = [];
export const SEED_TOURISM_OFFICES = [];
export const SEED_SERVICE_OFFICES = [];

// ===== 7. 25 وظيفة منتهية في قسم وظائف آفاق (دول مختلفة — بدون رواتب وبدون أسماء شركات) =====
const RAW_CLOSED_AFAQ_JOBS = [
  ["مشرف تنفيذ مواقع وتشطيبات","Site Execution & Finishing Supervisor","specConstruction","السعودية - الرياض","Saudi Arabia - Riyadh","تم اختيار الكفاءات المناسبة وإتمام التعاقد بنجاح عبر منصة آفاق للعمل على مشروعات سكنية كبرى."],
  ["مهندس مدني مكتب فني وحصر كميات","Civil Technical Office & QS Engineer","specEngineering","الإمارات - دبي","UAE - Dubai","تم استيفاء العدد المطلوب وترشيح مهندسين ذوي خبرة في حصر الكميات والمستخلصات وإغلاق التقديم."],
  ["طبيب باطنة وطوارئ","Internal Medicine & ER Physician","specMedical","قطر - الدوحة","Qatar - Doha","تمت المقابلات بنجاح واستكمال إجراءات الترشيح لكوادر طبية مؤهلة ومعتمدة عبر آفاق."],
  ["محاسب مالي أول وأنظمة ERP","Senior Financial & ERP Accountant","specAccounting","الكويت","Kuwait","تم إغلاق التقديم بعد ترشيح واختيار المحاسبين المطابقين للمواصفات المهنية المطلوبة."],
  ["مطور تطبيقات موبايل Flutter","Flutter Mobile App Developer","specIT","الإمارات - أبوظبي","UAE - Abu Dhabi","تم شغل الوظيفة بنجاح بعد اجتياز المقابلات التقنية لمرشحي منصة آفاق."],
  ["مهندس كهرباء قوى وصيانة","Electrical Power & Maintenance Engineer","specEngineering","السعودية - جدة","Saudi Arabia - Jeddah","تم اكتمال الترشيح والقبول النهائي للمهندسين المطلوبين وإغلاق باب التقديم."],
  ["أخصائي سلامة وصحة مهنية HSE","HSE Safety Officer (OSHA / NEBOSH)","specSafety","سلطنة عُمان - مسقط","Oman - Muscat","تم توظيف الكوادر المعتمدة في السلامة المهنية بنجاح وإغلاق الفرصة."],
  ["فني تكييف مركزي وتشيلر VRF","Central HVAC & Chiller Technician","specTech","السعودية - الدمام","Saudi Arabia - Dammam","تم استيفاء جميع الفنيين المطلوبين وإنهاء إجراءات الترشح والسفر عبر آفاق."],
  ["أخصائي تمريض عناية مركزة ICU","ICU Registered Nurse","specMedical","ألمانيا - ميونخ","Germany - Munich","تم إغلاق التقديم بعد اختيار طاقم التمريض المستوفي للشروط واللغة بنجاح."],
  ["شيف عمومي مطبخ شرقي وغربي","Executive Oriental & Western Chef","specHospitality","البحرين - المنامة","Bahrain - Manama","تم التعاقد مع الكفاءات الفندقية المرشحة عبر منصة آفاق وإغلاق الإعلان."],
  ["معلم لغة إنجليزية للمدارس الدولية","International School English Teacher","specEducation","قطر - لوسيل","Qatar - Lusail","تمت المقابلات التربوية واختيار المعلمين المطلوبين وإغلاق التقديم بنجاح."],
  ["مندوب مبيعات شركات وتطوير أعمال","B2B Corporate Sales Executive","specSales","الإمارات - الشارقة","UAE - Sharjah","تم استيفاء فريق المبيعات المطلوب وإغلاق الوظيفة بنجاح."],
  ["سائق نقل ثقيل ومعدات (رخصة أولى)","Heavy Truck & Trailer Driver","specDriving","السعودية - الخبر","Saudi Arabia - Khobar","تم ترشيح السائقين أصحاب الخبرة والرخص السارية وإغلاق التقديم بالكامل."],
  ["مهندس زراعي صوبات وري حديث","Greenhouse & Irrigation Agronomist","specAgriculture","هولندا - أمستردام","Netherlands - Amsterdam","تم إتمام الترشيح والقبول بنجاح لكوادر هندسية متخصصة في الزراعة الحديثة."],
  ["مهندس أمن سيبراني وشبكات","Cybersecurity & Network Engineer","specIT","بريطانيا - لندن","UK - London","تم شغل الوظيفة بنجاح من خلال قاعدة كفاءات منصة آفاق وإغلاق التقديم."],
  ["أخصائي موارد بشرية وتوظيف HR","HR & Talent Acquisition Specialist","specAccounting","الأردن - عمّان","Jordan - Amman","تم اختيار المرشح الأنسب بعد المقابلات النهائية وإغلاق الفرصة."],
  ["فني لحام صناعي معتمد 6G","Certified 6G Industrial Welder","specOilGas","الإمارات - العين","UAE - Al Ain","تم اجتياز الاختبارات العملية واستيفاء العدد المطلوب وإغلاق الإعلان."],
  ["مستشار مبيعات عقارية","Real Estate Sales Consultant","specRealEstate","مصر - القاهرة الجديدة","Egypt - New Cairo","تم تعيين فريق المبيعات العقارية المطلوب وإغلاق التقديم بنجاح."],
  ["مصمم واجهات وتجربة مستخدم UI/UX","UI/UX Product Designer","specDesign","ألمانيا - برلين","Germany - Berlin","تم إغلاق التقديم بعد اختيار المصمم المناسب من مرشحي منصة آفاق."],
  ["صيدلي إكلينيكي وصيدليات","Clinical & Retail Pharmacist","specMedical","السعودية - المدينة المنورة","Saudi Arabia - Madinah","تم ترشيح وقبول الصيادلة المستوفين للتراخيص المطلوبة وإغلاق الفرصة."],
  ["مشرف مخازن وسلاسل إمداد","Warehouse & Supply Chain Supervisor","specSafety","الكويت - حولي","Kuwait - Hawalli","تم شغل الوظيفة بنجاح واستكمال إجراءات التعاقد وإغلاق التقديم."],
  ["مهندس ميكانيكا وتكييف HVAC","Mechanical HVAC Site Engineer","specEngineering","كندا - تورونتو","Canada - Toronto","تم إغلاق التقديم بعد ترشيح مهندسين ذوي خبرة دولية عبر آفاق."],
  ["مستشار قانوني وعقود تجارية","Corporate & Contracts Legal Counsel","specLaw","مصر - العاصمة الإدارية","Egypt - New Administrative Capital","تم اختيار المستشار القانوني المناسب وإغلاق التقديم بنجاح."],
  ["مترجم قانوني وتجاري معتمد","Certified Legal & Business Translator","specTranslation","إيطاليا - ميلانو","Italy - Milan","تمت مراجعة النماذج والقبول النهائي وإغلاق باب التقديم."],
  ["مشرف خط إنتاج وصيانة مصانع","Production Line & Plant Supervisor","specManufacturing","سلطنة عُمان - صلالة","Oman - Salalah","تم استيفاء الكوادر الفنية والهندسية المطلوبة وإغلاق الوظيفة بنجاح."]
];

function buildClosedAfaqJobs() {
  const startBase = new Date("2026-10-10T09:00:00Z").getTime();
  const endBase = new Date("2026-12-06T18:00:00Z").getTime();
  const step = Math.floor((endBase - startBase) / (RAW_CLOSED_AFAQ_JOBS.length - 1));

  return RAW_CLOSED_AFAQ_JOBS.map((j, idx) => ({
    id: `afaq-closed-${String(idx + 1).padStart(2, "0")}`,
    category: "afaq",
    isSeed: true,
    isDemo: true,
    isClosed: true,
    closedDemo: true,
    posterId: "afaq-admin",
    posterName: { ar: "منصة آفاق للتوظيف | Afaq", en: "Afaq Recruitment Platform" },
    posterVerified: true,
    specialty: j[2],
    title: { ar: j[0], en: j[1] },
    country: { ar: j[3], en: j[4] },
    salary: { ar: "", en: "" },
    requirements: {
      ar: j[5],
      en: "Candidates were successfully shortlisted and placed through Afaq Platform. Applications are now closed."
    },
    createdAtMs: startBase + idx * step
  })).reverse();
}

export const SEED_AFAQ_JOBS = buildClosedAfaqJobs();

// ===== 8. مولّد ذكي وخفيف لـ 840 إعلان باحث عن عمل (30 في كل قطاع من الـ 28 قطاع + إعلانات مميزة ⭐) =====
const FIRST_NAMES_M = [
  ["أحمد","Ahmed"],["محمد","Mohamed"],["محمود","Mahmoud"],["يوسف","Youssef"],["عمر","Omar"],["خالد","Khaled"],["مصطفى","Mostafa"],["إسلام","Islam"],
  ["كريم","Karim"],["طارق","Tarek"],["وليد","Waleed"],["هاني","Hany"],["عمرو","Amr"],["شريف","Sherif"],["أيمن","Ayman"],["تامر","Tamer"],
  ["باسم","Bassem"],["حسام","Hossam"],["زياد","Ziad"],["رامي","Ramy"],["وائل","Wael"],["عادل","Adel"],["سعيد","Saeed"],["إبراهيم","Ibrahim"]
];
const FIRST_NAMES_F = [
  ["سارة","Sara"],["ندى","Nada"],["مريم","Mariam"],["ياسمين","Yasmin"],["دينا","Dina"],["رانيا","Rania"],["نورهان","Nourhan"],["مروة","Marwa"],
  ["هبة","Heba"],["إسراء","Esraa"],["آية","Aya"],["منة","Menna"],["شيماء","Shaimaa"],["فاطمة","Fatma"],["رضوى","Radwa"],["نهال","Nehal"]
];
const LAST_NAMES = [
  ["سالم","Salem"],["الشناوي","El-Shenawy"],["عزام","Azzam"],["رفاعي","Refaie"],["الجندي","El-Gendy"],["الشريف","El-Sherif"],["السعيد","El-Saeed"],
  ["المنشاوي","El-Menshawy"],["شوقي","Shawky"],["البلتاجي","El-Beltagy"],["غنيم","Ghoneim"],["الديب","El-Deeb"],["حجازي","Hegazy"],["كامل","Kamel"],
  ["صبري","Sabry"],["عفيفي","Afifi"],["فوزي","Fawzy"],["الشاذلي","El-Shazly"],["نصر","Nasr"],["سليمان","Suliman"],["البدري","El-Badry"],
  ["بركات","Barakat"],["رضوان","Radwan"],["قنديل","Kandil"],["عوض","Awad"],["العزب","El-Azab"],["الخولي","El-Kholy"],["داود","Dawoud"]
];
const SEEKER_CITIES = [
  ["القاهرة","Cairo"],["الجيزة","Giza"],["الإسكندرية","Alexandria"],["الدقهلية","Dakahlia"],["الشرقية","Sharqia"],["الغربية","Gharbia"],
  ["المنوفية","Menoufia"],["القليوبية","Qalyubia"],["أسيوط","Assiut"],["السويس","Suez"],["الإسماعيلية","Ismailia"],["بورسعيد","Port Said"],
  ["المنيا","Minya"],["سوهاج","Sohag"],["البحيرة","Beheira"],["الفيوم","Fayoum"]
];
const FEMALE_FRIENDLY_SECTORS = new Set([
  "specMedical","specAccounting","specEducation","specIT","specSales","specDesign","specMedia","specBeauty","specDomestic","specTranslation","specScience","specPublic","specBanking","specLaw"
]);
const SECTOR_EDU = {
  specConstruction: ["دبلوم فني / بكالوريوس هندسة مدنية","Technical Diploma / B.Sc. Civil"],
  specEngineering: ["بكالوريوس هندسة معتمد","B.Sc. Engineering"],
  specMedical: ["بكالوريوس طب / صيدلة / تمريض","Medical / Pharmacy / Nursing Degree"],
  specAccounting: ["بكالوريوس تجارة وإدارة أعمال","B.Com Accounting & Business"],
  specEducation: ["بكالوريوس تربية / آداب","B.A. Education / Arts"],
  specIT: ["بكالوريوس حاسبات ومعلومات","B.Sc. Computer Science"],
  specHospitality: ["بكالوريوس سياحة وفنادق / دبلوم فندقي","Hospitality & Tourism Degree"],
  specSales: ["بكالوريوس تجارة وتسويق","B.Com Marketing & Sales"],
  specDriving: ["رخصة قيادة مهنية سارية","Valid Professional Driving License"],
  specTech: ["دبلوم فني صناعي وشهادات خبرة","Industrial Technical Diploma"],
  specAgriculture: ["بكالوريوس زراعة / طب بيطري","B.Sc. Agriculture / Vet Medicine"],
  specSafety: ["شهادة أوشا ونيبوش / بكالوريوس","OSHA / NEBOSH Certified"],
  specOilGas: ["بكالوريوس هندسة بترول / علوم","B.Sc. Petroleum / Science"],
  specAviation: ["أكاديمية الطيران / الأكاديمية البحرية","Aviation / Maritime Academy"],
  specLaw: ["ليسانس حقوق وقانون","LL.B. Bachelor of Laws"],
  specMedia: ["بكالوريوس إعلام وفنون","B.A. Media & Communication"],
  specDesign: ["بكالوريوس فنون تطبيقية / جميلة","B.F.A. Applied / Fine Arts"],
  specManufacturing: ["بكالوريوس هندسة إنتاج / دبلوم صناعي","Production Eng / Technical Diploma"],
  specTelecom: ["بكالوريوس هندسة اتصالات وإلكترونيات","B.Sc. Telecom & Electronics"],
  specRealEstate: ["بكالوريوس إدارة أعمال وتسويق","B.Sc. Business & Real Estate"],
  specBanking: ["بكالوريوس تجارة وتمويل واستثمار","B.Com Finance & Banking"],
  specBeauty: ["دبلوم تجميل وعناية معتمد","Certified Beauty & Care Diploma"],
  specSports: ["بكالوريوس تربية رياضية / علاج طبيعي","B.Sc. Sports / Physiotherapy"],
  specDomestic: ["شهادات خبرة وتدريب معتمدة","Verified Practical Training"],
  specTranslation: ["ليسانس ألسن / لغات وترجمة","B.A. Al-Alsun / Languages"],
  specScience: ["بكالوريوس علوم كيمياء / أحياء","B.Sc. Science & Labs"],
  specPublic: ["بكالوريوس اقتصاد وعلوم سياسية / آداب","B.A. Public Policy / Social Work"],
  specOther: ["مؤهل متخصص وخبرة عملية","Specialized Qualification"]
};

function generateSeedSeekers() {
  const list = [];
  const baseTime = new Date("2026-12-06T20:00:00Z").getTime();
  const futureFeaturedMs = new Date("2027-06-01T00:00:00Z").getTime();
  let counter = 0;

  for (const specKey of SPECIALTY_KEYS) {
    const profs = PROFESSIONS_BY_SECTOR[specKey] || [["متخصص مهني", "Specialist"]];
    const edu = SECTOR_EDU[specKey] || ["مؤهل عالٍ / فني", "Certified Qualification"];
    const perSector = 30;

    for (let i = 0; i < perSector; i++) {
      counter += 1;
      const prof = profs[i % profs.length];
      const useFemale = FEMALE_FRIENDLY_SECTORS.has(specKey) && i % 3 === 1;
      const fnArr = useFemale ? FIRST_NAMES_F : FIRST_NAMES_M;
      const fn = fnArr[(counter * 3 + i) % fnArr.length];
      const mn = FIRST_NAMES_M[(counter * 5 + i) % FIRST_NAMES_M.length];
      const ln = LAST_NAMES[(counter * 7 + i) % LAST_NAMES.length];
      const city = SEEKER_CITIES[(counter + i * 2) % SEEKER_CITIES.length];
      const expYrs = 2 + ((counter * 3 + i) % 11);
      const isFeatured = i < 3;
      const idStr = `sk-${String(counter).padStart(4, "0")}`;
      const fullNameAr = `${fn[0]} ${mn[0]} ${ln[0]}`;
      const fullNameEn = `${fn[1]} ${mn[1]} ${ln[1]}`;

      list.push({
        id: idStr,
        category: "seeker",
        isSeed: true,
        isDemo: true,
        posterId: `seed-${idStr}`,
        specialty: specKey,
        featured: isFeatured,
        featuredUntilMs: isFeatured ? futureFeaturedMs : 0,
        title: { ar: prof[0], en: prof[1] },
        country: { ar: city[0], en: city[1] },
        salary: { ar: `${expYrs} سنوات خبرة`, en: `${expYrs} yrs exp` },
        requirements: {
          ar: `خبرة عملية ${expYrs} سنوات في مجال ${prof[0]} وجاهز للعمل داخل مصر أو السفر للخارج فوراً.`,
          en: `${expYrs} years of hands-on experience as ${prof[1]}; ready for local or overseas opportunities.`
        },
        phone: "",
        email: "",
        contactPrefs: { whatsapp: false, gmail: false, phone: false, chat: true },
        portfolio: {
          fullName: { ar: fullNameAr, en: fullNameEn },
          jobTitle: { ar: prof[0], en: prof[1] },
          specialty: specKey,
          experienceYears: expYrs,
          education: { ar: edu[0], en: edu[1] },
          languages: {
            ar: expYrs >= 6 ? "العربية، الإنجليزية (جيد جداً)" : "العربية، الإنجليزية (جيد)",
            en: expYrs >= 6 ? "Arabic, English (Very Good)" : "Arabic, English (Good)"
          },
          city: { ar: city[0], en: city[1] },
          phone: "",
          email: "",
          passportStatus: i % 5 === 0 ? "expired" : "valid",
          skills: {
            ar: `${prof[0]}، الالتزام بالمواعيد، العمل الجماعي، حل المشكلات`,
            en: `${prof[1]}, Time Management, Teamwork, Problem Solving`
          },
          bio: {
            ar: `متخصص في ${prof[0]} بخبرة ${expYrs} سنوات في تنفيذ المهام باحترافية وجودة عالية، وجاهز للانضمام لبيئة عمل جادة.`,
            en: `Experienced ${prof[1]} with ${expYrs} years of proven delivery, ready to join leading teams.`
          },
          experiences: [
            { role: prof[0], company: "شركة قطاع خاص رائدة", period: `${2026 - Math.min(expYrs, 5)} - 2026` }
          ],
          certificates: [
            { title: `دورة احترافية في ${prof[0]}`, issuer: "معتمد", year: "2025" }
          ],
          photoBase64: ""
        },
        createdAtMs: baseTime - counter * 3600000
      });
    }
  }
  return list;
}

export const SEED_SEEKERS = generateSeedSeekers();

// v31: إضافة القطاعات الجديدة لقوائم الاختيار (بعد توليد البيانات التجريبية عشان ما يتولدش لها باحثين وهميين)
for (const k of EXTRA_SPECIALTY_KEYS) {
  if (!SPECIALTY_KEYS.includes(k)) SPECIALTY_KEYS.splice(Math.max(0, SPECIALTY_KEYS.indexOf("specOther")), 0, k);
}
