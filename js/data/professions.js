export const ALL_SPECIALTY_KEYS = [
  "specConstruction",
  "specEngineering",
  "specMedical",
  "specAccounting",
  "specEducation",
  "specIT",
  "specHospitality",
  "specSales",
  "specDriving",
  "specTech",
  "specAgriculture",
  "specSafety",
  "specOilGas",
  "specAviation",
  "specLaw",
  "specMedia",
  "specDesign",
  "specManufacturing",
  "specTelecom",
  "specRealEstate",
  "specBanking",
  "specBeauty",
  "specSports",
  "specDomestic",
  "specTranslation",
  "specScience",
  "specPublic",
  "specOther"
];

// كتالوج عالمي شامل (أكثر من 250 مهنة بالعربي والإنجليزي موزعة على 28 قطاع)
const RAW_PROFESSIONS = [
  // 1. الإنشاءات والمقاولات والتشطيبات
  ["specConstruction","مشرف تنفيذ ومقاولات","Site Execution Supervisor"],
  ["specConstruction","مراقب تشطيبات وديكور","Finishing Foreman"],
  ["specConstruction","مساح أراضي ومواقع","Land & Site Surveyor"],
  ["specConstruction","فورمان نجارة مسلحة","Formwork Carpentry Foreman"],
  ["specConstruction","فورمان حدادة مسلحة","Steel Fixing Foreman"],
  ["specConstruction","نجار مسلح","Shuttering Carpenter"],
  ["specConstruction","حداد مسلح","Steel Fixer"],
  ["specConstruction","فني محارة وبياض","Plasterer"],
  ["specConstruction","فني دهانات ونقاشة","Painter & Decorator"],
  ["specConstruction","فني سيراميك ورخام وبورسلين","Tile, Ceramic & Marble Setter"],
  ["specConstruction","فني جبس بورد وأسقف معلقة","Gypsum Board Technician"],
  ["specConstruction","فني ألوميتال وزجاج وواجهات","Aluminum & Glass Glazier"],
  ["specConstruction","فني عزل مائي وحراري","Waterproofing & Insulation Tech"],
  ["specConstruction","مقاول باطن","Subcontractor"],
  ["specConstruction","عامل بناء ومعمار","Mason / Bricklayer"],

  // 2. الهندسة والمعمار
  ["specEngineering","مهندس مدني موقع","Civil Site Engineer"],
  ["specEngineering","مهندس مدني إنشائي","Structural Engineer"],
  ["specEngineering","مهندس معماري","Architect"],
  ["specEngineering","مهندس تصميم داخلي","Interior Architect"],
  ["specEngineering","مهندس كهرباء قوى","Electrical Power Engineer"],
  ["specEngineering","مهندس ميكانيكا وتكييف HVAC","Mechanical & HVAC Engineer"],
  ["specEngineering","مهندس مكتب فني","Technical Office Engineer"],
  ["specEngineering","مهندس حصر كميات QS","Quantity Surveyor (QS)"],
  ["specEngineering","مهندس تخطيط ومشاريع","Planning Engineer (Primavera)"],
  ["specEngineering","مهندس طرق وكباري","Roads & Bridges Engineer"],
  ["specEngineering","مهندس BIM وريفيت","BIM / Revit Engineer"],
  ["specEngineering","مهندس صناعي وإنتاج","Industrial Engineer"],
  ["specEngineering","مهندس طاقة متجددة وشمسية","Solar & Renewable Energy Engineer"],
  ["specEngineering","رسام هندسي أوتوكاد","AutoCAD Draftsman"],

  // 3. الطب والتمريض والصيدلة
  ["specMedical","طبيب عام وممارس","General Practitioner (GP)"],
  ["specMedical","طبيب باطنة","Internal Medicine Doctor"],
  ["specMedical","طبيب جراحة عامة","General Surgeon"],
  ["specMedical","طبيب أطفال","Pediatrician"],
  ["specMedical","طبيب نساء وتوليد","OB/GYN Doctor"],
  ["specMedical","طبيب عظام","Orthopedic Doctor"],
  ["specMedical","طبيب قلب وأوعية دموية","Cardiologist"],
  ["specMedical","طبيب جلدية وتجميل","Dermatologist"],
  ["specMedical","طبيب عيون","Ophthalmologist"],
  ["specMedical","طبيب طوارئ وعناية مركزة","ER & ICU Physician"],
  ["specMedical","طبيب تخدير","Anesthesiologist"],
  ["specMedical","طبيب أسنان","Dentist"],
  ["specMedical","طبيب نفسي","Psychiatrist"],
  ["specMedical","صيدلي","Pharmacist"],
  ["specMedical","أخصائي تمريض","Registered Nurse"],
  ["specMedical","فني أشعة","Radiology Technician"],
  ["specMedical","أخصائي تحاليل طبية","Medical Lab Technologist"],
  ["specMedical","فني أسنان","Dental Technician"],
  ["specMedical","مسعف وطوارئ","Paramedic / EMT"],
  ["specMedical","أخصائي تغذية علاجية","Clinical Nutritionist"],

  // 4. المحاسبة والمالية والإدارة
  ["specAccounting","محاسب عام","General Accountant"],
  ["specAccounting","محاسب مالي أول","Senior Financial Accountant"],
  ["specAccounting","محاسب تكاليف","Cost Accountant"],
  ["specAccounting","محاسب ضرائب ومراجعة","Tax & Audit Accountant"],
  ["specAccounting","مدير مالي CFO","Finance Manager / CFO"],
  ["specAccounting","أخصائي موارد بشرية HR","HR Specialist"],
  ["specAccounting","مدير موارد بشرية","HR Manager"],
  ["specAccounting","مدير إداري وتشغيل","Admin & Operations Manager"],
  ["specAccounting","مدير مشاريع PMP","Project Manager"],
  ["specAccounting","سكرتيرة تنفيذية","Executive Secretary"],
  ["specAccounting","مدخل بيانات","Data Entry Clerk"],
  ["specAccounting","أمين خزينة","Cashier / Treasurer"],

  // 5. التعليم والتدريس واللغات
  ["specEducation","معلم لغة إنجليزية","English Teacher"],
  ["specEducation","معلم لغة عربية","Arabic Teacher"],
  ["specEducation","معلم رياضيات Math","Mathematics Teacher"],
  ["specEducation","معلم علوم وكيمياء وفيزياء","Science / Chemistry / Physics Teacher"],
  ["specEducation","معلم أحياء","Biology Teacher"],
  ["specEducation","معلم حاسب آلي","Computer Science Teacher"],
  ["specEducation","معلم رياض أطفال ومونتيسوري","KG & Montessori Teacher"],
  ["specEducation","معلم لغة فرنسية / ألمانية","French / German Teacher"],
  ["specEducation","معلم تربية خاصة وتخاطب","Special Education & Speech Therapist"],
  ["specEducation","محفظ قرآن وتربية إسلامية","Quran & Islamic Studies Teacher"],
  ["specEducation","محاضر جامعي / أكاديمي","University Lecturer"],
  ["specEducation","مدرب مهارات وتنمية بشرية","Soft Skills Trainer"],

  // 6. البرمجة وتكنولوجيا المعلومات والذكاء الاصطناعي
  ["specIT","مطور مواقع Full-Stack","Full-Stack Web Developer"],
  ["specIT","مطور واجهات Front-End","Front-End Developer"],
  ["specIT","مطور خوادم Back-End","Back-End Developer"],
  ["specIT","مطور تطبيقات موبايل Flutter/iOS/Android","Mobile App Developer"],
  ["specIT","مهندس ذكاء اصطناعي وتعلم آلي","AI & Machine Learning Engineer"],
  ["specIT","محلل وعلوم بيانات","Data Scientist / Analyst"],
  ["specIT","مهندس أمن سيبراني","Cybersecurity Engineer"],
  ["specIT","مهندس حوسبة سحابية DevOps","Cloud & DevOps Engineer"],
  ["specIT","مهندس شبكات ودعم فني IT","IT Support & Network Engineer"],
  ["specIT","مهندس اختبار برمجيات QA","Software QA Tester"],
  ["specIT","مصمم واجهات UI/UX","UI/UX Designer"],
  ["specIT","أخصائي سيو وتسويق رقمي","SEO & Digital Marketing Specialist"],

  // 7. الفنادق والمطاعم والضيافة والسياحة
  ["specHospitality","شيف عمومي","Executive Chef"],
  ["specHospitality","شيف شرقي وغربي","Oriental & Western Chef"],
  ["specHospitality","شيف حلواني ومخبوزات","Pastry & Bakery Chef"],
  ["specHospitality","شيف مشويات وبيتزا","Grill & Pizza Chef"],
  ["specHospitality","باريستا قهوة مختصة","Specialty Coffee Barista"],
  ["specHospitality","مقدم طعام (ويتر / كابتن)","Waiter / Captain"],
  ["specHospitality","موظف استقبال فنادق","Hotel Front Desk Receptionist"],
  ["specHospitality","مدير مطعم وأغذية ومشروبات","F&B / Restaurant Manager"],
  ["specHospitality","مشرف إشراف داخلي (هاوس كيبنج)","Housekeeping Supervisor"],
  ["specHospitality","مرشد سياحي","Tour Guide"],
  ["specHospitality","موظف حجوزات سياحة وطيران","Travel & Ticketing Agent"],

  // 8. المبيعات والتسويق وخدمة العملاء
  ["specSales","مندوب مبيعات خارجية","Outdoor Sales Representative"],
  ["specSales","موظف مبيعات داخلية ومعارض","Indoor / Retail Sales"],
  ["specSales","مدير مبيعات وتطوير أعمال","Sales & Business Development Manager"],
  ["specSales","أخصائي تسويق وميديا باير","Marketing & Media Buyer"],
  ["specSales","ممثل خدمة عملاء وكول سنتر","Customer Service / Call Center Agent"],
  ["specSales","منسق سوشيال ميديا ومودريشن","Social Media Moderator"],
  ["specSales","مندوب دعاية طبية","Medical Sales Representative"],
  ["specSales","مسؤول حسابات عملاء","Account Manager"],

  // 9. القيادة والنقل والمعدات الثقيلة
  ["specDriving","سائق نقل ثقيل وتريلا","Heavy Truck & Trailer Driver"],
  ["specDriving","سائق رخصة أولى / ثانية","Class 1 / Class 2 Driver"],
  ["specDriving","سائق خاص وتنفيذي","Private / Executive Driver"],
  ["specDriving","سائق باص وسياحة","Bus & Coach Driver"],
  ["specDriving","سائق كلارك ورافعة شوكية","Forklift Operator"],
  ["specDriving","مشغل حفار ولودر وجريدر","Excavator & Loader Operator"],
  ["specDriving","مشغل ونش برجي وموبايل كرين","Tower & Mobile Crane Operator"],
  ["specDriving","مندوب توصيل وطلبات","Delivery Driver / Courier"],

  // 10. الفنيين والصيانة والحرف المهنية
  ["specTech","فني تكييف وتبريد","HVAC & Refrigeration Technician"],
  ["specTech","كهربائي سلسيون ومباني","Building Electrician"],
  ["specTech","كهربائي كنترول وPLC","Industrial Control / PLC Electrician"],
  ["specTech","فني سباكة وصحية","Plumber / Pipefitter"],
  ["specTech","ميكانيكي سيارات بنزين وديزل","Auto & Diesel Mechanic"],
  ["specTech","كهربائي سيارات حديثة","Auto Electrician"],
  ["specTech","فني سمكرة ودهان سيارات","Auto Body & Paint Technician"],
  ["specTech","فني لحام 6G وأرجون","Certified 6G / TIG Welder"],
  ["specTech","نجار أثاث وموبيليا","Furniture Carpenter"],
  ["specTech","فني مصاعد وسلالم كهربائية","Elevator & Escalator Technician"],
  ["specTech","فني صيانة أجهزة منزلية","Home Appliance Repair Tech"],
  ["specTech","فني صيانة موبايلات وكمبيوتر","Mobile & PC Repair Technician"],
  ["specTech","حداد كريتال وفورفورجيه","Metal Fabricator / Blacksmith"],
  ["specTech","فني خراطة ومقشطة CNC","CNC & Lathe Machinist"],

  // 11. الزراعة والبيطرة والإنتاج الحيواني
  ["specAgriculture","مهندس زراعي لاندسكيب","Landscape Agricultural Engineer"],
  ["specAgriculture","مهندس صوبات وزراعة محمية","Greenhouse & Hydroponics Engineer"],
  ["specAgriculture","مهندس إنتاج نباتي ومحاصيل","Agronomist / Crop Engineer"],
  ["specAgriculture","طبيب بيطري","Veterinarian"],
  ["specAgriculture","مشرف مزارع دواجن وألبان","Poultry & Dairy Farm Supervisor"],
  ["specAgriculture","فني شبكات ري حديث","Irrigation Systems Technician"],
  ["specAgriculture","بستاني وتنسيق حدائق","Gardener / Landscaper"],
  ["specAgriculture","أخصائي سلامة وجودة أغذية","Food Safety & Quality Specialist"],

  // 12. الأمن والسلامة واللوجستيات والجودة
  ["specSafety","أخصائي سلامة وصحة مهنية HSE","HSE Safety Officer (OSHA/NEBOSH)"],
  ["specSafety","مشرف مخازن وأمين مستودع","Warehouse & Store Supervisor"],
  ["specSafety","أخصائي سلاسل إمداد ومشتريات","Supply Chain & Procurement Specialist"],
  ["specSafety","مخلص جمركي","Customs Clearance Broker"],
  ["specSafety","ضابط ومشرف أمن وحراسة","Security Officer / Supervisor"],
  ["specSafety","مراقب ومهندس جودة QC/QA","Quality Control Inspector (ISO)"],
  ["specSafety","فني إطفاء وطوارئ","Firefighter & Emergency Tech"],

  // 13. البترول والغاز والطاقة والتعدين
  ["specOilGas","مهندس بترول وحفر","Petroleum & Drilling Engineer"],
  ["specOilGas","مهندس تكرير وبتروكيماويات","Refining & Petrochemical Engineer"],
  ["specOilGas","جيولوجي استكشاف وتعدين","Exploration & Mining Geologist"],
  ["specOilGas","فني تشغيل حفارات بترول","Rig Operator / Roughneck"],
  ["specOilGas","فني أجهزة قياس وتحكم آلي","Instrumentation & Control Tech"],
  ["specOilGas","مهندس محطات كهرباء وتوربينات","Power Plant & Turbine Engineer"],
  ["specOilGas","فني صيانة خطوط أنابيب","Pipeline Maintenance Technician"],
  ["specOilGas","مهندس تعدين ومناجم","Mining Engineer"],

  // 14. الطيران والملاحة البحرية والموانئ
  ["specAviation","طيار تجاري","Commercial Airline Pilot"],
  ["specAviation","مهندس صيانة طائرات","Aircraft Maintenance Engineer"],
  ["specAviation","مضيف طيران","Flight Attendant / Cabin Crew"],
  ["specAviation","مراقب حركة جوية","Air Traffic Controller"],
  ["specAviation","ضابط بحري وقبطان سفينة","Marine Officer / Ship Captain"],
  ["specAviation","مهندس بحري سفن","Marine Engineer"],
  ["specAviation","بحار وفني موانئ","Able Seaman / Port Technician"],
  ["specAviation","منسق شحن جوي وبحري","Air & Sea Freight Coordinator"],
  ["specAviation","موظف خدمات أرضية مطارات","Airport Ground Operations Agent"],

  // 15. القانون والمحاماة والاستشارات
  ["specLaw","محامي شركات وعقود","Corporate & Contracts Lawyer"],
  ["specLaw","مستشار قانوني","Legal Counsel / Advisor"],
  ["specLaw","محامي تقاضي ومنازعات","Litigation Lawyer"],
  ["specLaw","أخصائي امتثال وحوكمة","Compliance & Governance Officer"],
  ["specLaw","معقب ومندوب علاقات حكومية PRO","Government Relations Officer (PRO)"],
  ["specLaw","باحث قانوني وصياغة عقود","Paralegal / Legal Researcher"],
  ["specLaw","محكم دولي","International Arbitrator"],

  // 16. الإعلام والصحافة والتصوير والمونتاج
  ["specMedia","مصور فوتوغرافي وفيديو","Photographer & Videographer"],
  ["specMedia","مونتير فيديو وموشن جرافيك","Video Editor & Motion Designer"],
  ["specMedia","مخرج ومساعد إخراج","Director / Assistant Director"],
  ["specMedia","صحفي ومراسل إعلامي","Journalist / Reporter"],
  ["specMedia","مذيع ومقدم برامج","TV / Radio Presenter"],
  ["specMedia","معلق صوتي Voice-Over","Voice-Over Artist"],
  ["specMedia","مهندس صوت وإضاءة","Audio & Lighting Engineer"],
  ["specMedia","صانع محتوى ومدير قنوات","Content Creator & Producer"],

  // 17. التصميم والفنون والأزياء والديكور
  ["specDesign","مصمم جرافيك","Graphic Designer"],
  ["specDesign","مصمم ثلاثي الأبعاد 3D","3D Artist & Visualizer"],
  ["specDesign","مصمم أزياء وموضة","Fashion Designer"],
  ["specDesign","خياط وترزي وباترونيست","Tailor & Pattern Maker"],
  ["specDesign","مصمم ديكور ومعارض","Interior & Exhibition Designer"],
  ["specDesign","مصمم مجوهرات","Jewelry Designer"],
  ["specDesign","خطاط وفنان تشكيلي","Calligrapher & Fine Artist"],
  ["specDesign","مصمم منتجات صناعية","Industrial Product Designer"],

  // 18. الصناعة وخطوط الإنتاج والمصانع
  ["specManufacturing","مدير مصنع وإنتاج","Plant / Production Manager"],
  ["specManufacturing","مهندس صيانة مصانع","Factory Maintenance Engineer"],
  ["specManufacturing","مشرف خط إنتاج","Production Line Supervisor"],
  ["specManufacturing","عامل تشغيل ماكينات مصانع","Machine Operator"],
  ["specManufacturing","فني حقن بلاستيك وتغليف","Plastic Injection & Packaging Tech"],
  ["specManufacturing","فني نسيج وملابس جاهزة","Textile & Garment Technician"],
  ["specManufacturing","فني تصنيع غذائي وألبان","Food Processing Technician"],
  ["specManufacturing","فني طباعة أوفست وديجيتال","Offset & Digital Printing Tech"],

  // 19. الاتصالات والشبكات والإلكترونيات
  ["specTelecom","مهندس اتصالات وشبكات محمول","Telecom & 5G Network Engineer"],
  ["specTelecom","فني ألياف ضوئية فايبر","Fiber Optic Technician"],
  ["specTelecom","فني كاميرات مراقبة وإنذار","CCTV & Alarm Systems Tech"],
  ["specTelecom","مهندس إلكترونيات وأنظمة مدمجة","Electronics & Embedded Engineer"],
  ["specTelecom","فني تيار خفيف وسنترالات","Low Current & PBX Technician"],
  ["specTelecom","فني صيانة بوردات إلكترونية","PCB & Micro-Soldering Tech"],
  ["specTelecom","فني أبراج اتصالات","Telecom Tower Technician"],

  // 20. العقارات والتطوير وإدارة الأملاك
  ["specRealEstate","مستشار مبيعات عقارية","Real Estate Sales Consultant"],
  ["specRealEstate","مدير تطوير عقاري","Real Estate Development Manager"],
  ["specRealEstate","مدير إدارة أملاك ومرافق FM","Property & Facilities Manager"],
  ["specRealEstate","مثمن ومقيم عقاري","Real Estate Appraiser / Valuer"],
  ["specRealEstate","وسيط وتأجير عقارات","Leasing & Brokerage Agent"],
  ["specRealEstate","منسق تسليم وحدات عقارية","Unit Handover Coordinator"],

  // 21. البنوك والاستثمار والتأمين
  ["specBanking","موظف بنك وخدمة عملاء مصرفية","Bank Teller / Relationship Officer"],
  ["specBanking","أخصائي ائتمان وتمويل","Credit & Loans Analyst"],
  ["specBanking","محلل مالي واستثمار وأسهم","Financial & Investment Analyst"],
  ["specBanking","وسيط ومستشار تأمين","Insurance Broker & Underwriter"],
  ["specBanking","أخصائي مكافحة غسيل أموال AML","AML & Risk Officer"],
  ["specBanking","أخصائي عمليات مصرفية","Banking Operations Specialist"],

  // 22. التجميل والحلاقة والعناية الشخصية
  ["specBeauty","حلاق رجالي محترف","Professional Men's Barber"],
  ["specBeauty","كوافير ومصففة شعر","Hair Stylist"],
  ["specBeauty","خبيرة تجميل ومكياج","Makeup Artist"],
  ["specBeauty","أخصائية عناية بالبشرة وليزر","Skincare & Laser Specialist"],
  ["specBeauty","أخصائي مساج وسبا","Spa & Massage Therapist"],
  ["specBeauty","فنية أظافر (مانيكير وباديكير)","Nail Technician"],

  // 23. الرياضة واللياقة والعلاج الطبيعي
  ["specSports","أخصائي علاج طبيعي وتأهيل","Physiotherapist"],
  ["specSports","مدرب لياقة بدنية وجيم","Personal Fitness Trainer"],
  ["specSports","مدرب سباحة وإنقاذ","Swimming Coach & Lifeguard"],
  ["specSports","مدرب كرة قدم وألعاب رياضية","Football / Sports Coach"],
  ["specSports","أخصائي تغذية رياضية","Sports Nutritionist"],
  ["specSports","مدرب فنون قتالية","Martial Arts Instructor"],

  // 24. الخدمات المنزلية ورعاية المسنين والأطفال
  ["specDomestic","مربية أطفال (ناني)","Nanny / Babysitter"],
  ["specDomestic","جليسة ومرافقة مسنين","Elderly Caregiver"],
  ["specDomestic","مدبرة منزل وطباخة","Housekeeper & Home Cook"],
  ["specDomestic","مزارع وحارس فيلا","Villa Caretaker & Gardener"],
  ["specDomestic","فني نظافة وواجهات ومكافحة حشرات","Cleaning & Pest Control Tech"],

  // 25. الترجمة واللغات والتحرير والكتابة
  ["specTranslation","مترجم تحريري معتمد","Certified Written Translator"],
  ["specTranslation","مترجم فوري مؤتمرات","Simultaneous Interpreter"],
  ["specTranslation","مترجم قانوني وطبي","Legal & Medical Translator"],
  ["specTranslation","كاتب محتوى وإعلانات","Copywriter & Content Writer"],
  ["specTranslation","مدقق لغوي ومحرر كتب","Proofreader & Editor"],
  ["specTranslation","مترجم أفلام وسبتايتل","Subtitler & Localization Specialist"],

  // 26. العلوم والأبحاث والمختبرات والكيمياء
  ["specScience","كيميائي معامل ومصانع","Industrial / Lab Chemist"],
  ["specScience","أخصائي ميكروبيولوجي","Microbiologist"],
  ["specScience","باحث علمي وتطوير R&D","R&D Research Scientist"],
  ["specScience","أخصائي معالجة مياه وتحلية","Water Treatment & Desalination Specialist"],
  ["specScience","أخصائي بيئة وتقييم أثر بيئي","Environmental Specialist"],
  ["specScience","فني مختبرات تربة وخرسانة","Soil & Concrete Lab Technician"],

  // 27. الإدارة العامة والعمل الخيري والتنمية
  ["specPublic","منسق مشاريع تنموية NGO","NGO Project Coordinator"],
  ["specPublic","أخصائي اجتماعي ونفسي","Social Worker / Counselor"],
  ["specPublic","مسؤول علاقات عامة وبروتوكول","Public Relations (PR) Officer"],
  ["specPublic","منظم مؤتمرات وفعاليات","Event Planner & Coordinator"],
  ["specPublic","أخصائي متابعة وتقييم M&E","Monitoring & Evaluation Specialist"],

  // 28. تخصصات ومهن أخرى
  ["specOther","مفوض ومندوب مشتريات","Purchasing Representative"],
  ["specOther","أمين مكتبة وأرشفة إلكترونية","Archivist & Librarian"],
  ["specOther","فني بصريات ونظارات","Optician"],
  ["specOther","صائغ وخبير ذهب ومعادن","Goldsmith & Gemologist"],
  ["specOther","مستشار تطوير أعمال حر","Freelance Business Consultant"]
];

