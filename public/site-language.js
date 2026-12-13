const siteLanguageRows = [
  ["Change language", "Change language", "تغيير اللغة"],
  ["Install the K.SELMA app", "Install the K.SELMA app", "ثبّت تطبيق K.SELMA"],
  ["Application navigation", "Application navigation", "التنقل في التطبيق"],
  ["K.SELMA Logo", "K.SELMA logo", "شعار K.SELMA"],
  ["Menu", "Menu", "القائمة"],
  ["Cour de l'école K.SELMA", "K.SELMA school courtyard", "ساحة مدرسة K.SELMA"],
  ["Blason K.SELMA", "K.SELMA crest", "شعار مدرسة K.SELMA"],
  ["Open map for Cité Abane Ramdane in Aïn Benian", "Open the map for Cité Abane Ramdane in Aïn Benian", "افتح خريطة حي عبان رمضان في عين البنيان"],
  ["Établissement Privé K.SELMA", "K.SELMA Private School", "مدرسة K.SELMA الخاصة"],
  ["Fermer", "Close", "إغلاق"],
  ["Logo", "Logo", "الشعار"],
  ["Nom et Prénom", "First and last name", "الاسم واللقب"],
  ["Ex: KSELMA-LYC-2026", "Example: KSELMA-LYC-2026", "مثال: KSELMA-LYC-2026"],
  ["Quoi de neuf aujourd'hui à K.SELMA ?", "What's new at K.SELMA today?", "ما الجديد اليوم في K.SELMA؟"],
  ["APPRENDRE · GRANDIR · RÉUSSIR", "LEARN · GROW · SUCCEED", "تعلّم · انمُ · انجح"],
  ["Activités culturelles, artistiques et sportives pour un développement complet", "Cultural, artistic and sports activities for well-rounded development", "أنشطة ثقافية وفنية ورياضية لتنمية متكاملة"],
  ["Agrément officiel du Ministère de l'Éducation Nationale", "Official approval from the Ministry of National Education", "اعتماد رسمي من وزارة التربية الوطنية"],
  ["Cycles (Primaire, CEM, Lycée)", "Levels (Primary, Middle School, High School)", "الأطوار (ابتدائي، متوسط، ثانوي)"],
  ["Enseignants qualifiés", "Qualified teachers", "أساتذة مؤهلون"],
  ["Explorer les niveaux", "Explore school levels", "اكتشف الأطوار الدراسية"],
  ["Fondé sur des valeurs de rigueur, d'innovation et d'épanouissement, l'établissement privé", "Built on values of discipline, innovation and personal growth, the private school", "تأسست المدرسة الخاصة على قيم الانضباط والابتكار والنمو، وترافق أبناءكم"],
  ["L'établissement privé", "The private school", "المدرسة الخاصة"],
  ["accompagne vos enfants du Primaire jusqu'au Lycée avec un encadrement pédagogique de haut niveau.", "supports your children from primary through high school with excellent teaching and guidance.", "من الابتدائي إلى الثانوي بإشراف تربوي متميز."],
  ["L'excellence éducative en Algérie", "Educational excellence in Algeria", "التميّز التعليمي في الجزائر"],
  ["L'établissement privé K.SELMA souhaite à l'ensemble de ses élèves une année scolaire pleine de succès, de persévérance et d'excellence. Le travail et la discipline sont les clés de votre avenir.", "K.SELMA Private School wishes all its students a successful school year filled with perseverance and excellence. Hard work and discipline are the keys to your future.", "تتمنى مدرسة K.SELMA الخاصة لجميع تلاميذها سنة دراسية مليئة بالنجاح والمثابرة والتميّز. فالعمل والانضباط مفتاح مستقبلكم."],
  ["Mot de la Direction & Vœux de Réussite", "A message from the school leadership", "كلمة الإدارة وتمنياتها بالنجاح"],
  ["Notre Philosophie et Notre Mission", "Our philosophy and mission", "فلسفتنا ورسالتنا"],
  ["Nous contacter", "Contact us", "اتصل بنا"],
  ["Programme national enrichi et modules de renforcement linguistique", "Enhanced national curriculum and language support", "منهاج وطني معزّز وبرامج دعم لغوي"],
  ["Présentation Détaillée de l'Établissement", "Discover our school", "تعرّف على مدرستنا"],
  ["Suivi rigoureux et communication permanente avec les familles", "Careful student support and regular family communication", "متابعة دقيقة وتواصل مستمر مع العائلات"],
  ["Taux de réussite (BEM/BAC)", "BEM/BAC success rate", "نسبة النجاح في شهادتي التعليم المتوسط والبكالوريا"],
  ["Une institution moderne alliant tradition académique, discipline rigoureuse et outils numériques de pointe.", "A modern school combining academic tradition, strong discipline and advanced digital tools.", "مؤسسة عصرية تجمع بين التقاليد الأكاديمية والانضباط والأدوات الرقمية المتطورة."],
  ["se distingue par une approche pédagogique innovante qui place l'élève au cœur du processus d'apprentissage. Notre encadrement repose sur l'écoute, le suivi individualisé et l'inculcation des valeurs morales et républicaines.", "stands out for an innovative approach that puts students at the centre of learning. Our support is built on listening, individual guidance and strong values.", "تتميّز بنهج تربوي مبتكر يضع التلميذ في صميم التعلم، ويعتمد على الإصغاء والمتابعة الفردية وترسيخ القيم."],
  ["ÉCOLE PRIVÉE K.SELMA", "K.SELMA PRIVATE SCHOOL", "مدرسة K.SELMA الخاصة"],
  ["Élèves inscrits", "Enrolled students", "التلاميذ المسجلون"],
  ["Établissement Privé d'Excellence", "Private School of Excellence", "مدرسة خاصة للتميّز"],
  ["Corps Enseignant d'Élite", "Outstanding teaching staff", "هيئة تدريس متميزة"],
  ["Des professeurs qualifiés, pédagogues et dévoués, assurant un suivi rigoureux.", "Qualified, dedicated teachers providing attentive student support.", "أساتذة مؤهلون ومتفانون يضمنون متابعة دقيقة."],
  ["DÉCOUVRIR K.SELMA", "DISCOVER K.SELMA", "اكتشف K.SELMA"],
  ["Infrastructures Modernes", "Modern facilities", "مرافق عصرية"],
  ["Notre Établissement en Profondeur", "Discover our school in depth", "اكتشف مدرستنا عن قرب"],
  ["Plateforme Numérique", "Digital platform", "المنصة الرقمية"],
  ["Salles spacieuses et climatisées, laboratoires scientifiques hautement équipés et bibliothèque fournie.", "Spacious air-conditioned classrooms, well-equipped science labs and a rich library.", "أقسام واسعة ومكيّفة ومخابر علمية مجهزة ومكتبة غنية."],
  ["Un espace de communication en temps réel reliant l'administration, les professeurs et les élèves.", "A real-time communication space connecting school leaders, teachers and students.", "فضاء تواصل فوري يربط الإدارة والأساتذة والتلاميذ."],
  ["Une infrastructure moderne, un corps professoral d'élite et une vision axée sur la réussite de chaque élève.", "Modern facilities, excellent teachers and a vision focused on every student's success.", "مرافق عصرية وأساتذة متميزون ورؤية تركز على نجاح كل تلميذ."],
  ["01 · Cycle Primaire (1AP – 5AP)", "01 · Primary cycle (1AP–5AP)", "01 · التعليم الابتدائي (1AP–5AP)"],
  ["02 · Collège CEM (1AM – 4AM)", "02 · Middle school CEM (1AM–4AM)", "02 · التعليم المتوسط (1AM–4AM)"],
  ["03 · Lycée (1AS – 3AS / BAC)", "03 · High school (1AS–3AS / BAC)", "03 · التعليم الثانوي (1AS–3AS / بكالوريا)"],
  ["ARCHITECTURE PÉDAGOGIQUE COMPLÈTE · DU PRIMAIRE AU BACCALAURÉAT", "A COMPLETE LEARNING JOURNEY · FROM PRIMARY TO BACCALAUREATE", "مسار تعليمي متكامل · من الابتدائي إلى البكالوريا"],
  ["CYCLE 01 · ENSEIGNEMENT PRIMAIRE", "CYCLE 01 · PRIMARY EDUCATION", "الطور 01 · التعليم الابتدائي"],
  ["CYCLE 02 · ENSEIGNEMENT MOYEN (CEM)", "CYCLE 02 · MIDDLE SCHOOL (CEM)", "الطور 02 · التعليم المتوسط"],
  ["CYCLE 03 · LYCÉE", "CYCLE 03 · HIGH SCHOOL", "الطور 03 · التعليم الثانوي"],
  ["Détails des Niveaux & Programmes", "School levels and programs", "تفاصيل الأطوار والبرامج"],
  ["Explorez l'ensemble de notre cursus scolaire : organisation des classes, programmes officiels enrichis, volumes horaires, filières du lycée et dispositifs de préparation aux examens nationaux (BEM & BAC).", "Explore our full curriculum: class structure, enriched programs, schedules, high-school pathways and preparation for national exams (BEM and BAC).", "اكتشفوا مسارنا الدراسي: تنظيم الأقسام والبرامج المعززة والتوقيت والشعب الثانوية والتحضير لامتحاني التعليم المتوسط والبكالوريا."],
  ["Cycle Primaire (De 6 à 11 ans)", "Primary cycle (ages 6–11)", "التعليم الابتدائي (من 6 إلى 11 سنة)"],
  ["Construire des fondations intellectuelles solides, l'amour de la lecture et le trilinguisme dès le plus jeune âge.", "Building strong foundations, a love of reading and multilingual skills from an early age.", "بناء أسس فكرية متينة وحب القراءة وتعلّم اللغات منذ الصغر."],
  ["Philosophie Pédagogique du Primaire", "Primary education philosophy", "الفلسفة التربوية للابتدائي"],
  ["Progression Détaillée par Niveau (1AP à 5AP)", "Detailed progression by grade (1AP–5AP)", "التدرج المفصل حسب المستوى (1AP إلى 5AP)"],
  ["1ère Année (1AP)", "Year 1 (1AP)", "السنة الأولى (1AP)"],
  ["2ème Année (2AP)", "Year 2 (2AP)", "السنة الثانية (2AP)"],
  ["3ème Année (3AP)", "Year 3 (3AP)", "السنة الثالثة (3AP)"],
  ["4ème Année (4AP)", "Year 4 (4AP)", "السنة الرابعة (4AP)"],
  ["5ème Année (5AP)", "Year 5 (5AP)", "السنة الخامسة (5AP)"],
  ["6 – 7 ans", "Ages 6–7", "6–7 سنوات"],
  ["7 – 8 ans", "Ages 7–8", "7–8 سنوات"],
  ["8 – 9 ans", "Ages 8–9", "8–9 سنوات"],
  ["9 – 10 ans", "Ages 9–10", "9–10 سنوات"],
  ["Vocabulaire oral de base.", "Basic spoken vocabulary.", "مفردات شفوية أساسية."],
  ["Consolidation de la lecture, grammaire simple.", "Reading consolidation and basic grammar.", "تعزيز القراءة وقواعد اللغة الأساسية."],
  ["Apprentissage de la lecture et écriture, calcul mental.", "Learning to read and write, and mental arithmetic.", "تعلم القراءة والكتابة والحساب الذهني."],
  ["Introduction des programmes de Français et d'Anglais.", "Introduction to French and English.", "مدخل إلى اللغتين الفرنسية والإنجليزية."],
  ["Initiation Sciences Physiques et SVT.", "Introduction to physical and life sciences.", "مبادئ العلوم الفيزيائية وعلوم الطبيعة والحياة."],
  ["Arithmétique et géométrie.", "Arithmetic and geometry.", "الحساب والهندسة."],
  ["Maîtrise de la rédaction et géométrie.", "Writing skills and geometry.", "إتقان التعبير الكتابي والهندسة."],
  ["Synthèse générale et préparation à l'entrée au CEM.", "General review and preparation for middle school.", "مراجعة عامة وتحضير للالتحاق بالمتوسط."],
  ["Collège — CEM (De 11 à 15 ans)", "Middle school — CEM (ages 11–15)", "التعليم المتوسط (من 11 إلى 15 سنة)"],
  ["Encadrement au Collège", "Middle-school support", "المتابعة في التعليم المتوسط"],
  ["Chaque matière est enseignée par un professeur spécialisé avec des Travaux Pratiques (TP).", "Each subject is taught by a specialist teacher and includes practical work.", "يدرّس كل مادة أستاذ مختص مع أعمال تطبيقية."],
  ["Maximum 22 élèves", "Maximum 22 students", "الحد الأقصى 22 تلميذًا"],
  ["Horaires quotidiens :", "Daily schedule:", "التوقيت اليومي:"],
  ["08h00 – 16h15", "8:00 AM – 4:15 PM", "08:00 – 16:15"],
  ["Matières Enseignées", "Subjects taught", "المواد المدرسة"],
  ["Domaine / Matière", "Area / subject", "المجال / المادة"],
  ["Coeff.", "Coeff.", "المعامل"],
  ["Passage en 1AM", "Promotion to 1AM", "الانتقال إلى 1AM"],
  ["Brevet d'Enseignement Moyen (BEM)", "Middle School Certificate (BEM)", "شهادة التعليم المتوسط (BEM)"],
  ["Coefficients BEM", "BEM coefficients", "معاملات شهادة التعليم المتوسط"],
  ["Structurer la pensée scientifique et excellence au BEM.", "Build scientific thinking and excel in the BEM.", "تنمية التفكير العلمي والتميز في شهادة التعليم المتوسط."],
  ["Lycée — Préparation au Baccalauréat", "High school — Baccalaureate preparation", "الثانوي — التحضير للبكالوريا"],
  ["Spécialisation académique de haut niveau et tremplin vers l'université.", "Advanced academic specialization and a pathway to university.", "تخصص أكاديمي متقدم وجسر نحو الجامعة."],
  ["Filières (1AS & 2AS & 3AS)", "Streams (1AS, 2AS and 3AS)", "الشعب (1AS و2AS و3AS)"],
  ["Lettres & Langues", "Arts and languages", "آداب ولغات"],
  ["Gestion & Économie", "Management and economics", "تسيير واقتصاد"],
  ["Sciences Expérimentales", "Experimental sciences", "علوم تجريبية"],
  ["Mathématiques", "Mathematics", "رياضيات"],
  ["Philosophie", "Philosophy", "فلسفة"],
  ["Multilinguisme et philosophie.", "Multilingualism and philosophy.", "تعدد اللغات والفلسفة."],
  ["Comptabilité et Économie.", "Accounting and economics.", "المحاسبة والاقتصاد."],
  ["Maths et Physique avancées.", "Advanced mathematics and physics.", "رياضيات وفيزياء متقدمة."],
  ["SVT, Physique, Maths.", "Life sciences, physics and mathematics.", "علوم الطبيعة والفيزياء والرياضيات."],
  ["Programme intensif et examens blancs.", "Intensive program and mock exams.", "برنامج مكثف وامتحانات تجريبية."],
  ["Devoirs surveillés type BAC hebdomadaires.", "Weekly supervised BAC-style tests.", "اختبارات أسبوعية محروسة بنمط البكالوريا."],
  ["Soutien intensif sur mesure.", "Personalized intensive support.", "دعم مكثف ومخصص."],
  ["Baccalauréat (BAC)", "Baccalaureate (BAC)", "شهادة البكالوريا"],
  ["Taux de réussite :", "Success rate:", "نسبة النجاح:"],
  ["Diplôme :", "Qualification:", "الشهادة:"],
  ["Sanction des études :", "Final qualification:", "الشهادة النهائية:"],
  ["Effectif par classe :", "Class size:", "عدد التلاميذ في القسم:"],
  ["Maximum 20 élèves", "Maximum 20 students", "الحد الأقصى 20 تلميذًا"],
  ["Objectifs", "Objectives", "الأهداف"],
  ["Matière", "Subject", "المادة"],
  ["Français / Anglais", "French / English", "الفرنسية / الإنجليزية"],
  ["Langue Française", "French language", "اللغة الفرنسية"],
  ["Langue Anglaise", "English language", "اللغة الإنجليزية"],
  ["Langue Arabe", "Arabic language", "اللغة العربية"],
  ["Arabe", "Arabic", "العربية"],
  ["Français", "French", "الفرنسية"],
  ["Anglais", "English", "الإنجليزية"],
  ["Grammaire et expression.", "Grammar and expression.", "القواعد والتعبير."],
  ["Communication et phonétique.", "Communication and phonetics.", "التواصل والصوتيات."],
  ["Approfondissement algèbre.", "Advanced algebra.", "تعميق الجبر."],
  ["Recherche documentaire.", "Research skills.", "البحث والتوثيق."],
  ["À l'école", "At school", "في المدرسة"],
  ["Cycles (Primaire, CEM, Lycée)", "Levels (Primary, Middle School, High School)", "الأطوار (ابتدائي، متوسط، ثانوي)"],
  ["RESTONS EN CONTACT", "LET'S KEEP IN TOUCH", "لنبقَ على تواصل"],
  ["Contact & Localisation", "Contact & location", "الاتصال والموقع"],
  ["Adresse", "Address", "العنوان"],
  ["Choisissez votre moyen de contact préféré.", "Choose your preferred way to contact us.", "اختر وسيلة التواصل المناسبة لك."],
  ["Contactez-nous", "Contact us", "اتصل بنا"],
  ["Email", "Email", "البريد الإلكتروني"],
  ["Facebook", "Facebook", "فيسبوك"],
  ["Voir sur Bing Maps ↗", "View on Bing Maps ↗", "عرض على خرائط Bing ↗"],
  ["WhatsApp", "WhatsApp", "واتساب"],
  ["WhatsApp · 0553 62 60 00", "WhatsApp · 0553 62 60 00", "واتساب · 0553 62 60 00"],
  ["Cité Abane Ramdane (ex. Cité française), 'Aïn Benian, Algeria, 16018 Aïn Bénian", "Cité Abane Ramdane, Aïn Benian, Algeria, 16018", "حي عبان رمضان، عين البنيان، الجزائر، 16018"],
  ["École Privée K.SELMA", "K.SELMA Private School", "مدرسة K.SELMA الخاصة"],
  ["École Privée K.SELMA · Aïn Benian", "K.SELMA Private School · Aïn Benian", "مدرسة K.SELMA الخاصة · عين البنيان"],
  ["Installer l’application", "Install the app", "تثبيت التطبيق"],
  ["APPLICATION K.SELMA", "K.SELMA APP", "تطبيق K.SELMA"],
  ["Installez l’application K.SELMA", "Install the K.SELMA app", "ثبّت تطبيق K.SELMA"],
  ["Votre espace scolaire et votre communauté, toujours à portée de main.", "Your school space and community, always within reach.", "فضاؤك المدرسي ومجتمعك دائمًا في متناولك."],
  ["Votre école, toujours à portée de main.", "Your school, always within reach.", "مدرستك دائمًا في متناولك."],
  ["ÉTABLISSEMENT PRIVÉ K.SELMA", "K.SELMA PRIVATE SCHOOL", "مدرسة K.SELMA الخاصة"],
  ["Accédez rapidement à votre espace scolaire depuis l’écran d’accueil.", "Quickly access your school space from your home screen.", "ادخل بسرعة إلى فضائك المدرسي من الشاشة الرئيسية."],
  ["ANDROID", "ANDROID", "أندرويد"],
  ["IPHONE & IPAD", "IPHONE & IPAD", "آيفون وآيباد"],
  ["Installer sur Android", "Install on Android", "التثبيت على أندرويد"],
  ["Installer sur iPhone ou iPad", "Install on iPhone or iPad", "التثبيت على آيفون أو آيباد"],
  ["Ajoutez K.SELMA à l’écran d’accueil avec Chrome.", "Add K.SELMA to your home screen using Chrome.", "أضف K.SELMA إلى الشاشة الرئيسية باستخدام Chrome."],
  ["Utilisez le menu Partager de Safari pour ajouter l’application à l’écran d’accueil.", "Use Safari's Share menu to add the app to your home screen.", "استخدم قائمة المشاركة في Safari لإضافة التطبيق إلى الشاشة الرئيسية."],
  ["Voir les étapes iOS", "View iOS steps", "عرض خطوات iOS"],
  ["J’ai compris", "Got it", "فهمت"],
  ["Installation sur iPhone ou iPad", "Install on iPhone or iPad", "التثبيت على آيفون أو آيباد"],
  ["Installation sur Android", "Install on Android", "التثبيت على أندرويد"],
  ["Ouvrez cette page dans Safari.", "Open this page in Safari.", "افتح هذه الصفحة في Safari."],
  ["Touchez le bouton Partager.", "Tap the Share button.", "اضغط زر المشاركة."],
  ["Choisissez « Sur l’écran d’accueil », puis touchez « Ajouter ».","Choose “Add to Home Screen”, then tap “Add”.","اختر «إضافة إلى الشاشة الرئيسية»، ثم اضغط «إضافة»."],
  ["Ouvrez cette page dans Chrome.", "Open this page in Chrome.", "افتح هذه الصفحة في Chrome."],
  ["Touchez le menu à trois points en haut à droite.", "Tap the three-dot menu in the top-right corner.", "اضغط قائمة النقاط الثلاث في أعلى اليمين."],
  ["Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».","Choose “Install app” or “Add to Home screen”.","اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."],
  ["Connexion", "Sign in", "تسجيل الدخول"],
  ["Mot de passe", "Password", "كلمة المرور"],
  ["Se connecter", "Sign in", "تسجيل الدخول"],
  ["Créer un Compte", "Create an account", "إنشاء حساب"],
  ["CEM", "Middle School", "متوسط"],
  ["Code d'invitation (Admin)", "Invitation code (Admin)", "رمز الدعوة (المدير)"],
  ["Enseignant", "Teacher", "أستاذ"],
  ["Lycée", "High School", "ثانوي"],
  ["Niveau / Cycle", "School level", "المستوى الدراسي"],
  ["Nom Complet", "Full name", "الاسم الكامل"],
  ["Primaire", "Primary", "ابتدائي"],
  ["S'inscrire", "Register", "إنشاء الحساب"],
  ["Type de compte", "Account type", "نوع الحساب"],
  ["Un code d'invitation créé par l'administrateur est nécessaire pour chaque type de compte.", "An administrator-issued invitation code is required for every account type.", "يلزم رمز دعوة ينشئه المدير لكل نوع حساب."],
  ["Élève", "Student", "تلميذ"],
  ["Fil", "Feed", "الخلاصة"],
  ["Fil d'actualité", "News feed", "آخر الأخبار"],
  ["Devoirs", "Homework", "الواجبات"],
  ["Emploi", "Schedule", "الجدول"],
  ["Emploi du temps", "Class schedule", "الجدول الدراسي"],
  ["Profil", "Profile", "الملف الشخصي"],
  ["Room Programme (Prof)", "Teacher program room", "فضاء برنامج الأستاذ"],
  ["Déconnexion", "Sign out", "تسجيل الخروج"],
  ["Joindre une photo (Caméra / Galerie)", "Attach a photo (Camera / Gallery)", "إرفاق صورة (الكاميرا / المعرض)"],
  ["Partager une publication", "Share a post", "مشاركة منشور"],
  ["Publier", "Post", "نشر"],
  ["Devoirs & Exercices (Homework)", "Homework & exercises", "الواجبات والتمارين"],
  ["08:00 - 10:00", "8:00 AM – 10:00 AM", "08:00 - 10:00"],
  ["10:00 - 12:00", "10:00 AM – 12:00 PM", "10:00 - 12:00"],
  ["13:00 - 15:00", "1:00 PM – 3:00 PM", "13:00 - 15:00"],
  ["Civique", "Civics", "التربية المدنية"],
  ["Dimanche", "Sunday", "الأحد"],
  ["Histoire-Géo", "History & Geography", "التاريخ والجغرافيا"],
  ["Informatique", "Computer science", "الإعلام الآلي"],
  ["Islamique", "Islamic studies", "التربية الإسلامية"],
  ["Jeudi", "Thursday", "الخميس"],
  ["Jour", "Day", "اليوم"],
  ["Lundi", "Monday", "الإثنين"],
  ["Mardi", "Tuesday", "الثلاثاء"],
  ["Mercredi", "Wednesday", "الأربعاء"],
  ["Physique", "Physics", "الفيزياء"],
  ["Sciences (SVT)", "Life sciences", "علوم الطبيعة والحياة"],
  ["Sport", "Sports", "الرياضة"],
  ["1AS - Lycée", "1AS - High School", "1AS - ثانوي"],
  ["3AS - Bac", "3AS - Baccalaureate", "3AS - بكالوريا"],
  ["Amphi A", "Lecture Hall A", "المدرج A"],
  ["Classe / Niveau", "Class / level", "القسم / المستوى"],
  ["Dimanche 08:00 - 10:00", "Sunday 8:00 AM – 10:00 AM", "الأحد 08:00 - 10:00"],
  ["Espace dédié aux enseignants pour consigner les programmes pédagogiques et l'emploi du temps.", "A dedicated space for teachers to manage lesson plans and schedules.", "فضاء خاص بالأساتذة لتسجيل البرامج التعليمية والجداول الزمنية."],
  ["Jour & Horaire", "Day & time", "اليوم والوقت"],
  ["Lundi 10:00 - 12:00", "Monday 10:00 AM – 12:00 PM", "الإثنين 10:00 - 12:00"],
  ["Mon Planning d'Enseignement", "My teaching schedule", "جدول تدريسي"],
  ["Room Professeur : Programme & Suivi", "Teacher room: programs & tracking", "فضاء الأستاذ: البرامج والمتابعة"],
  ["Salle", "Room", "القاعة"],
  ["Salle 04", "Room 04", "القاعة 04"],
  ["+ Ajouter une Story", "+ Add a story", "+ أضف قصة"],
  ["Aucune bio pour le moment...", "No bio yet...", "لا توجد نبذة بعد..."],
  ["Mes Stories Enregistrées", "My saved stories", "قصصي المحفوظة"],
  ["Nom", "Name", "الاسم"],
  ["⚙️ Paramètres", "⚙️ Settings", "⚙️ الإعدادات"],
  ["Dashboard Administratif", "Admin dashboard", "لوحة الإدارة"],
  ["Avatar", "Avatar", "الصورة الرمزية"],
  ["Cycle", "Level", "المستوى"],
  ["Filtrer par Cycle :", "Filter by level:", "تصفية حسب المستوى:"],
  ["Liste des Utilisateurs Inscrits (Double Clic sur une ligne pour éditer ou envoyer un tableau)", "Registered users (double-click a row to edit or send a schedule)", "المستخدمون المسجلون (انقر مرتين على صف للتعديل أو إرسال جدول)"],
  ["Nom Complet", "Full name", "الاسم الكامل"],
  ["PANEL DE SÉCURITÉ & PILOTAGE", "SECURITY & CONTROL PANEL", "لوحة الأمن والتحكم"],
  ["Rôle", "Role", "الدور"],
  ["Rôle :", "Role:", "الدور:"],
  ["Statut", "Status", "الحالة"],
  ["Tous les niveaux", "All levels", "جميع المستويات"],
  ["Tous les rôles", "All roles", "جميع الأدوار"],
  ["Étudiants", "Students", "التلاميذ"],
  ["📢 Diffusion Ciblée", "📢 Targeted announcements", "📢 إعلانات موجهة"],
  ["🔑 Gérer & Générer les Codes", "🔑 Manage & generate codes", "🔑 إدارة وإنشاء الرموز"],
  ["Français", "French", "الفرنسية"],
  ["العربية", "Arabic", "العربية"],
  ["English", "English", "الإنجليزية"],
  ["Page de Connexion", "Sign-in page", "صفحة تسجيل الدخول"],
  ["Compte créé. Connectez-vous avec votre email et votre mot de passe.", "Account created. Sign in with your email and password.", "تم إنشاء الحساب. سجّل الدخول ببريدك الإلكتروني وكلمة المرور."],
  ["Email ou mot de passe incorrect.", "Incorrect email or password.", "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  ["Impossible de créer le compte.", "Could not create the account.", "تعذر إنشاء الحساب."],
  ["Could not start app installation:", "Could not start app installation:", "تعذر بدء تثبيت التطبيق:"],
  ["Accueil", "Home", "الرئيسية"],
  ["Admin Dashboard", "Admin dashboard", "لوحة الإدارة"],
  ["Apprendre · Grandir · Réussir", "Learn · Grow · Succeed", "تعلّم · انمُ · انجح"],
  ["Contact", "Contact", "اتصل بنا"],
  ["Contact & Map", "Contact & Map", "الاتصال والخريطة"],
  ["Contact Rapide", "Quick contact", "اتصال سريع"],
  ["Créer un compte", "Create an account", "إنشاء حساب"],
  [", le cycle primaire est conçu comme un environnement bienveillant et stimulant où chaque enfant développe sa curiosité naturelle.", ", the primary cycle is designed as a caring, stimulating environment where every child can develop their natural curiosity.", "، صُممت المرحلة الابتدائية لتكون بيئة محفزة وملائمة يطور فيها كل طفل فضوله الطبيعي."],
  ["Emploi du temps de la classe", "Class timetable", "جدول الحصص"],
  ["Engagements K.SELMA", "K.SELMA commitments", "التزامات K.SELMA"],
  ["Enseignants", "Teachers", "الأساتذة"],
  ["Espace Numérique", "Digital space", "الفضاء الرقمي"],
  ["Homework", "Homework", "الواجبات"],
  ["Information Officielle", "Official information", "معلومات رسمية"],
  ["K.SELMA | Établissement Privé d'Excellence", "K.SELMA | Private School of Excellence", "K.SELMA | مدرسة خاصة للتميّز"],
  ["K.SELMA Logo", "K.SELMA logo", "شعار K.SELMA"],
  ["Logo K.SELMA", "K.SELMA logo", "شعار K.SELMA"],
  ["Navigation", "Navigation", "التنقل"],
  ["Niveaux & Programmes", "Levels & Programs", "الأطوار والبرامج"],
  ["Primaire · CEM · Lycée", "Primary · Middle School · High School", "ابتدائي · متوسط · ثانوي"],
  ["5AP · Fin de cycle", "5AP · End of cycle", "5AP · نهاية الطور"],
  ["Sciences", "Science", "العلوم"],
  ["© 2026 Établissement Privé K.SELMA. Tous droits réservés.", "© 2026 K.SELMA Private School. All rights reserved.", "© 2026 مدرسة K.SELMA الخاصة. جميع الحقوق محفوظة."],
  ["À Propos", "About", "من نحن"],
  ["ÉTABLISSEMENT PRIVÉ", "PRIVATE SCHOOL", "مدرسة خاصة"],
  ["Établissement Privé d'Excellence.", "Private School of Excellence.", "مدرسة خاصة للتميّز."]
];

const siteLanguageTranslations = { en: new Map(), ar: new Map() };
for (const [source, english, arabic] of siteLanguageRows) {
  siteLanguageTranslations.en.set(source, english);
  siteLanguageTranslations.ar.set(source, arabic);
}

const siteOriginalText = new WeakMap();
const siteOriginalAttributes = new WeakMap();
let activeSiteLanguage = "fr";

function translateSiteText(node) {
  if (node.parentElement?.closest("script,style,code,pre,[contenteditable=true],#siteLanguageCurrent")) return;
  const original = siteOriginalText.get(node) ?? node.nodeValue;
  if (!siteOriginalText.has(node)) siteOriginalText.set(node, original);
  const trimmed = original.trim();
  if (!trimmed) return;
  const translation = siteLanguageTranslations[activeSiteLanguage]?.get(trimmed) || trimmed;
  const value = original.replace(trimmed, translation);
  if (node.nodeValue !== value) node.nodeValue = value;
}

function translateSiteAttributes(element) {
  let originals = siteOriginalAttributes.get(element);
  if (!originals) {
    originals = {};
    siteOriginalAttributes.set(element, originals);
  }
  for (const name of ["alt", "placeholder", "title", "aria-label"]) {
    if (!element.hasAttribute(name)) continue;
    if (!(name in originals)) originals[name] = element.getAttribute(name);
    const translation = siteLanguageTranslations[activeSiteLanguage]?.get(originals[name]) || originals[name];
    if (element.getAttribute(name) !== translation) element.setAttribute(name, translation);
  }
}

function translateSiteTree(root) {
  const ownerDocument = root.nodeType === Node.DOCUMENT_NODE ? root : root.ownerDocument;
  if (!ownerDocument) return;
  const walker = ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let textNode;
  while ((textNode = walker.nextNode())) translateSiteText(textNode);
  const elements = [];
  if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
  if (root.querySelectorAll) elements.push(...root.querySelectorAll("*"));
  elements.forEach(translateSiteAttributes);
}

function setSiteLanguage(language, syncParent = true) {
  if (!["fr", "ar", "en"].includes(language)) return;
  activeSiteLanguage = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  document.getElementById("siteLanguageCurrent").textContent = language.toUpperCase();
  document.querySelectorAll("#siteLanguageMenu [data-language]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  });
  translateSiteTree(document.documentElement);
  try {
    localStorage.setItem("kselma-language", language);
  } catch (error) {
    console.error("Could not save site language preference:", error);
  }
  if (syncParent && window.parent !== window) {
    try {
      if (typeof window.parent.setLanguage === "function") window.parent.setLanguage(language);
    } catch (error) {
      console.error("Could not sync language with the app:", error);
    }
  }
  closeSiteLanguageMenu();
}

function toggleSiteLanguageMenu() {
  const menu = document.getElementById("siteLanguageMenu");
  const toggle = document.getElementById("siteLanguageToggle");
  menu.hidden = !menu.hidden;
  toggle.setAttribute("aria-expanded", String(!menu.hidden));
}

function closeSiteLanguageMenu() {
  const menu = document.getElementById("siteLanguageMenu");
  const toggle = document.getElementById("siteLanguageToggle");
  if (!menu || !toggle) return;
  menu.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", (event) => {
  if (!event.target.closest(".site-language")) closeSiteLanguageMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeSiteLanguageMenu();
});

const siteLanguageObserver = new MutationObserver((records) => {
  for (const record of records) {
    if (record.type === "characterData") translateSiteText(record.target);
    else record.addedNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) translateSiteText(node);
      else if (node.nodeType === Node.ELEMENT_NODE) translateSiteTree(node);
    });
  }
});
siteLanguageObserver.observe(document.documentElement, { childList: true, subtree: true, characterData: true });

let initialSiteLanguage = "fr";
try {
  const savedLanguage = localStorage.getItem("kselma-language");
  if (["fr", "ar", "en"].includes(savedLanguage)) initialSiteLanguage = savedLanguage;
} catch (error) {
  console.error("Could not read site language preference:", error);
}
setSiteLanguage(initialSiteLanguage, false);
