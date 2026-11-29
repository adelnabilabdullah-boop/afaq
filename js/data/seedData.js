export const SPECIALTY_KEYS = [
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
  "specSafety"
];

// [id, spec, nameAr, nameEn, titleAr, titleEn, exp, cityAr, cityEn, phone, passport, skillsAr, skillsEn, bioAr, bioEn]
const RAW_SEEKERS = [
  // 1. الإنشاءات والمقاولات والتشطيبات
  ["sk-01","specConstruction","أحمد محمود سالم","Ahmed Mahmoud Salem","مشرف تنفيذ ومقاولات","Site Execution Supervisor",9,"القاهرة","Cairo","01012340101","valid","قراءة اللوحات، الإشراف الميداني، استلام الأعمال","Blueprint Reading, Site Supervision, Handover","خبرة 9 سنوات في الإشراف على تنفيذ الفيلات والأبراج السكنية والتشطيبات الكاملة.","9 years overseeing residential villas, towers, and turnkey finishing."],
  ["sk-02","specConstruction","خالد عبدالرحمن علي","Khaled Abdelrahman Ali","مراقب تشطيبات وديكور","Finishing Foreman",7,"الجيزة","Giza","01123450102","valid","محارة، دهانات، جبس بورد، سيراميك","Plastering, Painting, Gypsum Board, Tiling","خبرة في إدارة صنايعية التشطيبات واستلام البنود بأعلى جودة.","Experienced managing finishing crews and strict quality handovers."],
  ["sk-03","specConstruction","مصطفى حسن إبراهيم","Mostafa Hassan Ibrahim","مساح أراضي ومواقع","Land & Site Surveyor",6,"الإسكندرية","Alexandria","01234560103","valid","توتال ستيشن، ميزان القامة، أوتوكاد","Total Station, Auto Level, AutoCAD","خبرة في أعمال الرفع المساحي وتوقيع المحاور للطرق والمباني.","Skilled in topographic surveying and layout setting for buildings and roads."],
  ["sk-04","specConstruction","سعيد محمد عطية","Saeed Mohamed Attia","فورمان نجارة وحدادة مسلحة","Formwork & Steel Foreman",11,"الشرقية","Sharqia","01098760104","valid","شدات معدنية، حدادة مسلحة، صب خرسانة","Metal Scaffolding, Rebar Works, Concrete Pouring","خبرة طويلة في المشروعات القومية والخليجية للخرسانات والشدات.","Extensive experience in reinforced concrete and shoring in Egypt and Gulf."],
  ["sk-05","specConstruction","عماد فتحي جابر","Emad Fathy Gaber","فني سيراميك ورخام محترف","Marble & Ceramic Technician",8,"الدقهلية","Dakahlia","01551230105","valid","تركيب رخام، بورسلين، واجهات ميكانيكية","Marble Installation, Porcelain, Mechanical Cladding","دقة عالية في تنفيذ أرضيات البورسلين والرخام للقصور والفنادق.","High precision porcelain and marble installation for hotels and villas."],

  // 2. الهندسة والمعمار
  ["sk-06","specEngineering","م. كريم طارق يوسف","Eng. Karim Tarek Youssef","مهندس مدني موقع","Civil Site Engineer",6,"القاهرة","Cairo","01022330201","valid","أوتوكاد، ساب، إدارة مواقع، حصر كميات","AutoCAD, SAP2000, Site Management, QS","مهندس مدني خبرة بمشاريع الخرسانات والبنية التحتية والتسليم للاستشاري.","Civil engineer experienced in concrete structures and consultant handovers."],
  ["sk-07","specEngineering","م. سارة علاء الدين","Eng. Sara Alaa Eldin","مهندسة معماري وتصميم داخلي","Architect & Interior Designer",5,"الجيزة","Giza","01144550202","valid","ريفيت، 3D Max، أوتوكاد، لوحات تنفيذية","Revit, 3D Max, AutoCAD, Shop Drawings","تصميم واجهات وتشطيبات داخلية وإعداد الرسومات التنفيذية الكاملة.","Facade design, interiors, and full architectural shop drawings."],
  ["sk-08","specEngineering","م. عمر شريف منصور","Eng. Omar Sherif Mansour","مهندس كهرباء قوى","Electrical Power Engineer",7,"الإسكندرية","Alexandria","01266770203","valid","لوحات توزيع، إنارة، تيار خفيف، كابلات","Distribution Panels, Lighting, Low Current","خبرة في تنفيذ واختبار شبكات الكهرباء للمستشفيات والمولات.","Experienced executing and testing electrical networks for malls and hospitals."],
  ["sk-09","specEngineering","م. حسام نبيل فؤاد","Eng. Hossam Nabil Fouad","مهندس ميكانيكا تكييف وحريق","Mechanical HVAC & Fire Engineer",8,"القليوبية","Qalyubia","01077880204","valid","تكييف مركزي، مكافحة حريق، شبكات صرف","Central HVAC, Firefighting, Plumbing","خبرة في أنظمة التشيلر وVRF واعتمادات الدفاع المدني.","Specialist in chillers, VRF systems, and civil defense approvals."],
  ["sk-10","specEngineering","م. محمود زكي الدسوقي","Eng. Mahmoud Zaki El-Desouky","مهندس مكتب فني وحصر كميات","Technical Office & QS Engineer",5,"الغربية","Gharbia","01588990205","valid","مستخلصات، تسعير، بريمافيرا، أوتوكاد","Invoices, Tendering, Primavera, AutoCAD","إعداد المستخلصات الشهرية ومراجعة المقايسات وحصر الكميات بدقة.","Monthly billing, BOQ review, and accurate quantity take-offs."],

  // 3. الطب والتمريض والصيدلة
  ["sk-11","specMedical","د. يوسف عادل الشناوي","Dr. Youssef Adel El-Shenawy","طبيب باطنة وطوارئ","Internal Medicine & ER Doctor",6,"القاهرة","Cairo","01033110301","valid","طوارئ، رعاية مركزة، تشخيص، بروميتريك","Emergency, ICU, Diagnostics, Prometric","طبيب مقيم باطنة وطوارئ حاصل على ترخيص البروميتريك وجاهز للسفر.","Internal medicine & ER physician with Prometric license ready to relocate."],
  ["sk-12","specMedical","د. مريم هاني جرجس","Dr. Mariam Hany Girgis","طبيبة أسنان تجميل وجراحة","Dentist (Cosmetic & Surgery)",5,"الإسكندرية","Alexandria","01244220302","valid","حشو عصب، تركيبات، تجميل، زراعة","Endodontics, Prosthodontics, Cosmetic Dentistry","خبرة في العيادات الخاصة ومراكز طب الأسنان الحديثة.","Experienced in modern dental centers and cosmetic treatments."],
  ["sk-13","specMedical","د. إسلام مجدي صبري","Dr. Islam Magdy Sabry","صيدلي إكلينيكي ومبيعات","Clinical & Community Pharmacist",4,"الجيزة","Giza","01155330303","valid","صرف دواء، إدارة صيدلية، تفاعلات دوائية","Dispensing, Pharmacy Management, Drug Interactions","خبرة بإدارة سلاسل الصيدليات الكبرى ومراجعة الوصفات الطبية.","Experienced managing chain pharmacies and clinical dispensing."],
  ["sk-14","specMedical","أ. ندى محمد السيد","Nada Mohamed El-Sayed","أخصائية تمريض عناية مركزة","ICU Registered Nurse",5,"المنوفية","Menoufia","01066440304","valid","عناية مركزة، أجهزة تنفس، طوارئ، داتافلو","ICU Care, Ventilators, ER, DataFlow","بكالوريوس تمريض وخبرة 5 سنوات بالعناية المركزة والطوارئ.","BSN nurse with 5 years ICU and emergency department experience."],
  ["sk-15","specMedical","أ. رامي سمير كامل","Ramy Samir Kamel","أخصائي تحاليل طبية","Medical Lab Technologist",6,"أسيوط","Assiut","01577550305","valid","سحب عينات، كيمياء الدم، ميكروبيولوجي","Phlebotomy, Clinical Chemistry, Microbiology","خبرة في تشغيل أجهزة التحاليل الأوتوماتيكية ومراقبة الجودة المعملية.","Experienced operating automated analyzers and lab QC."],

  // 4. المحاسبة والمالية والإدارة
  ["sk-16","specAccounting","أ. وليد حمدي عزام","Waleed Hamdy Azzam","محاسب مالي أول","Senior Financial Accountant",8,"القاهرة","Cairo","01088110401","valid","قوائم مالية، ضرائب، ERP، إكسل متقدم","Financial Statements, Tax, ERP, Advanced Excel","إعداد الميزانيات العمومية وإقفال الحسابات لشركات المقاولات والتجارة.","Preparing balance sheets and closing books for contracting and trading firms."],
  ["sk-17","specAccounting","أ. هبة الله أشرف","Hebatallah Ashraf","أخصائية موارد بشرية HR","HR Specialist",5,"الجيزة","Giza","01199220402","valid","توظيف، مرتبات، تأمينات، شؤون عاملين","Recruitment, Payroll, Social Insurance, Personnel","خبرة في إدارة ملفات الموظفين والمرتبات والمقابلات الوظيفية.","Skilled in full-cycle recruitment, payroll, and personnel affairs."],
  ["sk-18","specAccounting","أ. طارق جمال الدين","Tarek Gamal Eldin","محاسب تكاليف ومخازن","Cost & Inventory Accountant",6,"الدقهلية","Dakahlia","01211330403","valid","حساب تكلفة، جرد، أودو، ساب","Costing, Inventory Audit, Odoo, SAP","متخصص في ضبط تكاليف المصانع والمطاعم والمخازن الكبرى.","Specialized in factory, restaurant, and warehouse cost control."],
  ["sk-19","specAccounting","أ. شريف محسن فوزي","Sherif Mohsen Fawzy","مدير إداري وتشغيل","Operations & Admin Manager",10,"الإسكندرية","Alexandria","01022440404","valid","إدارة فرق، تخطيط، تقارير أداء، قيادة","Team Leadership, Planning, KPIs, Operations","خبرة 10 سنوات في إدارة فروع الشركات وتنظيم سير العمل.","10 years managing company branches and daily operations."],
  ["sk-20","specAccounting","أ. آية ناصر عبدالحميد","Aya Nasser Abdelhamid","سكرتيرة تنفيذية ومنسقة مكتب","Executive Secretary",4,"القاهرة","Cairo","01533550405","valid","إنجليزية ممتازة، أوفيس، تنظيم مواعيد","Fluent English, MS Office, Scheduling","خبرة في تنسيق اجتماعات الإدارة العليا والمراسلات الرسمية.","Experienced supporting executive leadership and official correspondence."],

  // 5. التعليم والتدريس واللغات
  ["sk-21","specEducation","أ. محمد عبدالفتاح نور","Mohamed Abdelfattah Nour","معلم لغة إنجليزية","English Language Teacher",7,"القاهرة","Cairo","01044110501","valid","مناهج دولية، IELTS، محادثة، تأسيس","International Curricula, IELTS, Conversation","خبرة بتدريس المدارس الدولية ومراكز اللغات وتأهيل السفر.","Experienced teaching international schools and IELTS preparation."],
  ["sk-22","specEducation","أ. رانيا وجيه متولي","Rania Wagih Metwally","معلمة رياضيات Math","Mathematics Teacher (Math)",6,"الجيزة","Giza","01155220502","valid","مناهج لغات، SAT، تبسيط رياضيات","Language Schools, SAT, Interactive Math","خبرة تدريس Math للمرحلتين الإعدادية والثانوية بالمدارس الخاصة.","Teaching Math for preparatory and secondary language schools."],
  ["sk-23","specEducation","أ. عبدالرحمن علي طه","Abdelrahman Ali Taha","معلم لغة عربية وتربية إسلامية","Arabic & Islamic Studies Teacher",8,"المنيا","Minya","01266330503","valid","نحو، تحفيظ قرآن، مناهج الخليج","Arabic Grammar, Quran, Gulf Curricula","خبرة 8 سنوات بتدريس اللغة العربية لغير الناطقين ومدارس الخليج.","8 years teaching Arabic and Islamic studies for Gulf schools."],
  ["sk-24","specEducation","أ. إيمان سعيد حسني","Eman Saeed Hosny","معلمة رياض أطفال ومونتيسوري","KG & Montessori Teacher",5,"الإسكندرية","Alexandria","01077440504","valid","مونتيسوري، تعديل سلوك، أنشطة تفاعلية","Montessori, Child Activities, Phonics","شهادة مونتيسوري وخبرة بتأسيس الأطفال باللغتين العربية والإنجليزية.","Certified Montessori teacher bilingual in Arabic and English."],
  ["sk-25","specEducation","أ. حازم لطفي شاهين","Hazem Lotfy Shaheen","معلم علوم وكيمياء Science","Science & Chemistry Teacher",6,"الغربية","Gharbia","01588550505","valid","مختبرات، مناهج دولية، تعليم أونلاين","Lab Experiments, IGCSE, Online Teaching","خبرة بتدريس Science للمدارس اللغات والدولية.","Experienced teaching Science and Chemistry for international tracks."],

  // 6. البرمجة وتكنولوجيا المعلومات
  ["sk-26","specIT","م. زياد حسام الدين","Ziad Hossam Eldin","مطور مواقع وتطبيقات Full-Stack","Full-Stack Web Developer",5,"القاهرة","Cairo","01099110601","valid","JavaScript, React, Node.js, Firebase","JavaScript, React, Node.js, Firebase","بناء تطبيقات الويب والموبايل الحديثة وربط قواعد البيانات.","Building modern web/PWA apps and scalable cloud backends."],
  ["sk-27","specIT","م. بلال أيمن شوقي","Belal Ayman Shawky","مهندس دعم فني وشبكات IT","IT Support & Network Engineer",6,"الجيزة","Giza","01110220602","valid","CCNA، سيرفرات، كاميرات، صيانة شبكات","CCNA, Servers, CCTV, Network Maintenance","خبرة في تأسيس شبكات الشركات وإدارة السيرفرات والدعم الفني.","Setting up corporate networks, servers, CCTV, and helpdesk."],
  ["sk-28","specIT","أ. سلمى مصطفى كمال","Salma Mostafa Kamal","مصممة جرافيك وUI/UX","Graphic & UI/UX Designer",4,"الإسكندرية","Alexandria","01221330603","valid","فوتوشوب، إليستريتور، فيجما، سوشيال ميديا","Photoshop, Illustrator, Figma, Branding","تصميم الهويات البصرية وواجهات التطبيقات وحملات السوشيال ميديا.","Brand identities, mobile app interfaces, and social media visuals."],
  ["sk-29","specIT","أ. مروان تامر العشري","Marwan Tamer El-Ashry","أخصائي تسويق رقمي وميديا باير","Digital Marketing & Media Buyer",5,"القاهرة","Cairo","01032440604","valid","إعلانات ميتا، جوجل، SEO، تحليل بيانات","Meta Ads, Google Ads, SEO, Analytics","إدارة الحملات الإعلانية الممولة وزيادة المبيعات للمتاجر والشركات.","Managing paid ad campaigns and scaling ROI for brands."],
  ["sk-30","specIT","أ. أدهم خالد نصار","Adham Khaled Nassar","محلل بيانات وقواعد بيانات","Data & BI Analyst",4,"الدقهلية","Dakahlia","01543550605","valid","Power BI, SQL, Python, Excel","Power BI, SQL, Python, Excel","تحويل بيانات الشركات إلى تقارير ولوحات متابعة دقيقة للقرارات.","Turning business data into actionable dashboards and reports."],

  // 7. الفنادق والمطاعم والضيافة
  ["sk-31","specHospitality","شيف علاء محمد بدوي","Chef Alaa Mohamed Badawy","شيف عمومي شرقي وغربي","Executive Chef (Oriental & Western)",12,"القاهرة","Cairo","01054110701","valid","مطبخ شرقي، غربي، بوفيه مفتوح، HACCP","Oriental, Western, Open Buffet, HACCP","خبرة 12 سنة بفنادق 5 نجوم في شرم الشيخ ودبي وإدارة المطابخ.","12 years in 5-star hotels in Sharm El-Sheikh and Dubai."],
  ["sk-32","specHospitality","شيف محمود رجب علي","Chef Mahmoud Ragab Ali","شيف حلواني ومخبوزات","Pastry & Bakery Chef",8,"الجيزة","Giza","01165220702","valid","حلويات شرقية، غربية، مخبوزات، تورت","Oriental Sweets, French Pastry, Bakery","إجادة تامة للحلويات الشرقية والغربية وإدارة خطوط الإنتاج.","Expert in oriental sweets, artisan pastries, and bakery production."],
  ["sk-33","specHospitality","أ. ياسر فتحي منصور","Yasser Fathy Mansour","باريستا ومشرف كافيه","Senior Barista & Cafe Supervisor",5,"الإسكندرية","Alexandria","01276330703","valid","لاتيه آرت، قهوة مختصة، إدارة كافيه","Latte Art, Specialty Coffee, Cafe Ops","خبرة بسلاسل الكافيهات العالمية وتدريب فريق الباريستا.","Experienced in international coffee chains and specialty brews."],
  ["sk-34","specHospitality","أ. نورهان عادل حسن","Nourhan Adel Hassan","موظفة استقبال فنادق","Hotel Front Desk Receptionist",4,"القاهرة","Cairo","01087440704","valid","أوبرا، إنجليزية ممتازة، خدمة نزلاء","Opera PMS, Fluent English, Guest Relations","خبرة 4 سنوات باستقبال فنادق 5 نجوم والتعامل مع الجنسيات المختلفة.","4 years front office experience in 5-star international hotels."],
  ["sk-35","specHospitality","أ. حسني إبراهيم علام","Hosny Ibrahim Allam","مدير مطعم وتشغيل أغذية","Restaurant Operations Manager",9,"السويس","Suez","01598550705","valid","إدارة مطاعم، ضبط هالك، خدمة عملاء","Restaurant Mgmt, Food Cost, Customer Service","خبرة في افتتاح وإدارة فروع المطاعم الكبرى وتحقيق التارجت.","Opening and managing high-volume restaurant branches."],

  // 8. المبيعات والتسويق وخدمة العملاء
  ["sk-36","specSales","أ. محمد سمير الديب","Mohamed Samir El-Deeb","مندوب مبيعات خارجية","Outdoor Sales Representative",6,"القاهرة","Cairo","01019110801","valid","تفاوض، رخصة قيادة، تحقيق تارجت، FMCG","Negotiation, Driving License, FMCG Sales","خبرة 6 سنوات بمبيعات شركات الأغذية ومواد البناء مع رخصة قيادة.","6 years outdoor sales in FMCG and building materials with license."],
  ["sk-37","specSales","أ. دينا خالد سليم","Dina Khaled Selim","مستشارة مبيعات عقارية","Real Estate Sales Consultant",5,"القاهرة","Cairo","01120220802","valid","مبيعات عقارية، CRM، تفاوض، إنجليزية","Real Estate, CRM, Closing Deals, English","خبرة بالتجمع الخامس والعاصمة الإدارية وبيع الوحدات السكنية والتجارية.","Experienced in New Cairo and New Capital residential/commercial sales."],
  ["sk-38","specSales","أ. عمرو يحيى شلبي","Amr Yehia Shalaby","مشرف خدمة عملاء وكول سنتر","Customer Service Supervisor",7,"الجيزة","Giza","01231330803","valid","إدارة مكالمات، حل شكاوى، إنجليزية، جودة","Call Center Ops, Escalations, QA, English","خبرة بقيادة فرق خدمة العملاء لشركات الاتصالات والبنوك.","Leading customer support teams for telecom and banking sectors."],
  ["sk-39","specSales","أ. تامر صبحي جودة","Tamer Sobhy Gouda","مدير مبيعات وتطوير أعمال","Sales & Business Development Manager",10,"الإسكندرية","Alexandria","01042440804","valid","مبيعات B2B، عقود، إدارة مناديب","B2B Sales, Contracts, Team Management","بناء خطط المبيعات وفتح أسواق جديدة في مصر والخليج.","Building sales strategies and opening new B2B markets."],
  ["sk-40","specSales","أ. منة الله أشرف","Mennatallah Ashraf","مسؤولة مبيعات متاجر إلكترونية","E-Commerce Sales Specialist",4,"القليوبية","Qalyubia","01553550805","valid","تأكيد طلبات، واتساب بيزنس، مودريشن","Order Confirmation, WhatsApp Business, Moderation","خبرة بإدارة صفحات المبيعات وتحويل الرسائل إلى مبيعات فعلية.","Managing social commerce pages and converting inquiries to orders."],

  // 9. القيادة والنقل والمعدات الثقيلة
  ["sk-41","specDriving","أ. رمضان السيد خليل","Ramadan El-Sayed Khalil","سائق نقل ثقيل وتريلا (أولى)","Heavy Truck & Trailer Driver (Class 1)",12,"الشرقية","Sharqia","01064110901","valid","رخصة درجة أولى، خطوط دولية، صيانة أولية","1st Class License, International Routes","خبرة 12 سنة قيادة تريلات ونقل ثقيل وطرق سريعة بالسعودية ومصر.","12 years driving heavy trailers across highways in Egypt and KSA."],
  ["sk-42","specDriving","أ. إبراهيم شعبان علي","Ibrahim Shaaban Ali","سائق كلارك ورافعة شوكية","Forklift Operator",7,"الإسماعيلية","Ismailia","01175220902","valid","كلارك كهرباء وديزل، سلامة مخازن، شهادة معتمدة","Electric & Diesel Forklift, Warehouse Safety","خبرة بالمصانع والموانئ والمخازن اللوجستية الكبرى.","Experienced in ports, factories, and large logistics warehouses."],
  ["sk-43","specDriving","أ. صبري عبدالعزيز","Sabry Abdelaziz","مشغل حفار ولودر ومعدات ثقيلة","Excavator & Loader Operator",10,"الدقهلية","Dakahlia","01286330903","valid","حفار، لودر، بوكلين، أعمال طرق","Excavator, Wheel Loader, Earthworks","خبرة 10 سنوات في مشاريع الطرق والحفر والردم والبنية التحتية.","10 years operating heavy earthmoving machinery in infrastructure."],
  ["sk-44","specDriving","أ. مصطفى عادل رشاد","Mostafa Adel Rashad","سائق خاص وتنفيذي","Private Executive Driver",8,"القاهرة","Cairo","01097440904","valid","قيادة أوتوماتيك، GPS، التزام وأمانة","Automatic Cars, GPS, High Discretion","سائق خاص ملتزم، مظهر لائق، وخبرة بالعمل مع العائلات والمديرين.","Reliable private driver with neat appearance for VIPs and families."],
  ["sk-45","specDriving","أ. حمدي محمد فرحات","Hamdy Mohamed Farhat","مشغل ونش برجي وموبايل كرين","Tower & Mobile Crane Operator",11,"السويس","Suez","01518550905","valid","ونش برجي، موبايل كرين، إشارات رفع","Tower Crane, Mobile Crane, Rigging Safety","حاصل على شهادة تشغيل أوناش وخبرة بأبراج الخليج ومصر.","Certified crane operator experienced in high-rise tower projects."],

  // 10. الفنيين والصيانة والحرف المهنية
  ["sk-46","specTech","أ. هاني رفاعي محمد","Hany Refaie Mohamed","فني تكييف وتبريد مركزي","HVAC & Refrigeration Technician",9,"القاهرة","Cairo","01029111001","valid","سبليت، مركزي، تشيلر، شحن فريون، صيانة","Split, Central AC, Chillers, Maintenance","صيانة وتركيب جميع أنواع التكييفات وغرف التبريد بدقة عالية.","Installing and servicing all AC systems and cold storage rooms."],
  ["sk-47","specTech","أ. أشرف جمال الدين","Ashraf Gamal Eldin","كهربائي كنترول وصيانة صناعية","Industrial Control Electrician",10,"القليوبية","Qalyubia","01130221002","valid","كلاسيك كنترول، PLC، لوحات مصانع","Classic Control, PLC, Industrial Panels","خبرة بصيانة خطوط الإنتاج والمواتير ولوحات التحكم بالمصانع.","Maintaining factory production lines, motors, and control panels."],
  ["sk-48","specTech","أ. محمد صابر عيد","Mohamed Saber Eid","ميكانيكي سيارات حديثة وديزل","Auto & Diesel Mechanic",8,"الجيزة","Giza","01241331003","valid","كشف أعطال كمبيوتر، عمرة مواتير، ديزل","OBD Diagnostics, Engine Overhaul, Diesel","خبرة بمراكز الصيانة المعتمدة للسيارات الملاكي والنقل.","Experienced in authorized service centers for passenger and diesel vehicles."],
  ["sk-49","specTech","أ. ناصر عبدالحميد","Nasser Abdelhamid","فني لحام أرجون وكهرباء 6G","Certified 6G & TIG Welder",9,"الإسكندرية","Alexandria","01052441004","valid","لحام 6G، أرجون، مواسير بترول، هياكل","6G Welding, TIG/Argon, Pipelines, Steel","فني لحام معتمد لخطوط المواسير والمنشآت المعدنية ومشاريع البترول.","Certified welder for pipelines, steel structures, and oil/gas sites."],
  ["sk-50","specTech","أ. علاء شحاتة حسن","Alaa Shehata Hassan","فني سباكة وصحية وشبكات","Plumbing & Sanitary Technician",7,"الغربية","Gharbia","01563551005","valid","تأسيس سباكة، مضخات، سخانات مركزية","Pipefitting, Pumps, Central Water Heaters","تأسيس وتشطيب سباكة الفنادق والفيلات والمستشفيات.","Rough-in and finishing plumbing for villas, hotels, and clinics."],

  // 11. الزراعة والبيطرة والإنتاج الحيواني
  ["sk-51","specAgriculture","م. أحمد جلال سليمان","Eng. Ahmed Galal Soliman","مهندس زراعي لاندسكيب","Landscape Agricultural Engineer",7,"القاهرة","Cairo","01074111101","valid","تصميم حدائق، شبكات ري، نجيلة ونخيل","Landscaping, Irrigation, Palms & Turf","خبرة في تنفيذ وصيانة اللاندسكيب للكمبوندات والمنتجعات السياحية.","Designing and maintaining landscaping for compounds and resorts."],
  ["sk-52","specAgriculture","م. محمود عبدالعال","Eng. Mahmoud Abdelaal","مهندس صوبات وزراعة محمية","Greenhouse & Hydroponics Engineer",6,"البحيرة","Beheira","01185221102","valid","صوبات مكيفة، زراعة مائية، تسميد ومكافحة","Climate Greenhouses, Hydroponics, Fertigation","خبرة بمزارع الخضروات التصديرية والصوبات المكيفة بالخليج.","Experienced in export vegetable farms and cooled greenhouses."],
  ["sk-53","specAgriculture","د. كريم فؤاد نصير","Dr. Karim Fouad Nosseir","طبيب بيطري مزارع ألبان","Veterinarian (Dairy & Livestock)",6,"الشرقية","Sharqia","01296331103","valid","رعاية أبقار، تلقيح، تغذية، تحصينات","Cattle Care, Reproduction, Nutrition, Vaccines","خبرة بإدارة القطعان والتحصينات في مزارع الألبان والتسمين الكبرى.","Managing herd health and biosecurity in large dairy farms."],
  ["sk-54","specAgriculture","أ. سامح عبدالناصر","Sameh Abdelnasser","مشرف مزارع دواجن مغلقة","Poultry Farm Supervisor",8,"الدقهلية","Dakahlia","01017441104","valid","عنابر مغلقة، تهوية وتبريد، متابعة دورات","Closed Houses, Climate Control, Broiler Cycles","خبرة 8 سنوات في تشغيل عنابر الدواجن المغلقة وتحقيق أعلى أوزان.","8 years running closed poultry houses with strong feed conversion."],
  ["sk-55","specAgriculture","أ. رجب محمود علي","Ragab Mahmoud Ali","فني شبكات ري حديث ومحوري","Modern & Pivot Irrigation Tech",7,"المنيا","Minya","01528551105","valid","ري بالتنقيط، رشاشات، بيفوت، مضخات","Drip Irrigation, Sprinklers, Center Pivot, Pumps","تركيب وصيانة شبكات الري الحديث والمحوري للمزارع الكبرى.","Installing and servicing drip and center-pivot irrigation systems."],

  // 12. الأمن والسلامة واللوجستيات
  ["sk-56","specSafety","أ. إسلام طارق مبروك","Islam Tarek Mabrouk","أخصائي سلامة وصحة مهنية HSE","HSE Safety Officer (OSHA/NEBOSH)",7,"القاهرة","Cairo","01039111201","valid","أوشا، نيبوش، تقييم مخاطر، إسعافات أولية","OSHA, NEBOSH, Risk Assessment, First Aid","خبرة 7 سنوات في تطبيق معايير السلامة بالمواقع الإنشائية والمصانع.","7 years enforcing HSE standards in construction sites and plants."],
  ["sk-57","specSafety","أ. حاتم محمد شلبي","Hatem Mohamed Shalaby","مشرف مخازن ولوجستيات","Warehouse & Logistics Supervisor",8,"الإسكندرية","Alexandria","01140221202","valid","إدارة مخزون، FIFO، ساب، شحن وتفريغ","Inventory Control, FIFO, SAP, Dispatch","إدارة المخازن الكبرى وتقليل الفاقد وتنظيم حركة الشحن اليومية.","Managing high-volume warehouses and daily dispatch operations."],
  ["sk-58","specSafety","أ. أيمن سعيد الجزار","Ayman Saeed El-Gazzar","منسق سلاسل إمداد ومشتريات","Supply Chain & Procurement Coordinator",6,"الجيزة","Giza","01251331203","valid","مشتريات محلية وخارجية، تخليص جمركي، تفاوض","Procurement, Customs Clearance, Vendor Negotiation","خبرة في توفير الخامات والتفاوض مع الموردين ومتابعة الشحنات.","Sourcing materials, vendor negotiations, and shipment tracking."],
  ["sk-59","specSafety","أ. وائل صلاح منصور","Wael Salah Mansour","مشرف أمن وحراسة منشآت","Facility Security Supervisor",9,"القاهرة","Cairo","01062441204","valid","تأمين منشآت، كاميرات CCTV، طوارئ","Site Security, CCTV Monitoring, Emergency Response","خبرة بتأمين المولات والفنادق وإدارة ورديات أفراد الأمن.","Managing security shifts and CCTV operations for malls and hotels."],
  ["sk-60","specSafety","أ. سيف الدين حسان","Seif Eldin Hassan","مراقب جودة صناعية وغذائية QC","Quality Control Inspector (ISO)",5,"الشرقية","Sharqia","01573551205","valid","ISO 9001، HACCP، فحص عينات، تقارير","ISO 9001, HACCP, Sampling, QC Reports","فحص خطوط الإنتاج وضمان مطابقة المنتجات للمواصفات القياسية.","Inspecting production lines for ISO and quality compliance."]
];

