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
  instapay: "afaq.eg@instapay",
  ewallet: "01000000000",
  bank: "حساب منصة آفاق - البنك الأهلي المصري"
};

// كتالوج واسع للمهن والتخصصات والمؤهلات (AR / EN) مع دعم الإدخال المفتوح لأي مهنة عالمية
export const GLOBAL_PROFESSIONS = [
  ["مشرف تنفيذ ومقاولات","Site Execution Supervisor"],["مراقب تشطيبات وديكور","Finishing Foreman"],["مساح أراضي ومواقع","Land Surveyor"],["فورمان نجارة مسلحة","Formwork Foreman"],["فورمان حدادة مسلحة","Steel Fixing Foreman"],["نجار مسلح","Shuttering Carpenter"],["حداد مسلح","Steel Fixer"],["فني محارة وبياض","Plasterer"],["فني دهانات ونقاشة","Painter & Decorator"],["فني سيراميك ورخام وبورسلين","Marble & Tile Setter"],["فني جبس بورد وأسقف معلقة","Gypsum Board Tech"],["فني ألوميتال وزجاج","Aluminum & Glass Tech"],["فني عزل مائي وحراري","Waterproofing Tech"],["عامل بناء ومعمار","Mason / Bricklayer"],
  ["مهندس مدني موقع","Civil Site Engineer"],["مهندس مدني إنشائي","Structural Engineer"],["مهندس معماري","Architect"],["مهندس تصميم داخلي","Interior Architect"],["مهندس كهرباء قوى","Electrical Power Engineer"],["مهندس ميكانيكا وتكييف HVAC","Mechanical HVAC Engineer"],["مهندس مكتب فني","Technical Office Engineer"],["مهندس حصر كميات QS","Quantity Surveyor (QS)"],["مهندس تخطيط ومشاريع","Planning Engineer"],["مهندس طرق وكباري","Roads & Bridges Engineer"],["مهندس BIM وريفيت","BIM / Revit Engineer"],["مهندس صناعي وإنتاج","Industrial Engineer"],["مهندس طاقة شمسية","Solar Energy Engineer"],["رسام هندسي أوتوكاد","AutoCAD Draftsman"],
  ["طبيب عام وممارس","General Practitioner"],["طبيب باطنة وطوارئ","Internal Medicine & ER Doctor"],["طبيب جراحة عامة","General Surgeon"],["طبيب أطفال","Pediatrician"],["طبيب نساء وتوليد","OB/GYN Doctor"],["طبيب عظام","Orthopedic Surgeon"],["طبيب قلب وأوعية دموية","Cardiologist"],["طبيب جلدية وتجميل","Dermatologist"],["طبيب عيون","Ophthalmologist"],["طبيب تخدير وعناية مركزة","Anesthesiologist / ICU"],["طبيب أسنان","Dentist"],["طبيب نفسي","Psychiatrist"],["صيدلي إكلينيكي ومبيعات","Pharmacist"],["أخصائي تمريض","Registered Nurse"],["فني أشعة","Radiology Tech"],["أخصائي تحاليل طبية","Medical Lab Technologist"],["فني أسنان","Dental Technician"],["مسعف وطوارئ","Paramedic / EMT"],["أخصائي تغذية علاجية","Clinical Nutritionist"],
  ["محاسب عام","General Accountant"],["محاسب مالي أول","Senior Financial Accountant"],["محاسب تكاليف ومخازن","Cost & Inventory Accountant"],["محاسب ضرائب ومراجعة","Tax & Audit Accountant"],["مدير مالي CFO","Finance Manager / CFO"],["أخصائي موارد بشرية HR","HR Specialist"],["مدير موارد بشرية","HR Manager"],["مدير إداري وتشغيل","Operations Manager"],["مدير مشاريع PMP","Project Manager"],["سكرتيرة تنفيذية","Executive Secretary"],["مدخل بيانات","Data Entry Clerk"],["أمين خزينة","Cashier / Treasurer"],
  ["معلم لغة إنجليزية","English Teacher"],["معلم لغة عربية","Arabic Teacher"],["معلم رياضيات Math","Mathematics Teacher"],["معلم علوم وكيمياء وفيزياء","Science / Physics / Chemistry Teacher"],["معلم أحياء","Biology Teacher"],["معلم حاسب آلي","Computer Science Teacher"],["معلم رياض أطفال ومونتيسوري","KG & Montessori Teacher"],["معلم لغة فرنسية / ألمانية","French / German Teacher"],["أخصائي تخاطب وتربية خاصة","Speech & Special Ed Therapist"],["محفظ قرآن وتربية إسلامية","Quran & Islamic Teacher"],["محاضر جامعي","University Lecturer"],["مدرب تنمية مهارات","Skills Trainer"],
  ["مطور مواقع Full-Stack","Full-Stack Developer"],["مطور واجهات Front-End","Front-End Developer"],["مطور خوادم Back-End","Back-End Developer"],["مطور تطبيقات موبايل","Mobile App Developer"],["مهندس ذكاء اصطناعي AI","AI & ML Engineer"],["محلل وعلوم بيانات","Data Analyst / Scientist"],["مهندس أمن سيبراني","Cybersecurity Engineer"],["مهندس حوسبة سحابية DevOps","Cloud / DevOps Engineer"],["مهندس شبكات ودعم فني IT","IT Support & Network Engineer"],["مهندس اختبار برمجيات QA","QA Software Tester"],["مصمم واجهات UI/UX","UI/UX Designer"],["أخصائي سيو وتسويق رقمي","SEO & Digital Marketer"],
  ["شيف عمومي شرقي وغربي","Executive Chef"],["شيف حلواني ومخبوزات","Pastry & Bakery Chef"],["شيف مشويات وبيتزا","Grill & Pizza Chef"],["باريستا قهوة مختصة","Specialty Coffee Barista"],["مقدم طعام (ويتر / كابتن)","Waiter / Captain"],["موظف استقبال فنادق","Hotel Receptionist"],["مدير مطعم وأغذية ومشروبات","F&B / Restaurant Manager"],["مشرف إشراف داخلي فنادق","Housekeeping Supervisor"],["مرشد سياحي","Tour Guide"],["موظف حجوزات سياحة وطيران","Travel & Ticketing Agent"],
  ["مندوب مبيعات خارجية","Outdoor Sales Rep"],["موظف مبيعات معارض","Retail Sales Associate"],["مدير مبيعات وتطوير أعمال","Sales Manager"],["ميديا باير وإعلانات","Media Buyer"],["ممثل خدمة عملاء وكول سنتر","Customer Service / Call Center"],["مودريشن سوشيال ميديا","Social Media Moderator"],["مندوب دعاية طبية","Medical Sales Rep"],["مسؤول حسابات عملاء","Account Manager"],
  ["سائق نقل ثقيل وتريلا (أولى)","Heavy Truck & Trailer Driver"],["سائق رخصة ثانية / مهنية","Commercial Driver"],["سائق خاص وتنفيذي","Private Executive Driver"],["سائق باص وسياحة","Bus & Coach Driver"],["سائق كلارك ورافعة شوكية","Forklift Operator"],["مشغل حفار ولودر وجريدر","Excavator & Loader Operator"],["مشغل ونش برجي وموبايل كرين","Crane Operator"],["مندوب توصيل وطلبات","Delivery Courier"],
  ["فني تكييف وتبريد مركزي","HVAC & Refrigeration Tech"],["كهربائي سلسيون ومباني","Building Electrician"],["كهربائي كنترول وPLC","Industrial PLC Electrician"],["فني سباكة وصحية","Plumber / Pipefitter"],["ميكانيكي سيارات بنزين وديزل","Auto & Diesel Mechanic"],["كهربائي سيارات حديثة","Auto Electrician"],["فني سمكرة ودهان سيارات","Auto Body & Paint Tech"],["فني لحام 6G وأرجون","Certified 6G / TIG Welder"],["نجار أثاث وموبيليا","Furniture Carpenter"],["فني مصاعد وسلالم كهربائية","Elevator Technician"],["فني صيانة أجهزة منزلية","Appliance Repair Tech"],["فني صيانة موبايلات وكمبيوتر","Mobile & PC Repair Tech"],["حداد كريتال","Metal Fabricator"],["فني خراطة وCNC","CNC Machinist"],
  ["مهندس زراعي لاندسكيب","Landscape Agricultural Engineer"],["مهندس صوبات وزراعة محمية","Greenhouse Engineer"],["مهندس إنتاج نباتي","Agronomist"],["طبيب بيطري","Veterinarian"],["مشرف مزارع دواجن وألبان","Poultry & Dairy Supervisor"],["فني شبكات ري حديث","Irrigation Systems Tech"],["بستاني وتنسيق حدائق","Gardener / Landscaper"],["أخصائي سلامة وجودة أغذية","Food Safety Specialist"],
  ["أخصائي سلامة وصحة مهنية HSE","HSE Safety Officer (OSHA)"],["مشرف مخازن وأمين مستودع","Warehouse Supervisor"],["أخصائي سلاسل إمداد ومشتريات","Supply Chain & Procurement"],["مخلص جمركي","Customs Clearance Broker"],["مشرف أمن وحراسة منشآت","Security Supervisor"],["مراقب ومهندس جودة QC/QA","Quality Control Inspector"],["فني إطفاء وطوارئ","Firefighter & Emergency Tech"],
  ["مهندس بترول وحفر","Petroleum & Drilling Engineer"],["مهندس تكرير وبتروكيماويات","Petrochemical Engineer"],["جيولوجي استكشاف وتعدين","Mining Geologist"],["فني أجهزة قياس وتحكم","Instrumentation Tech"],["مهندس محطات كهرباء وتوربينات","Power Plant Engineer"],
  ["طيار تجاري","Commercial Pilot"],["مهندس صيانة طائرات","Aircraft Maintenance Engineer"],["مضيف طيران","Flight Attendant"],["ضابط بحري وقبطان","Marine Officer / Captain"],["مهندس بحري سفن","Marine Engineer"],["منسق شحن بحري وجوي","Freight Coordinator"],
  ["مستشار قانوني وعقود","Corporate Legal Counsel"],["محامي تقاضي وشركات","Corporate Lawyer"],["معقب وعلاقات حكومية PRO","Government Relations (PRO)"],["أخصائي امتثال وحوكمة","Compliance Officer"],
  ["مصور فوتوغرافي وفيديو","Photographer & Videographer"],["مونتير فيديو وموشن جرافيك","Video Editor & Motion Designer"],["معلق صوتي ومذيع","Voice-Over & Presenter"],["مهندس صوت وإضاءة","Audio & Lighting Engineer"],["صانع محتوى ومدير قنوات","Content Producer"],
  ["مصمم جرافيك وهوية","Graphic Designer"],["مصمم ثلاثي الأبعاد 3D","3D Visualizer"],["مصمم أزياء وباترون","Fashion Designer"],["ترزي وخياط محترف","Master Tailor"],["مصمم ديكور ومعارض","Exhibition Designer"],
  ["مدير مصنع وإنتاج","Production Manager"],["مهندس صيانة مصانع","Factory Maintenance Engineer"],["فني حقن بلاستيك","Plastic Injection Tech"],["مشرف مصانع نسيج وملابس","Garment Line Supervisor"],["فني طباعة أوفست وتغليف","Printing & Packaging Tech"],
  ["مهندس اتصالات وشبكات 5G","Telecom 5G Engineer"],["فني ألياف ضوئية فايبر","Fiber Optic Tech"],["فني كاميرات وتيار خفيف","CCTV & Low Current Tech"],["مهندس إلكترونيات IoT","Electronics & IoT Engineer"],
  ["مستشار مبيعات عقارية","Real Estate Consultant"],["مدير إدارة أملاك ومرافق FM","Facilities Manager (FM)"],["مثمن ومقيم عقاري","Real Estate Appraiser"],
  ["موظف بنك وائتمان","Banking & Credit Analyst"],["محلل مالي واستثمار","Investment Analyst"],["وسيط تأمين طبي وعام","Insurance Broker"],
  ["حلاق رجالي محترف","Men's Barber"],["خبيرة تجميل ومكياج","Makeup Artist"],["أخصائية بشرة وليزر","Skincare & Laser Specialist"],["أخصائي مساج وسبا","Spa Therapist"],
  ["أخصائي علاج طبيعي","Physiotherapist"],["مدرب لياقة بدنية وجيم","Personal Fitness Trainer"],["مدرب سباحة ومنقذ","Swimming Coach & Lifeguard"],
  ["مربية أطفال (ناني)","Nanny / Childcare"],["جليسة ومرافقة كبار سن","Elderly Caregiver"],["مدبرة منزل وطباخة","Housekeeper & Home Cook"],["فني نظافة ومكافحة حشرات","Cleaning & Pest Control Tech"],
  ["مترجم قانوني وتجاري معتمد","Certified Legal Translator"],["مترجم فوري مؤتمرات","Conference Interpreter"],["كاتب محتوى وإعلانات","Copywriter"],["مدقق لغوي","Proofreader"],
  ["كيميائي معامل ومصانع","Industrial / Lab Chemist"],["أخصائي ميكروبيولوجي","Microbiologist"],["أخصائي تحلية ومعالجة مياه","Water Treatment Specialist"],["فني مختبر تربة وخرسانة","Soil & Concrete Lab Tech"],
  ["منسق مشاريع تنموية NGO","NGO Project Coordinator"],["منظم مؤتمرات وفعاليات","Event Planner"],["أخصائي علاقات عامة PR","Public Relations Officer"],["فني بصريات ونظارات","Optician"],["صائغ وخبير ذهب","Goldsmith & Jeweler"],
  // المؤهلات الدراسية للبحث
  ["مؤهل بكالوريوس / ليسانس","Bachelor's Degree"],["مؤهل ماجستير / دكتوراه","Master's / PhD Degree"],["مؤهل دبلوم فني صناعي","Industrial Technical Diploma"],["مؤهل دبلوم تجارة / زراعة","Commercial / Agricultural Diploma"],["مؤهل معهد فني فوق متوسط","Higher Technical Institute"],["ثانوية عامة / بدون مؤهل عالٍ","High School / Vocational"]
];