export const WORLD_PROFESSIONS = RAW_PROFESSIONS.map(([sector, ar, en]) => ({
  sector,
  ar,
  en
}));

// ===== 80 باحث عن عمل إضافيين للقطاعات من 13 إلى 28 (5 في كل قطاع) =====
// [id, spec, nameAr, nameEn, titleAr, titleEn, exp, cityAr, cityEn, phone, email, passport, skillsAr, skillsEn, bioAr, bioEn]
const RAW_EXTRA_SEEKERS = [
  // 13. البترول والغاز والطاقة والتعدين
  ["sk-61","specOilGas","م. طارق حامد الشريف","Eng. Tarek Hamed El-Sherif","مهندس بترول وحفر آبار","Petroleum & Drilling Engineer",8,"السويس","Suez","01011610061","tarek.oil@gmail.com","valid","حفر آبار، IWCF، سلامة بترول، إنتاج","Drilling Ops, IWCF, Oilfield HSE","خبرة 8 سنوات بحقول البترول البرية والبحرية وعمليات الحفر.","8 years in onshore and offshore drilling operations."],
  ["sk-62","specOilGas","م. وليد عصام الدين","Eng. Waleed Essam Eldin","مهندس تكرير وبتروكيماويات","Petrochemical Process Engineer",6,"الإسكندرية","Alexandria","01111620062","waleed.petro@gmail.com","valid","تشغيل وحدات تكرير، Aspen، سلامة عمليات","Refining Units, Aspen HYSYS, Process Safety","خبرة بمعامل التكرير وإدارة وحدات الغاز الطبيعي.","Experienced in refineries and natural gas processing units."],
  ["sk-63","specOilGas","أ. سامي فتحي درويش","Sami Fathy Darwish","فني أجهزة قياس وتحكم آلي","Instrumentation & Control Tech",9,"القاهرة","Cairo","01211630063","sami.inst@gmail.com","valid","معايرة حساسات، SCADA، صمامات تحكم","Calibration, SCADA, Control Valves","فني تحكم آلي بمحطات الكهرباء ومصانع الغاز والبتروكيماويات.","Instrumentation tech for power stations and gas plants."],
  ["sk-64","specOilGas","م. محمد جابر قنديل","Eng. Mohamed Gaber Qandil","جيولوجي استكشاف ومناجم","Mining & Exploration Geologist",7,"أسوان","Aswan","01011640064","mgaber.geo@gmail.com","valid","مسح جيولوجي، GIS، تحليل عينات صخور","Geological Mapping, GIS, Core Logging","خبرة باستكشاف المعادن ومناجم الذهب والفوسفات بالصحراء الشرقية.","Experienced in mineral exploration and gold mining projects."],
  ["sk-65","specOilGas","م. كريم صلاح الدين","Eng. Karim Salah Eldin","مهندس طاقة شمسية ومحطات","Solar & Power Plant Engineer",5,"الجيزة","Giza","01511650065","karim.solar@gmail.com","valid","PVSyst، محطات شمسية، توربينات، ربط شبكة","PVSyst, Solar Farms, Grid Connection","تصميم وتنفيذ محطات الطاقة الشمسية للمصانع والمزارع الكبرى.","Designing and installing commercial solar power plants."],

  // 14. الطيران والملاحة البحرية والموانئ
  ["sk-66","specAviation","م. شادي نبيل رؤوف","Eng. Shady Nabil Raouf","مهندس صيانة طائرات","Aircraft Maintenance Engineer",7,"القاهرة","Cairo","01011660066","shady.aero@gmail.com","valid","EASA، هيكل ومحركات، فحص دوري، طيران","Airframe & Powerplant, EASA, Line Maint","مهندس صيانة طائرات معتمد وخبرة بصيانة الطائرات التجارية.","Licensed aircraft maintenance engineer with commercial fleet exp."],
  ["sk-67","specAviation","قبطان أيمن مجدي","Capt. Ayman Magdy","ضابط بحري ثان سفن تجارية","2nd Marine Navigation Officer",8,"الإسكندرية","Alexandria","01111670067","ayman.marine@gmail.com","valid","STCW، ملاحة، ECDIS، سلامة بحرية","STCW, Navigation, ECDIS, Maritime Safety","ضابط بحري حاصل على جميع الشهادات الحتمية وخبرة بسفن الحاويات.","Certified marine officer experienced on container vessels."],
  ["sk-68","specAviation","أ. يارا حسام زكي","Yara Hossam Zaki","مضيفة طيران وخدمات ركاب","Flight Attendant / Cabin Crew",4,"القاهرة","Cairo","01211680068","yara.cabin@gmail.com","valid","إنجليزية ممتازة، إسعافات أولية، ضيافة جوية","Fluent English, First Aid, Aviation Hospitality","خبرة بالضيافة الجوية وخدمة ركاب درجة رجال الأعمال.","Experienced in aviation hospitality and VIP cabin service."],
  ["sk-69","specAviation","أ. محمود عزت بكر","Mahmoud Ezzat Bakr","منسق شحن بحري وجوي وموانئ","Sea & Air Freight Coordinator",6,"بورسعيد","Port Said","01011690069","m.ezzat.freight@gmail.com","valid","بوالص شحن، حاويات، خطوط ملاحية، جمارك","Bills of Lading, Containers, Shipping Lines","خبرة 6 سنوات بالتنسيق مع الخطوط الملاحية وميناء بورسعيد.","6 years coordinating shipping lines and port logistics."],
  ["sk-70","specAviation","م. عمرو عبدالسلام","Eng. Amr Abdelsalam","مهندس بحري ماكينات سفن","Marine Chief/2nd Engineer",9,"السويس","Suez","01511700070","amr.marineeng@gmail.com","valid","محركات بحرية، مولدات، صيانة سفن، STCW","Marine Diesels, Generators, Vessel Maint","خبرة بصيانة المحركات البحرية واللنشات والوحدات البحرية للبترول.","Experienced maintaining marine engines and offshore supply vessels."],

  // 15. القانون والمحاماة والاستشارات
  ["sk-71","specLaw","أ. حازم عبدالله نصار","Hazem Abdullah Nassar","مستشار قانوني وعقود شركات","Corporate Legal Counsel",9,"القاهرة","Cairo","01011710071","hazem.law@gmail.com","valid","صياغة عقود، قانون عمل، تأسيس شركات، إنجليزية","Contract Drafting, Labor Law, Corporate Setup","صياغة ومراجعة عقود المقاولات والشركات باللغتين العربية والإنجليزية.","Drafting and reviewing bilingual commercial and contracting deals."],
  ["sk-72","specLaw","أ. ريم طارق الجندي","Reem Tarek El-Gendy","محامية عقود ومنازعات تجارية","Commercial Litigation Lawyer",6,"الجيزة","Giza","01111720072","reem.legal@gmail.com","valid","تحكيم تجاري، عقود دولية، ملكية فكرية","Commercial Arbitration, IP, International Deals","خبرة بمكاتب المحاماة الدولية وتسوية النزاعات التجارية.","Experienced in international law firms and commercial disputes."],
  ["sk-73","specLaw","أ. خالد صبري عفيفي","Khaled Sabry Afifi","معقب ومندوب علاقات حكومية PRO","Government Relations Officer (PRO)",8,"القاهرة","Cairo","01211730073","khaled.pro@gmail.com","valid","تراخيص، إقامات، جوازات، وزارة عمل، تأمينات","Visas, Licensing, Labor Office, PRO Ops","خبرة بتخليص جميع الإجراءات الحكومية للشركات في مصر والخليج.","Handling corporate government relations, visas, and permits."],
  ["sk-74","specLaw","أ. سيف الدين ممدوح","Seif Eldin Mamdouh","أخصائي امتثال وحوكمة شركات","Compliance & Governance Officer",5,"الإسكندرية","Alexandria","01011740074","seif.comp@gmail.com","valid","حوكمة، مراجعة سياسات، تقييم مخاطر قانونية","Governance, Policy Audit, Legal Risk","تطبيق معايير الامتثال القانوني والرقابي للشركات والمؤسسات.","Implementing corporate legal compliance and governance frameworks."],
  ["sk-75","specLaw","أ. نسمة أحمد شوقي","Nesma Ahmed Shawky","باحثة قانونية وصياغة عقود","Paralegal & Contracts Researcher",4,"الدقهلية","Dakahlia","01511750075","nesma.para@gmail.com","valid","بحث قانوني، أرشفة قضايا، صياغة مذكرات","Legal Research, Case Filing, Drafting Memos","إعداد المذكرات القانونية ومراجعة لوائح الموارد البشرية.","Preparing legal memos and reviewing corporate HR policies."],

  // 16. الإعلام والصحافة والتصوير والمونتاج
  ["sk-76","specMedia","أ. عمر جمال زهران","Omar Gamal Zahran","مونتير فيديو وموشن جرافيك","Video Editor & Motion Designer",6,"القاهرة","Cairo","01011760076","omar.motion@gmail.com","valid","Premiere Pro, After Effects, CapCut, AI Video","Premiere Pro, After Effects, CapCut, AI Video","إنتاج الريلز الإعلانية وفيديوهات الموشن جرافيك للشركات والبراندات.","Producing commercial reels and motion graphics for brands."],
  ["sk-77","specMedia","أ. كريم أشرف توفيق","Karim Ashraf Tawfik","مصور فوتوغرافي وفيديو تجاري","Commercial Photographer & Videographer",7,"الجيزة","Giza","01111770077","karim.cam@gmail.com","valid","تصوير منتجات، عقارات، فعاليات، إضاءة ستوديو","Product Photo, Real Estate Video, Studio Lighting","تصوير المنتجات والعقارات والمؤتمرات بأحدث الكاميرات والدرون.","Shooting products, real estate, and corporate events with drones."],
  ["sk-78","specMedia","أ. ميادة محمود سعيد","Mayada Mahmoud Saeed","مقدمة برامج ومعلقة صوتية","TV Presenter & Voice-Over Artist",5,"القاهرة","Cairo","01211780078","mayada.vo@gmail.com","valid","تعليق صوتي عربي/إنجليزي، إلقاء، بودكاست","Bilingual Voice-Over, Hosting, Podcasts","تعليق صوتي احترافي للإعلانات والوثائقيات وتقديم المؤتمرات.","Professional bilingual voice-over for ads and documentaries."],
  ["sk-79","specMedia","أ. رامي عادل حلمي","Ramy Adel Helmy","مهندس صوت وإضاءة فعاليات","Audio & Lighting Engineer",8,"الإسكندرية","Alexandria","01011790079","ramy.audio@gmail.com","valid","ميكسر صوت، إضاءة مسارح، بث مباشر","Audio Mixing, Stage Lighting, Live Broadcast","خبرة بتجهيز الصوت والإضاءة للمؤتمرات والحفلات والاستوديوهات.","Setting up live sound and stage lighting for conferences."],
  ["sk-80","specMedia","أ. يحيى سمير فكري","Yehia Samir Fekry","صانع محتوى ومدير إنتاج إعلامي","Content Producer & Media Manager",6,"القاهرة","Cairo","01511800080","yehia.media@gmail.com","valid","كتابة سكريبت، إدارة قنوات، يوتيوب، إخراج","Scriptwriting, Channel Ops, YouTube, Directing","بناء خطط المحتوى المرئي وإدارة فرق التصوير والمونتاج.","Building video content strategies and managing production teams."],

  // 17. التصميم والفنون والأزياء والديكور
  ["sk-81","specDesign","أ. نوران خالد حافظ","Nouran Khaled Hafez","مصممة جرافيك وهوية بصرية","Senior Graphic & Brand Designer",6,"القاهرة","Cairo","01011810081","nouran.design@gmail.com","valid","Photoshop, Illustrator, InDesign, Branding","Photoshop, Illustrator, InDesign, Branding","تصميم الشعارات والهويات البصرية الكاملة والمطبوعات للشركات.","Creating full brand identities, logos, and print collateral."],
  ["sk-82","specDesign","أ. مصطفى سامح علي","Mostafa Sameh Ali","مصمم ثلاثي الأبعاد 3D ديكور","3D Interior & Exterior Visualizer",7,"الجيزة","Giza","01111820082","mostafa.3d@gmail.com","valid","3D Max, V-Ray, Corona, Lumion","3D Max, V-Ray, Corona, Lumion","إخراج واقعي للواجهات والتصاميم الداخلية للفيلات والمعارض.","Photorealistic 3D architectural and interior visualization."],
  ["sk-83","specDesign","أ. سارة طارق الشافعي","Sara Tarek El-Shafei","مصممة أزياء وباترون","Fashion Designer & Pattern Maker",5,"الإسكندرية","Alexandria","01211830083","sara.fashion@gmail.com","valid","تصميم خطوط أزياء، باترون، خامات، CLO3D","Fashion Lines, Pattern Drafting, Fabrics, CLO3D","تصميم كولكشن الملابس الجاهزة والأزياء العصرية للمصانع والبراندات.","Designing ready-to-wear collections and technical patterns."],
  ["sk-84","specDesign","أ. عماد رجب حسن","Emad Ragab Hassan","ترزي وخياط بدل وأزياء راقية","Master Tailor (Suits & Couture)",12,"القاهرة","Cairo","01011840084","emad.tailor@gmail.com","valid","قص وتفصيل بدل، باترون رجالي وحريمي، تشطيب","Bespoke Suits, Cutting, Pattern Making","خبرة 12 سنة بتفصيل البدل والثياب الخليجية والزي الرسمي.","12 years bespoke tailoring for suits, thobes, and uniforms."],
  ["sk-85","specDesign","أ. مينا جورج عزيز","Mina George Aziz","مصمم ديكور ومعارض ومؤتمرات","Exhibition & Booth Designer",6,"القاهرة","Cairo","01511850085","mina.booths@gmail.com","valid","تصميم أجنحة معارض، 3D، تنفيذ ديكور","Trade Show Booths, 3D Design, Execution","تصميم وتنفيذ أجنحة المعارض الدولية والمحلات التجارية.","Designing and delivering international exhibition booths."],

  // 18. الصناعة وخطوط الإنتاج والمصانع
  ["sk-86","specManufacturing","م. أشرف محمود علي","Eng. Ashraf Mahmoud Ali","مدير إنتاج ومصانع أغذية","Food Factory Production Manager",11,"الشرقية","Sharqia","01011860086","ashraf.prod@gmail.com","valid","إدارة خطوط إنتاج، Lean، ISO 22000، تخطيط","Production Lines, Lean, ISO 22000, Planning","خبرة بمدينة العاشر من رمضان في إدارة مصانع الأغذية والمشروبات.","11 years leading food & beverage factories in 10th of Ramadan."],
  ["sk-87","specManufacturing","أ. حمادة السيد حسن","Hamada El-Sayed Hassan","فني تشغيل ماكينات CNC وخراطة","CNC Machine Operator & Programmer",8,"القليوبية","Qalyubia","01111870087","hamada.cnc@gmail.com","valid","برمجة CNC، خراطة، فريزة، قراءة رسومات","CNC Programming, Milling, Turning, Drawings","تشغيل وبرمجة ماكينات الخراطة والفريزة CNC بدقة عالية.","Programming and operating multi-axis CNC lathes and mills."],
  ["sk-88","specManufacturing","أ. تامر محمد شحاتة","Tamer Mohamed Shehata","فني حقن بلاستيك واسطمبات","Plastic Injection Molding Tech",9,"الجيزة","Giza","01211880088","tamer.plastic@gmail.com","valid","ماكينات حقن، تركيب اسطمبات، ضبط حرارة","Injection Machines, Mold Setup, Calibration","خبرة 9 سنوات بتشغيل وضبط ماكينات حقن ونفخ البلاستيك.","9 years setting up and running plastic injection molding lines."],
  ["sk-89","specManufacturing","أ. صابر عبدالمجيد","Saber Abdelmageed","مشرف مصانع ملابس جاهزة ونسيج","Garment Factory Line Supervisor",10,"الغربية","Gharbia","01011890089","saber.textile@gmail.com","valid","إدارة ورديات، جودة حياكة، تارجت إنتاج","Shift Mgmt, Sewing QA, Production Targets","إدارة خطوط إنتاج الملابس الجاهزة للتصدير بمدينة المحلة والقاهرة.","Leading export-grade garment production lines."],
  ["sk-90","specManufacturing","أ. ربيع فوزي كامل","Rabie Fawzy Kamel","فني طباعة أوفست وتغليف","Offset Printing & Packaging Tech",8,"القاهرة","Cairo","01511900090","rabie.print@gmail.com","valid","ماكينات هايدلبرج، فصل ألوان، تغليف كرتون","Heidelberg Press, Color Match, Packaging","تشغيل ماكينات الطباعة الأوفست وخطوط الكرتون والتغليف.","Operating Heidelberg offset presses and carton packaging lines."],

  // 19. الاتصالات والشبكات والإلكترونيات
  ["sk-91","specTelecom","م. أحمد مصطفى زكي","Eng. Ahmed Mostafa Zaki","مهندس اتصالات وشبكات 5G","Telecom & 5G Network Engineer",6,"القاهرة","Cairo","01011910091","ahmed.5g@gmail.com","valid","RF، هواوي، نوكيا، أبراج محمول، تحسين شبكة","RF Optimization, Huawei, Nokia, 4G/5G","خبرة بتركيب واختبار محطات الاتصالات وتحسين التغطية.","Installing, testing, and optimizing 4G/5G telecom sites."],
  ["sk-92","specTelecom","أ. محمد عاطف جلال","Mohamed Atef Galal","فني ألياف ضوئية فايبر","Fiber Optic Splicing Technician",7,"الجيزة","Giza","01111920092","matef.fiber@gmail.com","valid","لحام فايبر، OTDR، تمديد كابلات، FTTH","Fiber Splicing, OTDR Testing, FTTH","لحام واختبار كابلات الألياف الضوئية لشبكات الاتصالات والكمبوندات.","Fiber optic splicing, OTDR diagnostics, and FTTH rollouts."],
  ["sk-93","specTelecom","أ. إسلام رجب عمار","Islam Ragab Ammar","فني كاميرات مراقبة وتيار خفيف","CCTV & Low Current Technician",6,"الإسكندرية","Alexandria","01211930093","islam.cctv@gmail.com","valid","كاميرات IP، إنذار حريق، أكسس كنترول، ساوند","IP CCTV, Fire Alarm, Access Control, PA","تركيب وبرمجة أنظمة المراقبة والبصمة وإنذار الحريق للمؤسسات.","Installing IP CCTV, biometric access, and fire alarm systems."],
  ["sk-94","specTelecom","م. بيتر سامي فهيم","Eng. Peter Sami Fahim","مهندس إلكترونيات وأنظمة مدمجة","Electronics & Embedded Engineer",5,"القاهرة","Cairo","01011940094","peter.emb@gmail.com","valid","PCB، أردوينو، STM32، إنترنت الأشياء IoT","PCB Design, C/C++, STM32, IoT","تصميم الدوائر الإلكترونية والأنظمة الذكية والتحكم الصناعي.","Designing custom PCBs, smart IoT devices, and embedded firmware."],
  ["sk-95","specTelecom","أ. حسام محمود سعد","Hossam Mahmoud Saad","فني صيانة بوردات وموبايلات","Micro-Soldering & Board Repair Tech",7,"المنصورة","Mansoura","01511950095","hossam.pcb@gmail.com","valid","صيانة بوردات، لحام دقيق، لاب توب، موبايل","Micro-Soldering, Board Diagnostics, Mobile/PC","تشخيص وإصلاح أعطال البوردات الإلكترونية والهواتف الذكية بدقة.","Advanced component-level PCB and smartphone board repair."],

  // 20. العقارات والتطوير وإدارة الأملاك
  ["sk-96","specRealEstate","أ. شريف هشام العوضي","Sherif Hesham El-Awady","مدير مبيعات عقارية","Real Estate Sales Director",9,"القاهرة","Cairo","01011960096","sherif.re@gmail.com","valid","مبيعات عقارية، إدارة فرق، استثمار عقاري","Real Estate Sales, Team Leading, Investments","خبرة 9 سنوات بالتجمع والعاصمة الإدارية وبيع المشاريع الكبرى.","9 years leading property sales teams in New Cairo & New Capital."],
  ["sk-97","specRealEstate","م. هاني فتحي منصور","Eng. Hany Fathy Mansour","مدير إدارة مرافق وأملاك FM","Facilities & Property Manager",10,"القاهرة","Cairo","01111970097","hany.fm@gmail.com","valid","صيانة كمبوندات، إدارة عقود، تشغيل مرافق","Compound Ops, Maintenance Contracts, FM","إدارة وتشغيل المرافق والصيانة للمولات والكمبوندات السكنية.","Managing facilities operations for malls and gated communities."],
  ["sk-98","specRealEstate","أ. ندى شريف علوي","Nada Sherif Alawi","مستشارة تأجير وإدارة أملاك","Leasing & Property Specialist",5,"الجيزة","Giza","01211980098","nada.lease@gmail.com","valid","عقود إيجار، خدمة ملاك، تقييم، إنجليزية","Lease Contracts, Tenant Relations, English","إدارة وتأجير الوحدات التجارية والإدارية للشركات الأجنبية.","Managing commercial and corporate residential leases."],
  ["sk-99","specRealEstate","أ. طارق محمود العزب","Tarek Mahmoud El-Azab","مثمن ومقيم عقاري معتمد","Certified Real Estate Appraiser",8,"الإسكندرية","Alexandria","01011990099","tarek.val@gmail.com","valid","تقييم أراضي ومباني، دراسات سوق، تقارير","Property Valuation, Market Research, Reports","إعداد تقارير التقييم العقاري للبنوك والمستثمرين العقاريين.","Preparing certified property valuation reports for banks."],
  ["sk-100","specRealEstate","أ. علاء خالد بدر","Alaa Khaled Badr","منسق تسليم وحدات وخدمة ما بعد البيع","Unit Handover Coordinator",4,"القاهرة","Cairo","01511100100","alaa.handover@gmail.com","valid","فحص ملاحظات، تسليم عملاء، CRM، متابعة","Snag Lists, Client Handover, CRM","فحص الوحدات السكنية والتنسيق مع المقاولين حتى تسليم العميل.","Inspecting residential units and managing smooth handovers."],

  // 21. البنوك والاستثمار والتأمين
  ["sk-101","specBanking","أ. محمد ياسر الفقي","Mohamed Yasser El-Feki","أخصائي ائتمان وتمويل شركات","Corporate Credit Analyst",7,"القاهرة","Cairo","01011101101","myasser.bank@gmail.com","valid","تحليل مالي، دراسة جدارة، تمويل شركات، CFA","Financial Analysis, Credit Risk, Corporate Loans","تقييم الملاءة المالية للشركات وإعداد دراسات التمويل المصرفي.","Evaluating corporate financial health and structuring credit deals."],
  ["sk-102","specBanking","أ. مريم مجدي لبيب","Mariam Magdy Labib","مسؤولة علاقات عملاء بنكية","Banking Relationship Manager",6,"الجيزة","Giza","01111102102","mariam.rm@gmail.com","valid","خدمة VIP، منتجات بنكية، استثمار، إنجليزية","VIP Banking, Wealth Products, Fluent English","إدارة محافظ كبار العملاء وتقديم الحلول المصرفية والادخارية.","Managing VIP client portfolios and retail banking solutions."],
  ["sk-103","specBanking","أ. كريم وائل الدسوقي","Karim Wael El-Desouky","محلل مالي واستثمار وأسهم","Equity & Investment Analyst",5,"القاهرة","Cairo","01211103103","karim.inv@gmail.com","valid","تقييم شركات، بورصة، نمذجة مالية، إكسل","Valuation, Equities, Financial Modeling","إعداد النماذج المالية ودراسات الجدوى وتحليل أسواق المال.","Building financial models, valuations, and equity research."],
  ["sk-104","specBanking","أ. هيثم سعيد غنيم","Haitham Saeed Ghoneim","مستشار ووسيط تأمين طبي وعام","Medical & General Insurance Broker",8,"الإسكندرية","Alexandria","01011104104","haitham.ins@gmail.com","valid","تأمين طبي للشركات، سيارات، حريق، مطالبات","Corporate Medical, Auto, Property, Claims","تصميم برامج التأمين الطبي والتجاري للشركات ومتابعة التعويضات.","Structuring corporate insurance plans and claims handling."],
  ["sk-105","specBanking","أ. سمر حسين رضوان","Samar Hussein Radwan","أخصائية امتثال ومكافحة غسيل أموال","AML & Banking Compliance Officer",6,"القاهرة","Cairo","01511105105","samar.aml@gmail.com","valid","KYC، AML، رقابة مصرفية، تقييم مخاطر","KYC, AML Monitoring, Regulatory Audit","مراجعة التحويلات والتأكد من الامتثال لمعايير البنك المركزي.","Monitoring transactions and ensuring KYC/AML compliance."],

  // 22. التجميل والحلاقة والعناية الشخصية
  ["sk-106","specBeauty","أ. محمود كمال التركي","Mahmoud Kamal El-Turky","حلاق رجالي محترف ومصفف","Master Men's Barber & Stylist",9,"القاهرة","Cairo","01011106106","mahmoud.barber@gmail.com","valid","قصات عصرية، عناية بالبشرة، لحية، صبغة","Modern Fades, Beard Styling, Facial Care","خبرة بصالونات الـ VIP في القاهرة ودبي مع مظهر لائق.","Experienced in VIP men's grooming salons in Cairo & Dubai."],
  ["sk-107","specBeauty","أ. سارة هشام علي","Sara Hesham Ali","خبيرة تجميل ومكياج محترفة","Professional Makeup Artist",6,"الجيزة","Giza","01111107107","sara.mua@gmail.com","valid","مكياج عرائس، سينمائي، بشرة، تصفيف","Bridal Makeup, Editorial, Skincare Prep","خبرة بمراكز التجميل الكبرى وتجهيز العرائس وجلسات التصوير.","Experienced in luxury salons for bridal and media makeup."],
  ["sk-108","specBeauty","أ. ياسمين عادل رجب","Yasmine Adel Ragab","أخصائية عناية بالبشرة وليزر","Skincare & Laser Specialist",5,"الإسكندرية","Alexandria","01211108108","yasmine.skin@gmail.com","valid","أجهزة ليزر، تنظيف بشرة، ديرمابن، تجميل","Laser Devices, Facials, Dermapen, Aesthetics","خبرة بالعمل في عيادات الجلدية ومراكز التجميل والليزر.","Experienced operating aesthetic laser devices in dermatology clinics."],
  ["sk-109","specBeauty","أ. أحمد صبري زين","Ahmed Sabry Zein","أخصائي مساج وسبا علاجي","Spa & Massage Therapist",7,"شرم الشيخ","Sharm El-Sheikh","01011109109","ahmed.spa@gmail.com","valid","مساج علاجي، استرخائي، سبا فنادق 5 نجوم","Deep Tissue, Swedish Massage, 5-Star Spa","خبرة 7 سنوات بمنتجعات شرم الشيخ والغردقة الدولية.","7 years working in 5-star resort spas in Sharm & Hurghada."],
  ["sk-110","specBeauty","أ. رنا مصطفى فؤاد","Rana Mostafa Fouad","مصففة شعر وصبغات عالمية","Hair Stylist & Colorist",8,"القاهرة","Cairo","01511110110","rana.hair@gmail.com","valid","صبغات، بروتين، قص وتصفيف، عناية بالشعر","Hair Coloring, Keratin, Styling, Treatments","إجادة جميع تقنيات الصبغة الحديثة وعلاجات الشعر بالصالونات الكبرى.","Skilled in modern hair coloring, keratin, and salon treatments."],

  // 23. الرياضة واللياقة والعلاج الطبيعي
  ["sk-111","specSports","د. أحمد شريف سالم","Dr. Ahmed Sherif Salem","أخصائي علاج طبيعي وإصابات ملاعب","Physiotherapist & Sports Rehab",6,"القاهرة","Cairo","01011111111","ahmed.pt@gmail.com","valid","تأهيل إصابات، علاج يدوي، عمود فقري، أجهزة","Sports Rehab, Manual Therapy, Spine Care","بكالوريوس علاج طبيعي وخبرة بتأهيل الإصابات الرياضية والعظام.","Licensed physiotherapist specializing in sports & orthopedic rehab."],
  ["sk-112","specSports","كابتن إسلام محمود","Capt. Islam Mahmoud","مدرب لياقة بدنية وتغذية رياضية","Certified Personal Trainer (CPT)",7,"الجيزة","Giza","01111112112","islam.fit@gmail.com","valid","تدريب شخصي، إنقاص وزن، كمال أجسام، تغذية","Personal Training, Weight Loss, Nutrition","حاصل على شهادة ISSA وخبرة بأكبر سلاسل الجيم في مصر والخليج.","ISSA-certified personal trainer with top gym chain experience."],
  ["sk-113","specSports","كابتن كريم عاطف","Capt. Karim Atef","مدرب سباحة ومنقذ معتمد","Swimming Coach & Certified Lifeguard",6,"الإسكندرية","Alexandria","01211113113","karim.swim@gmail.com","valid","تعليم سباحة، إنقاذ غرقى، إسعافات أولية","Swim Coaching, Lifeguarding, CPR/First Aid","شهادة الاتحاد المصري للغوص والإنقاذ وخبرة بالنوادي والفنادق.","Certified lifeguard and swim coach for clubs and resorts."],
  ["sk-114","specSports","كابتن ياسر عبدالعزيز","Capt. Yasser Abdelaziz","مدرب كرة قدم وأكاديميات","Football Coach (CAF Licensed)",9,"القاهرة","Cairo","01011114114","yasser.coach@gmail.com","valid","رخصة تدريب، إعداد بدني، ناشئين وأكاديميات","Licensed Coach, Conditioning, Youth Academies","خبرة بتدريب أكاديميات كرة القدم وإعداد البرامج البدنية.","Experienced coaching youth football academies and fitness."],
  ["sk-115","specSports","أ. هدى سامي إبراهيم","Hoda Sami Ibrahim","مدربة لياقة سيدات ويوجا","Ladies Fitness & Yoga Instructor",5,"القاهرة","Cairo","01511115115","hoda.yoga@gmail.com","valid","أيروبكس، يوجا، بيلاتس، لياقة سيدات","Aerobics, Yoga, Pilates, Women's Fitness","تدريب فصول اللياقة البدنية للسيدات بالنوادي والمراكز المتخصصة.","Leading women's fitness, pilates, and yoga classes."],

  // 24. الخدمات المنزلية ورعاية المسنين والأطفال
  ["sk-116","specDomestic","أ. أميرة محمد حسن","Amira Mohamed Hassan","مربية أطفال وجليسة معتمدة","Nanny & Childcare Specialist",6,"القاهرة","Cairo","01011116116","amira.nanny@gmail.com","valid","رعاية أطفال، إسعافات أولية، متابعة دروس","Childcare, First Aid, Homework Help","خبرة 6 سنوات برعاية الأطفال مع أمانة والتزام كامل.","6 years trusted childcare and early learning support."],
  ["sk-117","specDomestic","أ. فاطمة سعيد علي","Fatma Saeed Ali","جليسة ومرافقة كبار سن","Elderly Caregiver",7,"الجيزة","Giza","01111117117","fatma.care@gmail.com","valid","رعاية مسنين، قياس ضغط وسكر، متابعة دواء","Elderly Care, Vitals Monitoring, Medication","خبرة بالرعاية المنزلية لكبار السن والمتابعة اليومية للأدوية.","Compassionate in-home elderly care and daily vitals tracking."],
  ["sk-118","specDomestic","أ. سعاد عبدالرحمن","Soad Abdelrahman","مدبرة منزل وطباخة محترفة","Housekeeper & Home Chef",8,"الإسكندرية","Alexandria","01211118118","soad.home@gmail.com","valid","طبخ مصري وخليجي، تنظيم منزل، ضيافة","Egyptian & Gulf Cooking, Home Management","إجادة الطبخ البيتي والولائم وإدارة شؤون المنزل بنظام عالٍ.","Skilled in home cooking, banquets, and tidy home management."],
  ["sk-119","specDomestic","أ. مسعد إبراهيم جابر","Mosaad Ibrahim Gaber","حارس فيلا وبستاني ومشرف","Villa Caretaker & Gardener",9,"الجيزة","Giza","01011119119","mosaad.villa@gmail.com","valid","حراسة، تنسيق حدائق، صيانة بسيطة، أمانة","Security, Gardening, Basic Maintenance","خبرة برعاية الفيلات والحدائق الخاصة بالشيخ زايد والتجمع.","Experienced maintaining private villas and gardens."],
  ["sk-120","specDomestic","أ. وليد شعبان فؤاد","Waleed Shaaban Fouad","فني نظافة شاملة ومكافحة حشرات","Deep Cleaning & Pest Control Tech",6,"القاهرة","Cairo","01511120120","waleed.clean@gmail.com","valid","جلي رخام، تنظيف واجهات، تعقيم، رش آمن","Marble Polishing, Facade Cleaning, Pest Control","خبرة بشركات النظافة الفندقية وتعقيم المباني والواجهات.","Experienced in hotel-grade deep cleaning and pest control."],

  // 25. الترجمة واللغات والتحرير والكتابة
  ["sk-121","specTranslation","أ. مصطفى هاني علام","Mostafa Hany Allam","مترجم قانوني وتجاري معتمد","Certified Legal & Business Translator",8,"القاهرة","Cairo","01011121121","mostafa.trans@gmail.com","valid","عربي/إنجليزي، عقود، SDL Trados، مراجعة","AR/EN Translation, Contracts, Trados, QA","ترجمة العقود القانونية والتقارير المالية والملفات الرسمية بدقة.","Accurate bilingual translation for legal contracts and reports."],
  ["sk-122","specTranslation","أ. علياء شريف نور","Aliaa Sherif Nour","مترجمة فورية ومؤتمرات (إنجليزي/فرنسي)","Conference Interpreter (EN/FR/AR)",7,"الجيزة","Giza","01111122122","aliaa.interp@gmail.com","valid","ترجمة فورية، تتبعية، إنجليزي، فرنسي","Simultaneous & Consecutive Interpreting","خبرة بالترجمة الفورية في المؤتمرات الدولية ولقاءات الوفود.","Simultaneous interpreter for international conferences."],
  ["sk-123","specTranslation","أ. زياد مجدي كامل","Ziad Magdy Kamel","كاتب محتوى تسويقي وإعلاني","Bilingual Copywriter & Content Writer",5,"الإسكندرية","Alexandria","01211123123","ziad.copy@gmail.com","valid","كتابة إعلانات، SEO، بروفايل شركات، سوشيال","Copywriting, SEO Articles, Company Profiles","كتابة بروفايلات الشركات والمحتوى الإعلاني بالعربي والإنجليزي.","Writing persuasive ads, SEO blogs, and corporate profiles."],
  ["sk-124","specTranslation","أ. ميرنا عصام فوزي","Mirna Essam Fawzy","مترجمة ألماني وإنجليزي","German & English Translator",6,"القاهرة","Cairo","01011124124","mirna.de@gmail.com","valid","ألماني C1، إنجليزي، ترجمة طبية وتقنية","German C1, English, Technical & Medical Trans","ترجمة المستندات الطبية والفنية وملفات السفر لألمانيا والنمسا.","Translating technical, medical, and visa files for Germany."],
  ["sk-125","specTranslation","أ. عبدالرحمن سليم","Abdelrahman Selim","مدقق لغوي ومحرر كتب ومقالات","Arabic Proofreader & Editor",9,"القاهرة","Cairo","01511125125","abdo.edit@gmail.com","valid","نحو وإملاء، تحرير صحفي، مراجعة رسائل علمية","Arabic Grammar, Editorial, Thesis Editing","تدقيق ومراجعة الكتب والتقارير الرسمية والرسائل الأكاديمية.","Proofreading books, official reports, and academic theses."],

  // 26. العلوم والأبحاث والمختبرات والكيمياء
  ["sk-126","specScience","د. محمد طارق البنا","Dr. Mohamed Tarek El-Banna","كيميائي جودة ومعامل مصانع","Industrial & QC Lab Chemist",7,"الإسكندرية","Alexandria","01011126126","mtarek.chem@gmail.com","valid","HPLC، تحاليل كيميائية، ISO 17025، أبحاث","HPLC, Chemical Analysis, ISO 17025, R&D","خبرة بتشغيل أجهزة التحليل الكيميائي بمصانع الأدوية والكيماويات.","Operating HPLC and QC labs in pharma and chemical plants."],
  ["sk-127","specScience","أ. سلمى أشرف يونس","Salma Ashraf Younis","أخصائية ميكروبيولوجي أغذية ومياه","Food & Water Microbiologist",5,"القاهرة","Cairo","01111127127","salma.micro@gmail.com","valid","فحص ميكروبيولوجي، سلامة غذاء، معامل","Microbiology Testing, Food Safety, Lab QC","فحص العينات الغذائية والمياه وضمان خلوها من الملوثات.","Microbiological testing of food and water for safety compliance."],
  ["sk-128","specScience","م. إسلام فريد زهران","Eng. Islam Farid Zahran","أخصائي معالجة وتحلية مياه","Water Treatment & RO Specialist",8,"السويس","Suez","01211128128","islam.ro@gmail.com","valid","محطات RO، تحلية مياه بحر، معالجة صرف","RO Plants, Desalination, Wastewater Treatment","تشغيل وصيانة محطات تحلية المياه ومعالجة الصرف الصناعي.","Operating seawater RO desalination and water treatment plants."],
  ["sk-129","specScience","أ. دعاء جمال محمود","Doaa Gamal Mahmoud","أخصائية بيئة وتقييم أثر بيئي","Environmental & Sustainability Specialist",6,"الجيزة","Giza","01011129129","doaa.env@gmail.com","valid","تقييم أثر بيئي EIA، إدارة مخلفات، ISO 14001","EIA Studies, Waste Mgmt, ISO 14001","إعداد دراسات الأثر البيئي والالتزام البيئي للمشاريع الكبرى.","Conducting EIA reports and ISO 14001 compliance audits."],
  ["sk-130","specScience","أ. حسن رفاعي متولي","Hassan Refaie Metwally","فني مختبر تربة وخرسانة وطرق","Soil & Concrete Materials Lab Tech",8,"القاهرة","Cairo","01511130130","hassan.soil@gmail.com","valid","اختبار مكعبات، تربة، أسفلت، دمك","Concrete Cubes, Soil Testing, Asphalt, Compaction","إجراء جميع اختبارات الخرسانة والتربة والأسفلت بمختبرات المواقع.","Running concrete, asphalt, and soil compaction lab tests."],

  // 27. الإدارة العامة والعمل الخيري والتنمية
  ["sk-131","specPublic","أ. مروة خالد منصور","Marwa Khaled Mansour","منسقة مشاريع تنموية ومجتمعية","NGO Project Coordinator",7,"القاهرة","Cairo","01011131131","marwa.ngo@gmail.com","valid","إدارة منح، تقارير مانحين، تنمية مجتمعية","Grants Mgmt, Donor Reports, Community Dev","خبرة 7 سنوات بالمنظمات التنموية وإدارة المبادرات المجتمعية.","7 years coordinating community development and NGO programs."],
  ["sk-132","specPublic","أ. أحمد عاطف شاهين","Ahmed Atef Shaheen","منظم مؤتمرات وفعاليات ومعارض","Events & Conferences Manager",8,"القاهرة","Cairo","01111132132","ahmed.events@gmail.com","valid","تنظيم مؤتمرات، موردين، بروتوكول، إدارة حشود","Conference Planning, Vendors, Protocol, Logistics","تنظيم المعارض والمؤتمرات الدولية والفعاليات للشركات الكبرى.","Planning and executing large corporate events and conferences."],
  ["sk-133","specPublic","أ. ياسمين طه سالم","Yasmine Taha Salem","أخصائية علاقات عامة وبروتوكول","Public Relations (PR) Specialist",6,"الجيزة","Giza","01211133133","yasmine.pr@gmail.com","valid","بيانات صحفية، تواصل مؤسسي، شراكات","Press Releases, Corporate Comms, Partnerships","بناء الشراكات المؤسسية وإدارة الصورة الذهنية والعلاقات الإعلامية.","Managing corporate PR, media relations, and partnerships."],
  ["sk-134","specPublic","أ. محمود عادل جاد","Mahmoud Adel Gad","أخصائي متابعة وتقييم M&E","Monitoring & Evaluation Specialist",5,"أسيوط","Assiut","01011134134","mahmoud.me@gmail.com","valid","تحليل أثر، استبيانات، Kobo، تقارير أداء","Impact Analysis, Surveys, KoboToolbox, KPIs","قياس مؤشرات الأداء وتقييم نتائج المشاريع التنموية بدقة.","Tracking program KPIs and conducting impact evaluations."],
  ["sk-135","specPublic","أ. هالة محمد فرحات","Hala Mohamed Farhat","أخصائية اجتماعية وإرشاد أسري","Social Worker & Family Counselor",7,"الإسكندرية","Alexandria","01511135135","hala.social@gmail.com","valid","إدارة حالات، دعم نفسي، توعية، مدارس","Case Management, Psychosocial Support, Schools","خبرة في إدارة الحالات الاجتماعية والدعم التربوي بالمؤسسات.","Experienced in case management and school social counseling."],

  // 28. تخصصات ومهن أخرى
  ["sk-136","specOther","أ. سامح وجيه نصار","Sameh Wagih Nassar","فني بصريات ونظارات طبية","Certified Optician",8,"القاهرة","Cairo","01011136136","sameh.opt@gmail.com","valid","قص عدسات، فحص، مبيعات بصريات، إدارة فرع","Lens Edging, Optical Fitting, Store Mgmt","خبرة 8 سنوات بكبرى مراكز البصريات وتجهيز العدسات الطبية.","8 years in optical retail, lens fitting, and store operations."],
  ["sk-137","specOther","أ. هاني عبدالغني","Hany Abdelghany","صائغ وخبير ذهب ومجوهرات","Goldsmith & Jewelry Specialist",10,"القاهرة","Cairo","01111137137","hany.gold@gmail.com","valid","صياغة ذهب، فحص عيار، مبيعات مجوهرات","Goldsmithing, Assaying, Luxury Jewelry Sales","خبرة في صياغة وتقييم وبيع المشغولات الذهبية والألماس.","Experienced in goldsmithing, valuation, and jewelry retail."],
  ["sk-138","specOther","أ. رانيا سعيد عوض","Rania Saeed Awad","أخصائية أرشفة إلكترونية ومكتبات","Digital Archivist & Document Controller",6,"الجيزة","Giza","01211138138","rania.doc@gmail.com","valid","Document Control، Aconex، أرشفة، فهرسة","Document Control, Aconex, Digital Archiving","تنظيم وأرشفة مستندات المشاريع والشركات والمراسلات الرسمية.","Managing project document control and digital archives."],
  ["sk-139","specOther","أ. خالد محسن علي","Khaled Mohsen Ali","مندوب مشتريات وتعاقدات ميداني","Field Purchasing Representative",7,"الإسكندرية","Alexandria","01011139139","khaled.buy@gmail.com","valid","تسعير خامات، تفاوض، موردين، رخصة قيادة","Material Sourcing, Negotiation, Vendors","توفير خامات المواقع والمصانع بأفضل سعر وجودة في أسرع وقت.","Sourcing industrial and site materials at optimal cost."],
  ["sk-140","specOther","أ. عمر شوقي حامد","Omar Shawky Hamed","مستشار تطوير أعمال ومشاريع","Business Development Consultant",9,"القاهرة","Cairo","01511140140","omar.bd@gmail.com","valid","دراسات جدوى، توسع، استراتيجيات، شراكات","Feasibility Studies, Growth Strategy, B2B","مساعدة الشركات الناشئة والمتوسطة على التوسع وزيادة الأرباح.","Advising SMEs on expansion, partnerships, and profitability."]
];

export const EXTRA_SEEKERS = RAW_EXTRA_SEEKERS.map((r) => ({
  id: r[0],
  category: "seeker",
  isSeed: true,
  posterId: "seed",
  specialty: r[1],
  title: { ar: r[4], en: r[5] },
  country: { ar: r[7], en: r[8] },
  salary: { ar: `${r[6]} سنوات خبرة`, en: `${r[6]} yrs exp` },
  requirements: { ar: r[14], en: r[15] },
  phone: r[9],
  email: r[10],
  contactPrefs: { whatsapp: true, gmail: true, phone: true, chat: true },
  portfolio: {
    fullName: { ar: r[2], en: r[3] },
    jobTitle: { ar: r[4], en: r[5] },
    specialty: r[1],
    experienceYears: r[6],
    city: { ar: r[7], en: r[8] },
    phone: r[9],
    email: r[10],
    passportStatus: r[11],
    skills: { ar: r[12], en: r[13] },
    bio: { ar: r[14], en: r[15] },
    photoBase64: ""
  },
  createdAtMs: 1732790000000
}));