export const SEED_SEEKERS = RAW_SEEKERS.map((r) => ({
  id: r[0],
  category: "seeker",
  isSeed: true,
  posterId: "seed",
  specialty: r[1],
  title: { ar: r[4], en: r[5] },
  country: { ar: r[7], en: r[8] },
  salary: { ar: `${r[6]} سنوات خبرة`, en: `${r[6]} yrs exp` },
  requirements: { ar: r[13], en: r[14] },
  phone: r[9],
  portfolio: {
    fullName: { ar: r[2], en: r[3] },
    jobTitle: { ar: r[4], en: r[5] },
    specialty: r[1],
    experienceYears: r[6],
    city: { ar: r[7], en: r[8] },
    phone: r[9],
    passportStatus: r[10],
    skills: { ar: r[11], en: r[12] },
    bio: { ar: r[13], en: r[14] },
    photoBase64: ""
  },
  createdAtMs: 1732800000000
}));

// ===== الكورسات الـ 4 الأساسية (تبدأ بعد شهر ونصف - منتصف يناير 2027 - بأسعار سوق مخفضة) =====
export const SEED_COURSES = [
  {
    id: "crs-english",
    type: "course",
    isSeed: true,
    title: {
      ar: "كورس اللغة الإنجليزية للمحادثة والعمل والسفر",
      en: "English for Work, Interviews & Travel"
    },
    startDate: "2027-01-15",
    priceEGP: 650,
    marketPriceEGP: 1400,
    duration: { ar: "6 أسابيع (أونلاين تفاعلي + شهادة معتمدة)", en: "6 Weeks (Live Online + Verified Certificate)" },
    body: {
      ar: "تأهيل عملي للمحادثة ومقابلات العمل بالخارج ومصطلحات الشغل اليومية بدون تعقيد.",
      en: "Practical training for workplace conversation, job interviews abroad, and daily communication."
    }
  },
  {
    id: "crs-osha",
    type: "course",
    isSeed: true,
    title: {
      ar: "كورس السلامة والصحة المهنية (الأوشا OSHA - 30 ساعة)",
      en: "Occupational Safety & Health (OSHA 30-Hour)"
    },
    startDate: "2027-01-16",
    priceEGP: 950,
    marketPriceEGP: 2000,
    duration: { ar: "4 أسابيع (إنشاءات وصناعات عامة + شهادة)", en: "4 Weeks (Construction & General Industry + Cert)" },
    body: {
      ar: "مطلوب بقوة في شركات المقاولات والمصانع والخليج. يشمل تقييم المخاطر، العمل على ارتفاعات، والحرائق.",
      en: "Highly demanded in contracting, factories, and Gulf jobs. Covers risk assessment, heights, and fire safety."
    }
  },
  {
    id: "crs-firstaid",
    type: "course",
    isSeed: true,
    title: {
      ar: "كورس الإسعافات الأولية والطوارئ المهنية",
      en: "First Aid & Workplace Emergency Response"
    },
    startDate: "2027-01-18",
    priceEGP: 400,
    marketPriceEGP: 850,
    duration: { ar: "أسبوعان (تطبيق عملي + شهادة معتمدة)", en: "2 Weeks (Practical Training + Verified Certificate)" },
    body: {
      ar: "التعامل السريع مع حالات الإغماء، الحروق، الكسور، الإنعاش القلبي CPR وإصابات مواقع العمل.",
      en: "Fast response for fainting, burns, fractures, CPR, and workplace injuries."
    }
  },
  {
    id: "crs-entrepreneurship",
    type: "course",
    isSeed: true,
    title: {
      ar: "كورس ريادة الأعمال وإدارة المشاريع الصغيرة",
      en: "Entrepreneurship & Small Business Management"
    },
    startDate: "2027-01-20",
    priceEGP: 600,
    marketPriceEGP: 1300,
    duration: { ar: "4 أسابيع (دراسة جدوى + خطة تسويق + شهادة)", en: "4 Weeks (Feasibility Study + Marketing + Cert)" },
    body: {
      ar: "إزاي تبدأ مشروعك برأس مال مناسب، تحسب التكلفة والربح صح، وتسوّق لخدمتك أو منتجك بنجاح.",
      en: "How to launch a lean business, calculate costs and margins accurately, and market effectively."
    }
  }
];