// الكورسات الأربعة الأساسية (منتصف يناير 2027 - أسعار سوق مخفضة)
export const SEED_COURSES = [
  {
    id: "crs-english", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq",
    title: { ar: "كورس اللغة الإنجليزية للمحادثة والعمل والسفر", en: "English for Work, Interviews & Travel" },
    startDate: "2027-01-15", priceEGP: 650, marketPriceEGP: 1400,
    duration: { ar: "6 أسابيع (أونلاين تفاعلي + شهادة معتمدة)", en: "6 Weeks (Interactive Online + Verified Certificate)" },
    body: { ar: "تأهيل عملي للمحادثة ومقابلات العمل بالخارج ومصطلحات الشغل اليومية بدون تعقيد.", en: "Practical training for workplace conversation, job interviews abroad, and daily communication." }
  },
  {
    id: "crs-osha", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq",
    title: { ar: "كورس السلامة والصحة المهنية (الأوشا OSHA - 30 ساعة)", en: "Occupational Safety & Health (OSHA 30-Hour)" },
    startDate: "2027-01-16", priceEGP: 950, marketPriceEGP: 2000,
    duration: { ar: "4 أسابيع (إنشاءات وصناعات عامة + شهادة)", en: "4 Weeks (Construction & General Industry + Cert)" },
    body: { ar: "مطلوب بقوة في المقاولات والمصانع والخليج: تقييم المخاطر، العمل على ارتفاعات، والحرائق.", en: "High demand in contracting, factories, and Gulf jobs: risk assessment, working at heights, and fire safety." }
  },
  {
    id: "crs-firstaid", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq",
    title: { ar: "كورس الإسعافات الأولية والطوارئ المهنية", en: "First Aid & Workplace Emergency Response" },
    startDate: "2027-01-18", priceEGP: 400, marketPriceEGP: 850,
    duration: { ar: "أسبوعان (تطبيق عملي + شهادة معتمدة)", en: "2 Weeks (Practical Training + Verified Certificate)" },
    body: { ar: "التعامل السريع مع حالات الإغماء والحروق والكسور والإنعاش القلبي CPR وإصابات مواقع العمل.", en: "Fast response for fainting, burns, fractures, CPR, and workplace injuries." }
  },
  {
    id: "crs-entrepreneurship", type: "course", isSeed: true, cancelled: false, approvalStatus: "approved",
    providerName: "منصة آفاق | Afaq",
    title: { ar: "كورس ريادة الأعمال وإدارة المشاريع الصغيرة", en: "Entrepreneurship & Small Business Management" },
    startDate: "2027-01-20", priceEGP: 600, marketPriceEGP: 1300,
    duration: { ar: "4 أسابيع (دراسة جدوى + خطة تسويق + شهادة)", en: "4 Weeks (Feasibility Study + Marketing + Cert)" },
    body: { ar: "إزاي تبدأ مشروعك برأس مال مناسب، تحسب التكلفة والربح صح، وتسوّق لخدمتك أو منتجك بنجاح.", en: "How to launch a lean business, calculate costs and margins accurately, and market effectively." }
  }
];

