/* ===== Afaq v31: توسيع كتالوج المهن العالمي — قطاعات جديدة + مهن إضافية للقطاعات الحالية (عربي / إنجليزي) =====
   مبني على تصنيفات المهن الدولية (ISCO-08) ومسميات سوق العمل في الخليج وأوروبا ومصر. */

// قطاعات جديدة بتتضاف قبل "تخصصات أخرى"
export const EXTRA_SPECIALTY_KEYS = [
  "specLogistics", "specHR", "specMarketing", "specCustomerService", "specDataAI", "specInsurance",
  "specAutomotive", "specFood", "specCrafts", "specFashion", "specEnvironment", "specSecurity",
  "specFacility", "specCare", "specVeterinary", "specArts", "specEvents"
];

export const EXTRA_SPECIALTY_LABELS = {
  ar: {
    specLogistics: "النقل والشحن وسلاسل الإمداد",
    specHR: "الموارد البشرية والإدارة",
    specMarketing: "التسويق والإعلان والعلاقات العامة",
    specCustomerService: "خدمة العملاء ومراكز الاتصال",
    specDataAI: "البيانات والذكاء الاصطناعي",
    specInsurance: "التأمين والاستثمار",
    specAutomotive: "السيارات والميكانيكا والمعدات الثقيلة",
    specFood: "الصناعات الغذائية والمخابز",
    specCrafts: "الحرف اليدوية والمهن الفنية",
    specFashion: "الأزياء والخياطة والمنسوجات",
    specEnvironment: "البيئة والمياه وإدارة المخلفات",
    specSecurity: "الأمن والحراسة والسلامة العامة",
    specFacility: "إدارة المنشآت والنظافة",
    specCare: "رعاية الأطفال وكبار السن",
    specVeterinary: "الطب البيطري والثروة الحيوانية",
    specArts: "الفنون والموسيقى والترفيه",
    specEvents: "تنظيم الفعاليات والمعارض والإرشاد السياحي"
  },
  en: {
    specLogistics: "Logistics, Shipping & Supply Chain",
    specHR: "Human Resources & Administration",
    specMarketing: "Marketing, Advertising & PR",
    specCustomerService: "Customer Service & Call Centers",
    specDataAI: "Data & Artificial Intelligence",
    specInsurance: "Insurance & Investment",
    specAutomotive: "Automotive, Mechanics & Heavy Equipment",
    specFood: "Food Industry & Bakeries",
    specCrafts: "Crafts & Skilled Trades",
    specFashion: "Fashion, Tailoring & Textiles",
    specEnvironment: "Environment, Water & Waste Management",
    specSecurity: "Security, Guarding & Public Safety",
    specFacility: "Facility Management & Cleaning",
    specCare: "Childcare & Elderly Care",
    specVeterinary: "Veterinary & Livestock",
    specArts: "Arts, Music & Entertainment",
    specEvents: "Events, Exhibitions & Tour Guiding"
  }
};