// ===== نصائح السفر والتوظيف الآمن (للصفحة الرئيسية) =====
export const SEED_ADVICE = [
  {
    id: "adv-1",
    type: "advice",
    isSeed: true,
    title: { ar: "لا تدفع أي مبالغ قبل استلام العقد الموثّق", en: "Never Pay Fees Before Receiving a Verified Contract" },
    body: {
      ar: "تأكد دائماً من رقم ترخيص مكتب إلحاق العمالة، وقانوناً العمولة لا تزيد عن 2% من راتب السنة الأولى فقط بعد استلام العقد.",
      en: "Always verify the agency license number. By Egyptian law, commission cannot exceed 2% of first-year salary after receiving the contract."
    }
  },
  {
    id: "adv-2",
    type: "advice",
    isSeed: true,
    title: { ar: "راجع بنود السكن والانتقالات والعمل الإضافي", en: "Check Housing, Transport & Overtime Clauses" },
    body: {
      ar: "قبل التوقيع، تأكد أن العقد يذكر بوضوح الراتب الأساسي، بدل السكن، التذاكر السنوية، والتأمين الطبي.",
      en: "Before signing, confirm basic salary, housing allowance, annual flights, and medical insurance are clearly stated."
    }
  },
  {
    id: "adv-3",
    type: "advice",
    isSeed: true,
    title: { ar: "جهّز بورتفوليو احترافي بالإنجليزي والعربي", en: "Keep a Clean Bilingual Portfolio Ready" },
    body: {
      ar: "أغلب مكاتب السفر والشركات تفضّل السيرة الذاتية الواضحة ببيانات تواصل محدثة وسنوات خبرة دقيقة.",
      en: "Most agencies and employers prefer a crisp CV with updated contact info and clear years of experience."
    }
  }
];