// 10 نصائح موسّعة للسفر والتوظيف الآمن
export const SEED_ADVICE = [
  {
    id: "adv-1", type: "advice", isSeed: true,
    title: { ar: "1. لا تدفع أي مبالغ قبل استلام العقد الموثّق", en: "1. Never Pay Fees Before Receiving a Verified Contract" },
    body: { ar: "تأكد من رقم ترخيص شركة إلحاق العمالة، وقانوناً الحد الأقصى للعمولة هو 2% من راتب السنة الأولى فقط بعد استلام العقد الموثّق.", en: "Verify the agency license number. By law, commission cannot exceed 2% of first-year salary after contract receipt." }
  },
  {
    id: "adv-2", type: "advice", isSeed: true,
    title: { ar: "2. راجع بنود السكن والانتقالات والتأمين الطبي", en: "2. Review Housing, Transport & Medical Insurance Clauses" },
    body: { ar: "قبل توقيع أي عقد عمل بالخارج، تأكد من وضوح الراتب الأساسي، بدل السكن، المواصلات، التذاكر السنوية، والتأمين الطبي.", en: "Before signing, confirm basic salary, housing allowance, transport, annual flights, and medical insurance are clearly written." }
  },
  {
    id: "adv-3", type: "advice", isSeed: true,
    title: { ar: "3. تأكد من صلاحية جواز السفر (أكثر من 6 أشهر)", en: "3. Check Passport Validity (Over 6 Months Remaining)" },
    body: { ar: "معظم السفارات ترفض إصدار التأشيرة إذا كانت صلاحية الجواز أقل من 6 أشهر؛ جدّد جوازك مبكراً وتأكد من مطابقة الاسم بالإنجليزي لشهاداتك.", en: "Most embassies require at least 6 months validity; renew early and ensure English name spelling matches your degrees." }
  },
  {
    id: "adv-4", type: "advice", isSeed: true,
    title: { ar: "4. افهم طبيعة ساعات العمل والعمل الإضافي (الأوفر تايم)", en: "4. Clarify Working Hours, Days Off & Overtime Pay" },
    body: { ar: "اسأل بوضوح عن ساعات الدوام اليومي، يوم الراحة الأسبوعي، وكيفية احتساب ساعات العمل الإضافي وفترة التجربة.", en: "Clarify daily shift length, weekly rest days, overtime rate, and probation period terms in advance." }
  },
  {
    id: "adv-5", type: "advice", isSeed: true,
    title: { ar: "5. تحقق من صحة التأشيرة ومسمى المهنة قبل السفر", en: "5. Verify Visa Authenticity & Job Title Before Departure" },
    body: { ar: "تأكد إلكترونياً من صدور التأشيرة على الموقع الرسمي لدولة السفر، وراجع مطابقة المهنة المكتوبة عليها لطبيعة عملك الفعلي.", en: "Verify your visa online via the destination country's official portal and check that the listed profession matches your role." }
  },
  {
    id: "adv-6", type: "advice", isSeed: true,
    title: { ar: "6. لا تسلّم جواز سفرك لغير الجهات الرسمية المخوّلة", en: "6. Protect Your Passport & Official Documents" },
    body: { ar: "عند تسليم الجواز لمكتب إلحاق عمالة مرخّص لإنهاء التأشيرة، احصل دائماً على إيصال استلام رسمي مختوم ببيانات المكتب.", en: "When handing your passport to a licensed agency for visa stamping, always get an official stamped receipt." }
  },
  {
    id: "adv-7", type: "advice", isSeed: true,
    title: { ar: "7. جهّز تصديقات شهاداتك وأوراقك الرسمية مبكراً", en: "7. Complete Degree Attestations Early" },
    body: { ar: "تأكد من استكمال تصديقات وزارة الخارجية والملحقية الثقافية والغرفة التجارية لشهادات التخرج والخبرة قبل موعد السفر بوقت كافٍ.", en: "Finish MOFA, cultural attaché, and embassy attestations for degrees and experience letters well ahead of travel." }
  },
  {
    id: "adv-8", type: "advice", isSeed: true,
    title: { ar: "8. احتفظ بنسخ رقمية ومطبوعة لكل أوراقك المهمة", en: "8. Keep Digital & Printed Copies of All Papers" },
    body: { ar: "احتفظ على موبايلك وإيميلك بصور واضحة من الجواز، العقد، التأشيرة، الفحص الطبي، وتذكرة الطيران للطوارئ.", en: "Store clear scans of your passport, contract, visa, medical report, and ticket on your phone and email." }
  },
  {
    id: "adv-9", type: "advice", isSeed: true,
    title: { ar: "9. استعد لمقابلة العمل بأمثلة عملية وCV نظيف", en: "9. Prepare Real Work Examples & a Clean Bilingual CV" },
    body: { ar: "جهّز بورتفوليو واضحاً باللغتين العربية والإنجليزية على آفاق، واشرح في المقابلة المشاريع والمهام التي أنجزتها بالأرقام.", en: "Keep your bilingual Afaq portfolio updated and walk interviewers through concrete projects you delivered." }
  },
  {
    id: "adv-10", type: "advice", isSeed: true,
    title: { ar: "10. ادرس تكلفة المعيشة في بلد السفر قبل قبول العرض", en: "10. Research Living Costs Before Accepting an Offer" },
    body: { ar: "قارن صافي الراتب مع تكاليف السكن والطعام والمواصلات في المدينة التي ستسافر إليها للتأكد أن العرض مناسب ومجزٍ فعلاً.", en: "Compare net salary against local rent, food, and transport costs in the destination city before accepting." }
  }
];