export const EXTRA_PROFESSIONS_BY_SECTOR = {
  // ===== القطاعات الجديدة =====
  specLogistics: [
    ["مدير سلاسل إمداد","Supply Chain Manager"],["أخصائي مشتريات","Procurement Specialist"],["منسق لوجستيات","Logistics Coordinator"],
    ["مخطط نقل وتوزيع","Transport & Distribution Planner"],["وكيل شحن بحري","Ocean Freight Forwarder"],["وكيل شحن جوي","Air Freight Agent"],
    ["مشغل رافعة شوكية (فوركلفت)","Forklift Operator"],["عامل تحميل وتفريغ","Loader / Unloader"],["أمين مستودع","Storekeeper"],
    ["مراقب مخزون","Inventory Controller"],["أخصائي تخليص جمركي","Customs Clearance Specialist"],["مدير أسطول","Fleet Manager"],
    ["منسق سلسلة تبريد","Cold Chain Coordinator"],["محلل بيانات لوجستية","Logistics Data Analyst"],["مندوب توصيل","Delivery Courier"],
    ["مشرف رصيف ميناء","Port Dock Supervisor"]
  ],
  specHR: [
    ["مدير موارد بشرية","HR Manager"],["أخصائي توظيف واستقطاب","Talent Acquisition Specialist"],["أخصائي رواتب وأجور","Payroll Specialist"],
    ["أخصائي تدريب وتطوير","Learning & Development Specialist"],["أخصائي شؤون موظفين","Personnel Affairs Officer"],["شريك أعمال موارد بشرية","HR Business Partner"],
    ["أخصائي تعويضات ومزايا","Compensation & Benefits Specialist"],["مدير مكتب","Office Manager"],["سكرتير تنفيذي","Executive Secretary"],
    ["مساعد إداري","Administrative Assistant"],["موظف استقبال","Receptionist"],["مسؤول علاقات حكومية (PRO)","Government Relations Officer (PRO)"],
    ["أخصائي تأشيرات وإقامات","Visa & Residency Officer"],["مدخل بيانات","Data Entry Clerk"],["أرشيفي ومسؤول وثائق","Archivist & Records Officer"]
  ],
  specMarketing: [
    ["مدير تسويق","Marketing Manager"],["أخصائي تسويق رقمي","Digital Marketing Specialist"],["مدير حسابات تواصل اجتماعي","Social Media Manager"],
    ["أخصائي تحسين محركات البحث SEO","SEO Specialist"],["أخصائي إعلانات ممولة","Performance / Paid Ads Specialist"],["كاتب محتوى","Content Writer"],
    ["كاتب إعلانات (كوبي رايتر)","Copywriter"],["مدير علامة تجارية","Brand Manager"],["أخصائي علاقات عامة","Public Relations Specialist"],
    ["محلل أبحاث سوق","Market Research Analyst"],["أخصائي تسويق بالبريد","Email Marketing Specialist"],["منسق تسويق ميداني","Trade Marketing Coordinator"],
    ["صانع محتوى ومؤثر","Content Creator / Influencer"],["مدير مجتمع رقمي","Community Manager"],["أخصائي تجارة إلكترونية","E-commerce Specialist"]
  ],
  specCustomerService: [
    ["ممثل خدمة عملاء","Customer Service Representative"],["موظف كول سنتر","Call Center Agent"],["مشرف مركز اتصال","Call Center Supervisor"],
    ["أخصائي تجربة عملاء","Customer Experience Specialist"],["أخصائي دعم فني","Technical Support Agent"],["أخصائي شكاوى","Complaints Officer"],
    ["مدير نجاح العملاء","Customer Success Manager"],["أخصائي جودة مكالمات","Call Quality Analyst"],["ممثل مبيعات هاتفية","Telesales Representative"],
    ["موظف دعم بالدردشة","Live Chat Support Agent"],["مدير خدمة عملاء","Customer Service Manager"],["ممثل خدمة عملاء بلغات أجنبية","Multilingual Customer Service Agent"]
  ],
  specDataAI: [
    ["عالم بيانات","Data Scientist"],["محلل بيانات","Data Analyst"],["مهندس بيانات","Data Engineer"],
    ["مهندس تعلم آلي","Machine Learning Engineer"],["مهندس ذكاء اصطناعي","AI Engineer"],["مهندس نماذج لغوية كبيرة","LLM / Generative AI Engineer"],
    ["مطور ذكاء أعمال BI","Business Intelligence Developer"],["محلل Power BI","Power BI Analyst"],["مهندس رؤية حاسوبية","Computer Vision Engineer"],
    ["مهندس MLOps","MLOps Engineer"],["أخصائي تعليق بيانات","Data Annotation Specialist"],["مسؤول حوكمة بيانات","Data Governance Officer"],
    ["مهندس بيانات ضخمة","Big Data Engineer"],["باحث ذكاء اصطناعي","AI Research Scientist"],["مهندس أوامر (Prompt Engineer)","Prompt Engineer"]
  ],
  specInsurance: [
    ["وكيل تأمين","Insurance Agent"],["وسيط تأمين","Insurance Broker"],["مكتتب تأمين","Insurance Underwriter"],
    ["أخصائي مطالبات تأمين","Claims Adjuster"],["خبير اكتواري","Actuary"],["أخصائي تأمين طبي","Medical Insurance Specialist"],
    ["مدير استثمار","Investment Manager"],["محلل مالي واستثماري","Investment Analyst"],["مستشار مالي","Financial Advisor"],
    ["وسيط أوراق مالية","Stockbroker"],["مدير محافظ","Portfolio Manager"],["أخصائي إدارة مخاطر","Risk Management Specialist"]
  ],
  specAutomotive: [
    ["ميكانيكي سيارات","Auto Mechanic"],["كهربائي سيارات","Auto Electrician"],["فني سمكرة ودهان","Auto Body & Paint Technician"],
    ["فني تكييف سيارات","Car AC Technician"],["فني إطارات وميزان","Tyre & Alignment Technician"],["ميكانيكي معدات ثقيلة","Heavy Equipment Mechanic"],
    ["ميكانيكي ديزل","Diesel Mechanic"],["فني صيانة شاحنات","Truck Maintenance Technician"],["مستشار خدمة ما بعد البيع","Service Advisor"],
    ["فني تشخيص أعطال إلكترونية","Automotive Diagnostic Technician"],["فني سيارات كهربائية وهجينة","EV & Hybrid Technician"],["مشغل معدات ثقيلة (لودر / حفار)","Heavy Equipment Operator"],
    ["مشغل ونش وكرين","Crane Operator"],["فني موتوسيكلات","Motorcycle Mechanic"],["مدير مركز صيانة سيارات","Workshop Manager"]
  ],
  specFood: [
    ["فني إنتاج غذائي","Food Production Technician"],["أخصائي جودة وسلامة غذاء","Food Safety & QA Specialist"],["خباز","Baker"],
    ["حلواني ومعجنات","Pastry Chef"],["شيف شوكولاتة","Chocolatier"],["مشغل خط إنتاج أغذية","Food Line Operator"],
    ["جزار ومجهز لحوم","Butcher"],["عامل تعبئة وتغليف","Packing Operator"],["مهندس صناعات غذائية","Food Process Engineer"],
    ["أخصائي تغذية علاجية","Clinical Dietitian"],["فني ألبان ومنتجاتها","Dairy Technician"],["مشرف مطبخ مركزي","Central Kitchen Supervisor"],
    ["باريستا","Barista"],["فني تصنيع عصائر ومشروبات","Beverage Production Technician"]
  ],
  specCrafts: [
    ["نجار أثاث","Furniture Carpenter"],["نجار باب وشباك","Joiner"],["منجّد","Upholsterer"],
    ["حداد مشغولات","Blacksmith / Metal Worker"],["لحام","Welder"],["خراط معادن","Machinist / Turner"],
    ["سباك","Plumber"],["كهربائي منازل","Domestic Electrician"],["فني تكييف وتبريد","HVAC Technician"],
    ["صائغ ذهب ومجوهرات","Goldsmith & Jeweler"],["فني زجاج ومرايات","Glass Fitter"],["نحات وفني ديكور جبس","Plaster Sculptor & Decor Artisan"],
    ["فني أرضيات وباركيه","Flooring & Parquet Installer"],["فني عزل مائي وحراري","Waterproofing & Insulation Technician"],["فني خياطة جلود وأحذية","Leather & Shoe Craftsman"]
  ],
  specFashion: [
    ["مصمم أزياء","Fashion Designer"],["خياط رجالي","Men's Tailor"],["خياطة حريمي","Ladies' Dressmaker"],
    ["مشغل ماكينة خياطة","Sewing Machine Operator"],["باترونيست","Pattern Maker"],["فني قص أقمشة","Fabric Cutter"],
    ["مراقب جودة ملابس","Garment Quality Controller"],["مهندس نسيج","Textile Engineer"],["مشرف خط إنتاج ملابس","Garment Line Supervisor"],
    ["منسق أزياء (ستايلست)","Fashion Stylist"],["مصمم تطريز","Embroidery Designer"],["مسوّق منتجات أزياء","Fashion Merchandiser"]
  ],
  specEnvironment: [
    ["مهندس بيئي","Environmental Engineer"],["أخصائي تقييم أثر بيئي","EIA Specialist"],["مشغل محطة معالجة مياه","Water Treatment Plant Operator"],
    ["مشغل محطة صرف صحي","Wastewater Treatment Operator"],["فني تحلية مياه","Desalination Technician"],["أخصائي إدارة مخلفات","Waste Management Specialist"],
    ["فني إعادة تدوير","Recycling Technician"],["مستشار استدامة","Sustainability Consultant"],["أخصائي بصمة كربونية","Carbon Footprint Analyst"],
    ["كيميائي مياه","Water Chemist"],["مهندس طاقة متجددة","Renewable Energy Engineer"],["فني تركيب ألواح شمسية","Solar PV Installer"]
  ],
  specSecurity: [
    ["حارس أمن","Security Guard"],["مشرف أمن","Security Supervisor"],["مدير أمن","Security Manager"],
    ["مشغل كاميرات مراقبة CCTV","CCTV Operator"],["فني أنظمة إنذار وحريق","Fire Alarm & Security Systems Technician"],["رجل إطفاء","Firefighter"],
    ["منقذ سباحة","Lifeguard"],["حارس شخصي","Bodyguard"],["مفتش أمن مطارات","Airport Security Screener"],
    ["أخصائي تحقيقات ومنع خسائر","Loss Prevention Officer"],["مسعف طوارئ","Emergency Medical Technician (EMT)"],["منسق إدارة أزمات","Crisis Management Coordinator"]
  ],
  specFacility: [
    ["مدير مرافق ومنشآت","Facility Manager"],["فني صيانة عامة","General Maintenance Technician"],["مشرف نظافة","Cleaning Supervisor"],
    ["عامل نظافة","Cleaner"],["فني تنظيف واجهات","Facade Cleaning Technician"],["فني مكافحة حشرات","Pest Control Technician"],
    ["منسق خدمات منشآت","Soft Services Coordinator"],["عامل حدائق وتنسيق","Gardener & Landscaper"],["فني صيانة حمامات سباحة","Pool Maintenance Technician"],
    ["مشرف مغسلة","Laundry Supervisor"],["فني مصاعد","Elevator Technician"],["مشغل غرفة تحكم مباني BMS","BMS Operator"]
  ],
  specCare: [
    ["مربية أطفال","Nanny"],["معلمة حضانة","Nursery Teacher"],["جليسة أطفال","Babysitter"],
    ["مرافق كبار السن","Elderly Caregiver"],["ممرض رعاية منزلية","Home Care Nurse"],["مساعد رعاية شخصية","Personal Care Assistant"],
    ["أخصائي تخاطب","Speech Therapist"],["أخصائي تربية خاصة","Special Education Teacher"],["مرافق ذوي احتياجات خاصة","Disability Support Worker"],
    ["مشرف دار رعاية","Care Home Supervisor"],["أخصائي اجتماعي","Social Worker"],["أخصائي نفسي","Psychologist"]
  ],
  specVeterinary: [
    ["طبيب بيطري","Veterinarian"],["فني بيطري","Veterinary Technician"],["أخصائي تغذية حيوان","Animal Nutritionist"],
    ["مشرف مزرعة دواجن","Poultry Farm Supervisor"],["مشرف مزرعة ألبان","Dairy Farm Supervisor"],["مربي ماشية","Livestock Breeder"],
    ["مدرب خيول","Horse Trainer"],["سائس خيل","Groom / Stable Hand"],["فني تلقيح صناعي","Artificial Insemination Technician"],
    ["مربي أسماك","Fish Farmer"],["مزين حيوانات أليفة","Pet Groomer"],["مفتش لحوم وأغذية حيوانية","Meat Inspector"]
  ],
  specArts: [
    ["موسيقي وعازف","Musician"],["مطرب","Singer"],["ممثل","Actor"],
    ["مخرج","Director"],["رسام وفنان تشكيلي","Painter & Fine Artist"],["خطاط","Calligrapher"],
    ["مصور فوتوغرافي","Photographer"],["مهندس صوت","Sound Engineer"],["فنان مكياج سينمائي","Film Makeup Artist"],
    ["مصمم رقصات","Choreographer"],["رسام رسوم متحركة","Animator"],["فني إضاءة مسرح","Stage Lighting Technician"],
    ["منشد ومقرئ","Nasheed Performer & Reciter"],["مؤدي صوتي ومعلق","Voice-over Artist"]
  ],
  specEvents: [
    ["منظم فعاليات","Event Planner"],["مدير مشروعات فعاليات","Event Project Manager"],["منسق معارض ومؤتمرات","Exhibitions & Conferences Coordinator"],
    ["منسق حفلات زفاف","Wedding Planner"],["مرشد سياحي","Tour Guide"],["مرشد سياحي بلغات أجنبية","Multilingual Tour Guide"],
    ["منظم رحلات","Tour Operator"],["أخصائي حجوزات وسفر","Travel Reservations Agent"],["مضيف فعاليات","Event Host / Usher"],
    ["مقدم حفلات","Master of Ceremonies (MC)"],["فني صوت وإضاءة فعاليات","AV Events Technician"],["منسق ضيافة VIP","VIP Hospitality Coordinator"]
  ],

  // ===== مهن إضافية للقطاعات الحالية =====
  specConstruction: [["مهندس مدني موقع","Site Civil Engineer"],["مدير مشروع إنشاءات","Construction Project Manager"],["حصّار كميات","Quantity Surveyor"],["عامل بناء (مبيّض / بنّاء)","Mason"],["مشغل خلاطة خرسانة","Concrete Mixer Operator"],["فني سقالات","Scaffolder"]],
  specEngineering: [["مهندس ميكانيكا","Mechanical Engineer"],["مهندس كهرباء","Electrical Engineer"],["مهندس ميكاترونكس","Mechatronics Engineer"],["مهندس طبي حيوي","Biomedical Engineer"],["مهندس طيران وفضاء","Aerospace Engineer"],["مهندس نووي","Nuclear Engineer"]],
  specMedical: [["صيدلي","Pharmacist"],["فني صيدلة","Pharmacy Technician"],["طبيب أسنان","Dentist"],["فني أشعة","Radiographer"],["أخصائي علاج طبيعي","Physiotherapist"],["فني مختبر طبي","Medical Lab Technician"],["قابلة (ممرضة توليد)","Midwife"],["طبيب طوارئ","Emergency Physician"]],
  specAccounting: [["مراجع حسابات خارجي","External Auditor"],["محاسب تكاليف","Cost Accountant"],["أخصائي ضرائب و VAT","Tax & VAT Specialist"],["مراقب مالي","Financial Controller"],["محاسب عام","General Accountant"]],
  specEducation: [["معلم لغة عربية","Arabic Language Teacher"],["معلم لغة إنجليزية","English Teacher"],["معلم رياضيات","Mathematics Teacher"],["معلم علوم","Science Teacher"],["أستاذ جامعي","University Lecturer"],["مصمم تعليمي","Instructional Designer"],["معلم قرآن كريم","Quran Teacher"]],
  specIT: [["مطور واجهات أمامية","Front-end Developer"],["مطور تطبيقات موبايل","Mobile App Developer"],["مهندس DevOps","DevOps Engineer"],["مهندس أمن سيبراني","Cybersecurity Engineer"],["مهندس سحابة","Cloud Engineer"],["مختبر برمجيات QA","QA / Software Tester"],["مدير منتج تقني","Product Manager"],["مصمم UX/UI","UX/UI Designer"]],
  specHospitality: [["مدير فندق","Hotel Manager"],["موظف استقبال فندق","Hotel Front Desk Agent"],["عامل خدمة غرف (هاوس كيبنج)","Room Attendant"],["نادل","Waiter"],["طاهي تنفيذي","Executive Chef"],["مساعد طاهي","Commis Chef"]],
  specSales: [["مندوب مبيعات ميداني","Field Sales Representative"],["مدير مبيعات","Sales Manager"],["أخصائي مبيعات B2B","B2B Sales Executive"],["كاشير","Cashier"],["بائع تجزئة","Retail Sales Associate"],["مشرف صالة عرض","Showroom Supervisor"]],
  specDriving: [["سائق نقل ثقيل","Heavy Truck Driver"],["سائق حافلة","Bus Driver"],["سائق خاص","Private Chauffeur"],["سائق توصيل","Delivery Driver"],["سائق سيارة إسعاف","Ambulance Driver"],["سائق تريلا","Trailer Driver"]],
  specTech: [["فني صيانة أجهزة منزلية","Home Appliance Technician"],["فني إلكترونيات","Electronics Technician"],["فني تبريد صناعي","Industrial Refrigeration Technician"],["فني كاميرات وأنظمة أمنية","Security Systems Installer"],["فني طاقة شمسية","Solar Technician"]],
  specAgriculture: [["مهندس زراعي","Agricultural Engineer"],["فني ري حديث","Irrigation Technician"],["مشرف صوب زراعية","Greenhouse Supervisor"],["عامل زراعي","Farm Worker"],["أخصائي وقاية نبات","Plant Protection Specialist"]],
  specSafety: [["مفتش سلامة حريق","Fire Safety Inspector"],["أخصائي صحة مهنية","Occupational Health Specialist"],["مدرب سلامة","Safety Trainer"],["منسق تصاريح عمل","Permit-to-Work Coordinator"]],
  specOilGas: [["فني حفر (روستابوت)","Roustabout"],["مشغل غرفة تحكم","Control Room Operator"],["مهندس جيوفيزياء","Geophysicist"],["فني صيانة توربينات رياح","Wind Turbine Technician"]],
  specAviation: [["طيار","Pilot"],["مضيف طيران","Flight Attendant"],["مراقب جوي","Air Traffic Controller"],["قبطان سفينة","Ship Captain"],["ضابط بحري","Marine Officer"],["بحّار","Seaman / Deckhand"]],
  specLaw: [["محامٍ","Lawyer"],["مستشار قانوني","Legal Counsel"],["مساعد قانوني","Paralegal"],["كاتب عدل","Notary"],["أخصائي امتثال","Compliance Officer"]],
  specMedia: [["صحفي","Journalist"],["مذيع","TV / Radio Presenter"],["مونتير فيديو","Video Editor"],["مصور فيديو","Videographer"],["معد برامج","Program Producer"]],
  specDesign: [["مصمم جرافيك","Graphic Designer"],["مصمم داخلي","Interior Designer"],["مهندس معماري","Architect"],["مصمم موشن جرافيك","Motion Graphics Designer"],["مصمم منتجات","Product Designer"]],
  specManufacturing: [["مشغل ماكينات CNC","CNC Machine Operator"],["مهندس إنتاج","Production Engineer"],["مراقب جودة إنتاج","Production Quality Inspector"],["فني صيانة خطوط إنتاج","Production Line Maintenance Technician"],["مشرف وردية مصنع","Factory Shift Supervisor"]],
  specTelecom: [["مهندس شبكات اتصالات","Telecom Network Engineer"],["فني ألياف ضوئية","Fiber Optic Technician"],["مهندس ترددات RF","RF Engineer"],["فني أبراج اتصالات","Telecom Tower Technician"]],
  specRealEstate: [["وسيط عقاري","Real Estate Broker"],["مقيّم عقاري","Property Valuer"],["مدير أملاك","Property Manager"],["مستشار مبيعات عقارية","Real Estate Sales Consultant"]],
  specBanking: [["موظف خدمة مصرفية","Bank Teller"],["أخصائي ائتمان","Credit Analyst"],["مدير فرع بنك","Bank Branch Manager"],["أخصائي مكافحة غسل أموال","AML Specialist"]],
  specBeauty: [["كوافير رجالي (حلاق)","Barber"],["كوافيرة","Hairdresser"],["خبيرة تجميل ومكياج","Makeup Artist"],["أخصائية عناية بالبشرة","Skin Care Specialist"],["فنية أظافر","Nail Technician"],["أخصائي مساج وسبا","Spa & Massage Therapist"]],
  specSports: [["مدرب لياقة بدنية","Fitness Trainer"],["مدرب شخصي","Personal Trainer"],["مدرب كرة قدم","Football Coach"],["مدرب سباحة","Swimming Coach"],["أخصائي تأهيل رياضي","Sports Rehabilitation Specialist"]],
  specDomestic: [["عاملة منزلية","Housemaid"],["طباخ منزلي","Home Cook"],["سائق عائلي","Family Driver"],["مدير منزل","Household Manager"]],
  specTranslation: [["مترجم فوري","Simultaneous Interpreter"],["مترجم قانوني","Legal Translator"],["مترجم طبي","Medical Translator"],["مدقق لغوي","Proofreader"],["مترجم لغة إشارة","Sign Language Interpreter"],["أخصائي توطين محتوى","Localization Specialist"]],
  specScience: [["كيميائي","Chemist"],["عالم أحياء","Biologist"],["فيزيائي","Physicist"],["عالم أحياء دقيقة","Microbiologist"],["باحث علمي","Research Scientist"]],
  specPublic: [["موظف حكومي","Civil Servant"],["أخصائي سياسات عامة","Public Policy Analyst"],["أخصائي تنمية مجتمعية","Community Development Officer"],["منسق منظمات غير ربحية","NGO Program Coordinator"]],
  specOther: [["عامل عام","General Laborer"],["مساعد شخصي","Personal Assistant"],["عامل باليومية","Day Worker"],["مستشار مستقل","Freelance Consultant"]]
};