// ===== الإعلانات المميزة (أسفل الصفحة الرئيسية) =====
export const SEED_FEATURED = [
  {
    id: "feat-1",
    type: "featured",
    isSeed: true,
    title: { ar: "عرض خاص: خصم على باقة كورسات يناير 2027", en: "Special Offer: Discount on January 2027 Courses" },
    body: {
      ar: "احجز مكانك الآن في كورسات الإنجليزي والأوشا والإسعافات الأولية وريادة الأعمال بأقل سعر في السوق وشهادة موثّقة بكود QR.",
      en: "Reserve your seat in English, OSHA, First Aid, and Entrepreneurship at competitive prices with QR-verified certificates."
    }
  },
  {
    id: "feat-2",
    type: "featured",
    isSeed: true,
    title: { ar: "هل تبحث شركتك عن عمالة مدربة ومتخصصين؟", en: "Looking for Trained Workers or Specialists?" },
    body: {
      ar: "استخدم زر (اطلب عمالة من آفاق) وسنتولى ترشيح أفضل الكفاءات المفحوصة من قاعدة بياناتنا مباشرة.",
      en: "Use the (Request Manpower from Afaq) button and we will match you with vetted talent directly."
    }
  }
];

// ===== صفحات مكاتب إلحاق العمالة بالخارج (مرخصة وموثقة) =====
export const SEED_AGENCIES = [
  {
    id: "ag-001",
    license: "1042",
    verified: true,
    name: { ar: "شركة الرواد لإلحاق العمالة بالخارج", en: "Al-Rowad Overseas Recruitment" },
    city: { ar: "القاهرة - مدينة نصر", en: "Cairo - Nasr City" },
    phone: "01001042001",
    about: {
      ar: "مكتب مرخص متخصص في توظيف الأطباء والمهندسين والفنيين بالسعودية والإمارات.",
      en: "Licensed agency specializing in doctors, engineers, and technicians for KSA & UAE."
    }
  },
  {
    id: "ag-002",
    license: "815",
    verified: true,
    name: { ar: "شركة النخبة للتوظيف الدولي", en: "Al-Nokhba International Recruitment" },
    city: { ar: "الجيزة - المهندسين", en: "Giza - Mohandessin" },
    phone: "01110815002",
    about: {
      ar: "توظيف الكوادر الطبية والتعليمية والمحاسبين لكبرى المجموعات الخليجية.",
      en: "Recruiting medical, educational, and accounting professionals for top Gulf groups."
    }
  },
  {
    id: "ag-003",
    license: "609",
    verified: true,
    name: { ar: "شركة الأفق للسفر والتوظيف", en: "Al-Ofok Travel & Recruitment" },
    city: { ar: "الإسكندرية - سموحة", en: "Alexandria - Smouha" },
    phone: "01220609003",
    about: {
      ar: "إلحاق عمالة فنية ومقاولات وفنادق ومطاعم بدول الخليج العربي.",
      en: "Overseas placement for construction, hospitality, and skilled trades in the Gulf."
    }
  },
  {
    id: "ag-004",
    license: "412",
    verified: false,
    name: { ar: "شركة الخليج العربي لإلحاق العمالة", en: "Arabian Gulf Manpower" },
    city: { ar: "القاهرة - الدقي", en: "Cairo - Dokki" },
    phone: "01090412004",
    about: {
      ar: "فرص عمل في السياقة والنقل الثقيل والمستودعات والزراعة.",
      en: "Opportunities in heavy driving, logistics, warehouses, and agriculture."
    }
  }
];