export const SEED_FEATURED = [
  {
    id: "feat-1", type: "featured", isSeed: true,
    title: { ar: "حجز مبكر لكورسات يناير 2027 بأسعار مخفضة", en: "Early Booking for Jan 2027 Courses at Discounted Rates" },
    body: { ar: "احجز مكانك الآن في الإنجليزي والأوشا والإسعافات الأولية وريادة الأعمال بشهادات معتمدة تنزل تلقائياً في بورتفوليوك بكود QR.", en: "Reserve your seat in English, OSHA, First Aid, and Entrepreneurship with QR certificates added directly to your portfolio." }
  },
  {
    id: "feat-2", type: "featured", isSeed: true,
    title: { ar: "هل تبحث شركتك عن عمالة مدربة ومتخصصين؟", en: "Looking for Trained Workers or Specialists?" },
    body: { ar: "استخدم زر (اطلب عمالة / متخصصين من آفاق) وسنتولى ترشيح أفضل الكفاءات والتواصل معك مباشرة.", en: "Use (Request Workers / Specialists from Afaq) and we will match vetted talent directly." }
  }
];

// قائمة مكاتب إلحاق العمالة (الاسم + العنوان + نبذة فقط، بدون تفعيل وبدون علامة صح وبدون منشورات)
const RAW_AGENCIES = [
  ["ag-01","شركة القاهرة لإلحاق العمالة بالخارج","Cairo Overseas Recruitment","القاهرة - مدينة نصر","Cairo - Nasr City"],
  ["ag-02","شركة النيل الدولي لإلحاق العمالة بالخارج","Al-Nil International Recruitment","الجيزة - المهندسين","Giza - Mohandessin"],
  ["ag-03","شركة المعالي لإلحاق العمالة بالخارج","Al-Maali Overseas Recruitment","القاهرة - مصر الجديدة","Cairo - Heliopolis"],
  ["ag-04","شركة الرواد لإلحاق العمالة بالخارج","Al-Rowad Overseas Staffing","القاهرة - وسط البلد","Cairo - Downtown"],
  ["ag-05","شركة النخبة للتوظيف بالخارج","Al-Nokhba Overseas Employment","الجيزة - الدقي","Giza - Dokki"],
  ["ag-06","شركة الفرسان لإلحاق العمالة بالخارج","Al-Forsan Manpower Services","القاهرة - المعادي","Cairo - Maadi"],
  ["ag-07","شركة الإسكندرية للسفر وإلحاق العمالة","Alexandria Travel & Manpower","الإسكندرية - سموحة","Alexandria - Smouha"],
  ["ag-08","شركة الدلتا لإلحاق العمالة بالخارج","Delta Overseas Recruitment","الدقهلية - المنصورة","Dakahlia - Mansoura"],
  ["ag-09","شركة الخليج العربي لإلحاق العمالة","Arabian Gulf Manpower","الجيزة - الهرم","Giza - Haram"],
  ["ag-10","شركة السلام للتوظيف الخارجي","Al-Salam International Staffing","القاهرة - شبرا","Cairo - Shubra"],
  ["ag-11","شركة المتحدة لإلحاق العمالة بالخارج","United Overseas Recruitment","الإسكندرية - محطة الرمل","Alexandria - Raml Station"],
  ["ag-12","شركة الأفق للسفر والتوظيف بالخارج","Al-Ofok Overseas Employment","القاهرة - عين شمس","Cairo - Ain Shams"],
  ["ag-13","شركة الشرق الأوسط لإلحاق العمالة","Middle East Manpower Agency","الجيزة - فيصل","Giza - Faisal"],
  ["ag-14","شركة العالمية للتوظيف الدولي","Al-Alamiya International Recruitment","الشرقية - الزقازيق","Sharqia - Zagazig"],
  ["ag-15","شركة الهلال لإلحاق العمالة بالخارج","Al-Helal Overseas Recruitment","الغربية - طنطا","Gharbia - Tanta"],
  ["ag-16","شركة الصعيد للتوظيف وإلحاق العمالة","Upper Egypt Overseas Staffing","أسيوط - حي شرق","Assiut - East District"],
  ["ag-17","شركة الماسة لإلحاق العمالة بالخارج","Al-Masa Manpower Services","القاهرة - حدائق القبة","Cairo - Hadayek El-Kobba"],
  ["ag-18","شركة الثقة للتوظيف الدولي","Al-Theqa International Recruitment","الجيزة - العجوزة","Giza - Agouza"],
  ["ag-19","شركة النور لإلحاق العمالة بالخارج","Al-Nour Overseas Staffing","المنوفية - شبين الكوم","Menoufia - Shebin El-Kom"],
  ["ag-20","شركة المستقبل لإلحاق العمالة بالخارج","Al-Mostakbal Overseas Recruitment","القليوبية - بنها","Qalyubia - Banha"]
];

export const SEED_AGENCIES = RAW_AGENCIES.map((r) => ({
  id: r[0],
  officeType: "agency",
  verified: false,
  activated: false,
  name: { ar: r[1], en: r[2] },
  city: { ar: r[3], en: r[4] },
  about: {
    ar: "مكتب إلحاق عمالة بالخارج مدرج في دليل آفاق (الصفحة لم تُفعّل بعد من قِبل المكتب).",
    en: "Overseas recruitment agency listed on Afaq (page not yet activated by the office)."
  }
}));

// بدون منشورات افتراضية للمكاتب، ومكاتب السياحة والخدمات فارغة مبدئياً
export const SEED_AGENCY_POSTS = [];
export const SEED_TOURISM_OFFICES = [];
export const SEED_SERVICE_OFFICES = [];

export const SEED_AFAQ_JOBS = [
  {
    id: "afaq-job-01", isSeed: true, category: "afaq", posterId: "afaq-admin",
    posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" },
    posterVerified: true, specialty: "specConstruction",
    title: { ar: "مطلوب مشرفين تنفيذ ومراقبين تشطيبات (عبر آفاق)", en: "Site & Finishing Supervisors Needed (via Afaq)" },
    country: { ar: "مصر - القاهرة الجديدة", en: "Egypt - New Cairo" },
    salary: { ar: "18,000 - 24,000 ج.م", en: "18,000 - 24,000 EGP" },
    requirements: { ar: "خبرة لا تقل عن 5 سنوات في تنفيذ الفيلات والتشطيبات، الترشح والمقابلة عبر إدارة منصة آفاق.", en: "Min 5 years experience in villas & finishing execution. Shortlisting via Afaq management." },
    createdAtMs: 1732806000000
  },
  {
    id: "afaq-job-02", isSeed: true, category: "afaq", posterId: "afaq-admin",
    posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" },
    posterVerified: true, specialty: "specSafety",
    title: { ar: "مطلوب أخصائيين سلامة وصحة مهنية HSE (عبر آفاق)", en: "HSE Safety Officers Needed (via Afaq)" },
    country: { ar: "السعودية - الرياض ونيوم", en: "Saudi Arabia - Riyadh & NEOM" },
    salary: { ar: "5,500 ريال + سكن وتأمين", en: "5,500 SAR + Housing & Insurance" },
    requirements: { ar: "شهادة أوشا معتمدة وخبرة بالمواقع الإنشائية، التقديم عبر بورتفوليوك على آفاق.", en: "Certified OSHA and construction site experience. Apply with your Afaq portfolio." },
    createdAtMs: 1732805500000
  }
];