// ===== منشورات مكاتب إلحاق العمالة بالخارج (تظهر في قسم منشورات المكاتب + داخل صفحة كل مكتب) =====
export const SEED_AGENCY_POSTS = [
  {
    id: "ap-01",
    isSeed: true,
    agencyId: "ag-001",
    posterId: "seed-ag-001",
    agencyName: { ar: "شركة الرواد لإلحاق العمالة بالخارج", en: "Al-Rowad Overseas Recruitment" },
    agencyVerified: true,
    specialty: "specMedical",
    title: { ar: "مطلوب دكتور باطنة وطوارئ للعمل بالرياض", en: "Internal Medicine & ER Doctor Needed in Riyadh" },
    country: { ar: "السعودية - الرياض", en: "Saudi Arabia - Riyadh" },
    salary: { ar: "14,000 ريال + سكن عائلي + تأمين", en: "14,000 SAR + Family Housing + Insurance" },
    requirements: {
      ar: "خبرة لا تقل عن 3 سنوات، بروميتريك ساري أو جاهز للاختبار، مقابلات فورية الأسبوع القادم.",
      en: "Min 3 years experience, valid Prometric or ready to test. Immediate interviews next week."
    },
    createdAtMs: 1732805000000
  },
  {
    id: "ap-02",
    isSeed: true,
    agencyId: "ag-001",
    posterId: "seed-ag-001",
    agencyName: { ar: "شركة الرواد لإلحاق العمالة بالخارج", en: "Al-Rowad Overseas Recruitment" },
    agencyVerified: true,
    specialty: "specEngineering",
    title: { ar: "مطلوب مهندسين مدني ومشرفين تنفيذ (دبي)", en: "Civil Engineers & Site Supervisors (Dubai)" },
    country: { ar: "الإمارات - دبي", en: "UAE - Dubai" },
    salary: { ar: "6,500 - 9,000 درهم + سكن وانتقالات", en: "6,500 - 9,000 AED + Housing & Transport" },
    requirements: {
      ar: "خبرة في تنفيذ الفيلات والأبراج، إجادة قراءة اللوحات التنفيذية والتسليم للاستشاري.",
      en: "Experience in villas & towers execution, blueprint reading, and consultant handovers."
    },
    createdAtMs: 1732804000000
  },
  {
    id: "ap-03",
    isSeed: true,
    agencyId: "ag-002",
    posterId: "seed-ag-002",
    agencyName: { ar: "شركة النخبة للتوظيف الدولي", en: "Al-Nokhba International Recruitment" },
    agencyVerified: true,
    specialty: "specMedical",
    title: { ar: "مطلوب دكتور أسنان وممرضات عناية مركزة (جدة)", en: "Dentist & ICU Nurses Needed (Jeddah)" },
    country: { ar: "السعودية - جدة", en: "Saudi Arabia - Jeddah" },
    salary: { ar: "راتب مجزي + نسبة + سكن وتذاكر", en: "Competitive Salary + Commission + Housing" },
    requirements: {
      ar: "ترخيص مزاولة مهنة وخبرة بالمراكز الطبية الكبرى، السفر خلال 3 أسابيع.",
      en: "Valid practice license and strong clinical experience. Travel within 3 weeks."
    },
    createdAtMs: 1732803000000
  },
  {
    id: "ap-04",
    isSeed: true,
    agencyId: "ag-002",
    posterId: "seed-ag-002",
    agencyName: { ar: "شركة النخبة للتوظيف الدولي", en: "Al-Nokhba International Recruitment" },
    agencyVerified: true,
    specialty: "specAccounting",
    title: { ar: "مطلوب محاسب عام وتكاليف لشركة مقاولات", en: "General & Cost Accountant for Contracting Co." },
    country: { ar: "السعودية - الدمام", en: "Saudi Arabia - Dammam" },
    salary: { ar: "4,500 ريال + سكن وإقامة", en: "4,500 SAR + Housing & Iqama" },
    requirements: {
      ar: "بكالوريوس تجارة، خبرة 4 سنوات على برامج ERP وإعداد المستخلصات.",
      en: "Bachelor of Commerce, 4+ years on ERP software and contracting billing."
    },
    createdAtMs: 1732802000000
  },
  {
    id: "ap-05",
    isSeed: true,
    agencyId: "ag-003",
    posterId: "seed-ag-003",
    agencyName: { ar: "شركة الأفق للسفر والتوظيف", en: "Al-Ofok Travel & Recruitment" },
    agencyVerified: true,
    specialty: "specHospitality",
    title: { ar: "مطلوب شيفات وباريستا لسلسلة فنادق بالكويت", en: "Chefs & Baristas for Hotel Chain in Kuwait" },
    country: { ar: "الكويت", en: "Kuwait" },
    salary: { ar: "350 - 500 دينار + سكن ووجبات", en: "350 - 500 KWD + Housing & Meals" },
    requirements: {
      ar: "خبرة بالفنادق والمطاعم لا تقل عن سنتين، مظهر لائق وجواز سفر ساري.",
      en: "Min 2 years hotel/restaurant experience, neat appearance, valid passport."
    },
    createdAtMs: 1732801000000
  },
  {
    id: "ap-06",
    isSeed: true,
    agencyId: "ag-003",
    posterId: "seed-ag-003",
    agencyName: { ar: "شركة الأفق للسفر والتوظيف", en: "Al-Ofok Travel & Recruitment" },
    agencyVerified: true,
    specialty: "specTech",
    title: { ar: "مطلوب فنيين تكييف مركزي وكهرباء كنترول", en: "Central HVAC & Control Electricians Needed" },
    country: { ar: "سلطنة عُمان - مسقط", en: "Oman - Muscat" },
    salary: { ar: "300 - 400 ريال عماني + سكن", en: "300 - 400 OMR + Accommodation" },
    requirements: {
      ar: "خبرة عملية في صيانة التشيلر واللوحات الصناعية، اختبار عملي بالقاهرة.",
      en: "Hands-on experience with chillers and control panels. Practical test in Cairo."
    },
    createdAtMs: 1732800000000
  }
];

// ===== مكاتب خدمات السفر (ترجمة معتمدة، تصديقات، حجز طيران، كشف طبي) =====
export const SEED_SERVICES = [
  {
    id: "srv-01",
    verified: true,
    category: { ar: "ترجمة معتمدة", en: "Certified Translation" },
    name: { ar: "مكتب البيان للترجمة المعتمدة للسفارات", en: "Al-Bayan Certified Translation Office" },
    city: { ar: "القاهرة - وسط البلد", en: "Cairo - Downtown" },
    phone: "01009988101",
    details: {
      ar: "ترجمة معتمدة لشهادات التخرج، الخبرة، العقود، وأوراق السفر لجميع السفارات خلال 24 ساعة.",
      en: "Embassy-certified translation for degrees, experience letters, and contracts within 24 hours."
    }
  },
  {
    id: "srv-02",
    verified: true,
    category: { ar: "تصديقات وتوثيق", en: "Document Attestation" },
    name: { ar: "مكتب إنجاز لتصديقات الخارجية والملحقية", en: "Enjaz Attestation & Legalization" },
    city: { ar: "الجيزة - المهندسين", en: "Giza - Mohandessin" },
    phone: "01118877202",
    details: {
      ar: "إنهاء تصديقات وزارة الخارجية، الغرفة التجارية، والملحقيات الثقافية بدون تعب.",
      en: "Fast MOFA, Chamber of Commerce, and embassy attestation handling."
    }
  },
  {
    id: "srv-03",
    verified: true,
    category: { ar: "كشف طبي للسفر", en: "Travel Medical Checkup" },
    name: { ar: "مركز السلام لتنسيق الكشف الطبي (جامكا / وافد)", en: "Al-Salam Travel Medical Coordination (Wafid/GAMCA)" },
    city: { ar: "القاهرة - مصر الجديدة", en: "Cairo - Heliopolis" },
    phone: "01227766303",
    details: {
      ar: "حجز مواعيد وافد/جامكا ومساعدة المسافرين في تجهيز الأوراق الطبية المعتمدة لدول الخليج.",
      en: "Wafid/GAMCA appointment booking and guidance for Gulf travel medical clearance."
    }
  },
  {
    id: "srv-04",
    verified: true,
    category: { ar: "حجز طيران وتأشيرات", en: "Flights & Visas" },
    name: { ar: "المسافر لحجوزات الطيران وتأمين السفر", en: "Al-Mosafer Flights & Travel Insurance" },
    city: { ar: "الإسكندرية - محطة الرمل", en: "Alexandria - Raml Station" },
    phone: "01066554404",
    details: {
      ar: "حجز تذاكر الطيران بأفضل الأسعار، تأمين سفر معتمد، وتجهيز ملفات التأشيرات السياحية والعمل.",
      en: "Competitive flight tickets, approved travel insurance, and visa file preparation."
    }
  }
];