export const SEED_SEEKERS = [
  {
    id: "sk-01", category: "seeker", isSeed: true, posterId: "seed-sk-01", specialty: "specConstruction",
    title: { ar: "مشرف تنفيذ ومقاولات", en: "Site Execution Supervisor" },
    country: { ar: "القاهرة", en: "Cairo" }, salary: { ar: "9 سنوات خبرة", en: "9 yrs exp" },
    requirements: { ar: "خبرة 9 سنوات في الإشراف على تنفيذ الفيلات والأبراج السكنية والتشطيبات الكاملة.", en: "9 years overseeing residential villas, towers, and turnkey finishing." },
    phone: "01012340101", email: "ahmed.site@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "أحمد محمود سالم", en: "Ahmed Mahmoud Salem" },
      jobTitle: { ar: "مشرف تنفيذ ومقاولات", en: "Site Execution Supervisor" },
      specialty: "specConstruction", experienceYears: 9,
      education: { ar: "بكالوريوس هندسة مدنية", en: "B.Sc. Civil Engineering" },
      languages: { ar: "العربية، الإنجليزية (جيد جداً)", en: "Arabic, English (Very Good)" },
      city: { ar: "القاهرة", en: "Cairo" }, phone: "01012340101", email: "ahmed.site@gmail.com",
      passportStatus: "valid",
      skills: { ar: "قراءة اللوحات، الإشراف الميداني، استلام الأعمال", en: "Blueprint Reading, Site Supervision, Handover" },
      bio: { ar: "خبرة 9 سنوات في الإشراف على تنفيذ الفيلات والأبراج السكنية والتشطيبات الكاملة.", en: "9 years overseeing residential villas, towers, and turnkey finishing." },
      experiences: [{ role: "مشرف تنفيذ أول", company: "شركة النيل للمقاولات", period: "2021 - 2026" }],
      certificates: [{ title: "OSHA 30-Hour Construction", issuer: "OSHA", year: "2025" }],
      photoBase64: ""
    },
    createdAtMs: 1732800000000
  },
  {
    id: "sk-02", category: "seeker", isSeed: true, posterId: "seed-sk-02", specialty: "specMedical",
    title: { ar: "طبيب باطنة وطوارئ", en: "Internal Medicine & ER Doctor" },
    country: { ar: "القاهرة", en: "Cairo" }, salary: { ar: "6 سنوات خبرة", en: "6 yrs exp" },
    requirements: { ar: "طبيب باطنة وطوارئ حاصل على ترخيص البروميتريك وجاهز للسفر فوراً.", en: "Internal medicine & ER physician with Prometric ready to relocate." },
    phone: "01033110301", email: "youssef.dr@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "د. يوسف عادل الشناوي", en: "Dr. Youssef Adel El-Shenawy" },
      jobTitle: { ar: "طبيب باطنة وطوارئ", en: "Internal Medicine & ER Doctor" },
      specialty: "specMedical", experienceYears: 6,
      education: { ar: "بكالوريوس الطب والجراحة", en: "MBBCh Medicine & Surgery" },
      languages: { ar: "العربية، الإنجليزية (ممتاز)", en: "Arabic, English (Fluent)" },
      city: { ar: "القاهرة", en: "Cairo" }, phone: "01033110301", email: "youssef.dr@gmail.com",
      passportStatus: "valid",
      skills: { ar: "طوارئ، رعاية مركزة، تشخيص، بروميتريك", en: "Emergency, ICU, Diagnostics, Prometric" },
      bio: { ar: "طبيب باطنة وطوارئ حاصل على ترخيص البروميتريك وجاهز للسفر فوراً.", en: "Internal medicine & ER physician with Prometric ready to relocate." },
      experiences: [{ role: "طبيب مقيم طوارئ", company: "مستشفى السلام التخصصي", period: "2020 - 2026" }],
      certificates: [{ title: "BLS & ACLS Provider", issuer: "AHA", year: "2025" }],
      photoBase64: ""
    },
    createdAtMs: 1732799000000
  },
  {
    id: "sk-03", category: "seeker", isSeed: true, posterId: "seed-sk-03", specialty: "specIT",
    title: { ar: "مطور مواقع وتطبيقات Full-Stack", en: "Full-Stack Web Developer" },
    country: { ar: "الجيزة", en: "Giza" }, salary: { ar: "5 سنوات خبرة", en: "5 yrs exp" },
    requirements: { ar: "بناء تطبيقات الويب والموبايل الحديثة وربط قواعد البيانات السحابية.", en: "Building modern web/PWA apps and scalable cloud backends." },
    phone: "01099110601", email: "ziad.dev@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "م. زياد حسام الدين", en: "Ziad Hossam Eldin" },
      jobTitle: { ar: "مطور مواقع وتطبيقات Full-Stack", en: "Full-Stack Web Developer" },
      specialty: "specIT", experienceYears: 5,
      education: { ar: "بكالوريوس حاسبات ومعلومات", en: "B.Sc. Computer Science" },
      languages: { ar: "العربية، الإنجليزية (ممتاز)", en: "Arabic, English (Fluent)" },
      city: { ar: "الجيزة", en: "Giza" }, phone: "01099110601", email: "ziad.dev@gmail.com",
      passportStatus: "valid",
      skills: { ar: "JavaScript, React, Node.js, Firebase", en: "JavaScript, React, Node.js, Firebase" },
      bio: { ar: "بناء تطبيقات الويب والموبايل الحديثة وربط قواعد البيانات السحابية.", en: "Building modern web/PWA apps and scalable cloud backends." },
      experiences: [{ role: "Full-Stack Engineer", company: "TechBridge Egypt", period: "2022 - 2026" }],
      certificates: [{ title: "Full-Stack Web Engineering", issuer: "ITI", year: "2024" }],
      photoBase64: ""
    },
    createdAtMs: 1732798000000
  },
  {
    id: "sk-04", category: "seeker", isSeed: true, posterId: "seed-sk-04", specialty: "specAccounting",
    title: { ar: "محاسب مالي أول وتكاليف", en: "Senior Financial & Cost Accountant" },
    country: { ar: "الإسكندرية", en: "Alexandria" }, salary: { ar: "8 سنوات خبرة", en: "8 yrs exp" },
    requirements: { ar: "إعداد القوائم المالية والميزانيات وإقفال الحسابات على أنظمة ERP.", en: "Preparing financial statements, balance sheets, and ERP accounting." },
    phone: "01122334404", email: "waleed.acc@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "أ. وليد حمدي عزام", en: "Waleed Hamdy Azzam" },
      jobTitle: { ar: "محاسب مالي أول وتكاليف", en: "Senior Financial & Cost Accountant" },
      specialty: "specAccounting", experienceYears: 8,
      education: { ar: "بكالوريوس تجارة - شعبة محاسبة", en: "B.Com Accounting" },
      languages: { ar: "العربية، الإنجليزية (جيد جداً)", en: "Arabic, English (Very Good)" },
      city: { ar: "الإسكندرية", en: "Alexandria" }, phone: "01122334404", email: "waleed.acc@gmail.com",
      passportStatus: "valid",
      skills: { ar: "قوائم مالية، ضرائب، Odoo، SAP، إكسل متقدم", en: "Financial Statements, Tax, Odoo, SAP, Advanced Excel" },
      bio: { ar: "إعداد القوائم المالية والميزانيات وإقفال الحسابات على أنظمة ERP.", en: "Preparing financial statements, balance sheets, and ERP accounting." },
      experiences: [{ role: "محاسب أول", company: "المجموعة العربية للتجارة", period: "2019 - 2026" }],
      certificates: [{ title: "CMA Part 1", issuer: "IMA", year: "2024" }],
      photoBase64: ""
    },
    createdAtMs: 1732797000000
  },
  {
    id: "sk-05", category: "seeker", isSeed: true, posterId: "seed-sk-05", specialty: "specTech",
    title: { ar: "فني تكييف وتبريد مركزي", en: "Central HVAC & Refrigeration Technician" },
    country: { ar: "الدقهلية", en: "Dakahlia" }, salary: { ar: "9 سنوات خبرة", en: "9 yrs exp" },
    requirements: { ar: "صيانة وتركيب التكييفات المركزية والتشيلر وغرف التبريد بدقة عالية.", en: "Installing and maintaining central AC, chillers, and cold storage." },
    phone: "01233445505", email: "hany.hvac@gmail.com",
    contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
    portfolio: {
      fullName: { ar: "أ. هاني رفاعي محمد", en: "Hany Refaie Mohamed" },
      jobTitle: { ar: "فني تكييف وتبريد مركزي", en: "Central HVAC & Refrigeration Technician" },
      specialty: "specTech", experienceYears: 9,
      education: { ar: "دبلوم صنايع - قسم تبريد وتكييف", en: "Technical Diploma - HVAC" },
      languages: { ar: "العربية، الإنجليزية (أساسي)", en: "Arabic, English (Basic)" },
      city: { ar: "الدقهلية", en: "Dakahlia" }, phone: "01233445505", email: "hany.hvac@gmail.com",
      passportStatus: "valid",
      skills: { ar: "سبليت، VRF، تشيلر، شحن فريون، صيانة وقائية", en: "Split, VRF, Chillers, Maintenance" },
      bio: { ar: "صيانة وتركيب التكييفات المركزية والتشيلر وغرف التبريد بدقة عالية.", en: "Installing and maintaining central AC, chillers, and cold storage." },
      experiences: [{ role: "فني تكييف أول", company: "مراكز الصيانة الهندسية", period: "2018 - 2026" }],
      certificates: [{ title: "شهادة صيانة أنظمة VRF", issuer: "مركز التدريب المهني", year: "2023" }],
      photoBase64: ""
    },
    createdAtMs: 1732796000000
  }
];