// ===== وظائف آفاق الأولية (التي تنشرها إدارة آفاق فقط) =====
export const SEED_AFAQ_JOBS = [
  {
    id: "afaq-job-01",
    isSeed: true,
    category: "afaq",
    posterId: "afaq-admin",
    posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" },
    posterVerified: true,
    specialty: "specConstruction",
    title: { ar: "مطلوب مشرفين تنفيذ ومراقبين تشطيبات (عبر آفاق)", en: "Site & Finishing Supervisors Needed (via Afaq)" },
    country: { ar: "مصر - القاهرة الجديدة", en: "Egypt - New Cairo" },
    salary: { ar: "18,000 - 24,000 ج.م", en: "18,000 - 24,000 EGP" },
    requirements: {
      ar: "خبرة لا تقل عن 5 سنوات في تنفيذ الفيلات والتشطيبات، الترشح والمقابلة عبر إدارة منصة آفاق.",
      en: "Min 5 years experience in villas & finishing execution. Shortlisting via Afaq management."
    },
    createdAtMs: 1732806000000
  },
  {
    id: "afaq-job-02",
    isSeed: true,
    category: "afaq",
    posterId: "afaq-admin",
    posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" },
    posterVerified: true,
    specialty: "specSafety",
    title: { ar: "مطلوب أخصائيين سلامة وصحة مهنية (عبر آفاق)", en: "HSE Safety Officers Needed (via Afaq)" },
    country: { ar: "السعودية - نيوم والرياض", en: "Saudi Arabia - NEOM & Riyadh" },
    salary: { ar: "5,500 ريال + سكن وتأمين", en: "5,500 SAR + Housing & Insurance" },
    requirements: {
      ar: "شهادة أوشا معتمدة وخبرة بالمواقع الإنشائية، قدّم ببورتفوليوك على آفاق الآن.",
      en: "Certified OSHA and construction site experience. Apply with your Afaq portfolio now."
    },
    createdAtMs: 1732805500000
  }
];
