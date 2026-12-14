const supportedLanguages = ["en", "fr", "ar"];
function readPreference(key, allowedValues, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return allowedValues.includes(saved) ? saved : fallback;
  } catch (error) {
    console.error(`Could not read ${key} preference:`, error);
    return fallback;
  }
}
const state = {
  user: null, room: "home", schoolTab: "calendar",
  language: readPreference("kselma-language", supportedLanguages, "en"),
  theme: readPreference("kselma-theme", ["light", "dark"], "light"),
  profileId: null, activeConversation: null, selectedAdmin: null, draftProgram: null, programSender: "admin",
  messageAttachment: null, poll: null, presenceTimer: null, workTimer: null, openComments: new Set()
};
let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
});
window.addEventListener("appinstalled", () => { deferredInstallPrompt = null; });
window.installKselmaApp = async function () {
  if (!deferredInstallPrompt) return false;
  const prompt = deferredInstallPrompt;
  deferredInstallPrompt = null;
  await prompt.prompt();
  const result = await prompt.userChoice;
  return result.outcome === "accepted";
};
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char]));
const translations = {
  fr: {
    "YOUR SCHOOL COMMUNITY":"VOTRE COMMUNAUTÉ SCOLAIRE","WELCOME BACK":"BON RETOUR","School life,":"La vie scolaire,","closer together.":"plus proches.","Sign in to your portal":"Connectez-vous à votre espace","Pick up right where your classes and community are.":"Retrouvez vos cours et votre communauté.","Username":"Nom d’utilisateur","Password":"Mot de passe","Enter your username":"Saisissez votre nom d’utilisateur","Enter your password":"Saisissez votre mot de passe","Sign in":"Se connecter","A thoughtful digital campus, built for K.SELMA Private School.":"Un campus numérique pensé pour l’école privée K.SELMA.",
    "Home":"Accueil","Create post":"Créer une publication","Notifications":"Notifications","Explore":"Découvrir","My program":"Mon programme","Files":"Fichiers","Teacher library":"Bibliothèque enseignant","Messages":"Messages","Work":"Espace admin","Settings":"Paramètres","Profile":"Profil","School tools":"Outils scolaires",
    "Group management":"Gestion des groupes",
    "Your story":"Votre story","Add a story":"Ajouter une story","View your story":"Voir votre story","Add another story":"Ajouter une autre story","Share a story":"Partager une story","Add a photo or short video":"Ajouter une photo ou une courte vidéo","Caption":"Légende","Add a little note…":"Ajouter une note…","Share story":"Partager la story","Stories are visible to your school level and expire after 24 hours.":"Les stories sont visibles par votre niveau scolaire et expirent après 24 heures.","Your story is live for 24 hours.":"Votre story est publiée pour 24 heures.",
    "Find your people":"Rencontrez votre communauté","Discover classmates and connect within your school community.":"Découvrez vos camarades et échangez avec votre communauté scolaire.","Search names or usernames…":"Rechercher un nom ou un identifiant…","No accounts found":"Aucun compte trouvé","Try another name or username.":"Essayez un autre nom ou identifiant.","Profile":"Profil","Message":"Message",
    "PROGRAM ROOM":"ESPACE PROGRAMME","Your personal timetables and school documents, all in one place.":"Vos emplois du temps et documents scolaires réunis au même endroit.","Documents assigned to your account.":"Documents attribués à votre compte.","No programs sent yet":"Aucun programme envoyé","Your program room is ready":"Votre espace programme est prêt","When your school shares a timetable with you, it will appear here.":"Les emplois du temps partagés par l’école apparaîtront ici.","Open ↗":"Ouvrir ↗","Download":"Télécharger",
    "School tools":"Outils scolaires","K.SELMA ACADEMICS":"ESPACE SCOLAIRE","Keep school dates, assignments, grades, and attendance in one place.":"Retrouvez les dates, devoirs, notes et présences au même endroit.","Calendar":"Calendrier","Assignments":"Devoirs","Grades":"Notes","Attendance":"Présences","No upcoming events":"Aucun événement à venir","School events and important dates will appear here.":"Les événements et dates importantes apparaîtront ici.","Add a calendar event":"Ajouter un événement","Event title":"Titre de l’événement","Details":"Détails","Date":"Date","School level":"Niveau scolaire","Start time":"Heure de début","End time":"Heure de fin","Add event":"Ajouter l’événement","All day":"Toute la journée","All school levels":"Tous les niveaux","No assignments yet":"Aucun devoir pour le moment","New assignments and due dates will show up here.":"Les nouveaux devoirs et leurs échéances apparaîtront ici.","Add an assignment":"Ajouter un devoir","Title":"Titre","Instructions":"Consignes","Due date":"Date limite","Add assignment":"Ajouter le devoir","No grades recorded":"Aucune note enregistrée","Your assessment results will appear here.":"Vos résultats apparaîtront ici.","Record a grade":"Enregistrer une note","Student":"Élève","Select a student":"Choisir un élève","Subject":"Matière","Assessment":"Évaluation","Score":"Note","Maximum score":"Note maximale","Assessment date":"Date de l’évaluation","Save grade":"Enregistrer la note","No active student accounts are available in your school scope.":"Aucun compte élève actif n’est disponible pour votre niveau.","No attendance records":"Aucun relevé de présence","Attendance updates will appear here.":"Les relevés de présence apparaîtront ici.","Record attendance":"Enregistrer une présence","Status":"Statut","Present":"Présent","Absent":"Absent","Late":"En retard","Excused":"Excusé","Note":"Remarque","Optional":"Facultatif","Save attendance":"Enregistrer la présence","Delete":"Supprimer","Delete this record?":"Supprimer cet élément ?","This will permanently remove this event.":"Cet événement sera supprimé définitivement.","This will permanently remove this assignment.":"Ce devoir sera supprimé définitivement.","This will permanently remove this grade.":"Cette note sera supprimée définitivement.","This will permanently remove this attendance record.":"Ce relevé de présence sera supprimé définitivement.","Cancel":"Annuler","Add a story":"Ajouter une story",
    "ACCOUNT":"COMPTE","Manage your profile, sign-in details, and session.":"Gérez votre profil, vos identifiants et votre session.","App preferences":"Préférences de l’application","Language":"Langue","English":"Anglais","French":"Français","Arabic":"Arabe","Dark appearance":"Mode sombre","Use dark colors across the app.":"Utiliser le thème sombre dans l’application.","Groups":"Groupes","View and manage your groups, or invite people to a new one.":"Consultez et gérez vos groupes, ou invitez des personnes.","My groups":"Mes groupes","New group":"Nouveau groupe","Profile information":"Informations du profil","Display name":"Nom affiché","Biography":"Biographie","Class or school year":"Classe ou année scolaire","Profile picture":"Photo de profil","Cover image":"Image de couverture","Keep my profile private":"Garder mon profil privé","Save profile":"Enregistrer le profil","Change email":"Modifier l’adresse e-mail","Current email":"Adresse e-mail actuelle","New email":"Nouvelle adresse e-mail","Confirm with current password":"Confirmer avec le mot de passe actuel","Update email":"Mettre à jour l’adresse e-mail","Change password":"Modifier le mot de passe","Current password":"Mot de passe actuel","New password":"Nouveau mot de passe","Confirm new password":"Confirmer le nouveau mot de passe","Update password":"Mettre à jour le mot de passe","Sign out":"Déconnexion","End your K.SELMA session on this device.":"Terminer votre session K.SELMA sur cet appareil.","Log out":"Se déconnecter",
    "Create something":"Créer","Share a moment with your school community.":"Partagez un moment avec votre communauté scolaire.","Create post":"Créer une publication","Add story":"Ajouter une story","Like":"J’aime","Comment":"Commenter","Repost":"Republier","Share":"Partager","Write a kind comment…":"Écrivez un commentaire bienveillant…","Send":"Envoyer","Your feed is ready":"Votre fil est prêt","Be the first to share something with your community.":"Soyez le premier à partager quelque chose avec votre communauté.","Your post is live.":"Votre publication est en ligne.","Reposted to your feed.":"Publication republiée dans votre fil.","Post link copied.":"Lien de la publication copié.","All caught up":"Vous êtes à jour","New school updates will show up here.":"Les nouvelles de l’école apparaîtront ici.","Posts & reposts":"Publications et republications","About":"À propos","Nothing posted yet":"Aucune publication pour le moment","When they share with the community, it will appear here.":"Les publications partagées apparaîtront ici.","Close":"Fermer","Save new password":"Enregistrer le nouveau mot de passe",
    "Welcome, administrator":"Bienvenue, administrateur","School at a glance":"L’école en bref","Your school space":"Votre espace scolaire","Account":"Compte","Administrator":"Administrateur","Quick tip":"Astuce","A gentle reminder":"Petit rappel","Private & caring":"Privé et bienveillant","Online now":"En ligne","Total accounts":"Nombre de comptes","Updated live":"Mis à jour en direct","Registered users":"Utilisateurs inscrits","All school levels":"Tous les niveaux scolaires","No level":"Aucun niveau","Accounts":"Comptes","Group management":"Gestion des groupes","Browse every group and open its conversation.":"Parcourez tous les groupes et ouvrez leurs conversations.","Open group":"Ouvrir le groupe","No groups yet":"Aucun groupe pour le moment","Groups created by your school community will appear here.":"Les groupes créés par la communauté scolaire apparaîtront ici.","Invitation codes":"Codes d’invitation","Generate codes":"Générer des codes","Recent codes":"Codes récents","PROGRAM DISTRIBUTION":"DISTRIBUTION DES PROGRAMMES","Settings":"Paramètres","Notifications":"Notifications","Messages":"Messages","Explore":"Découvrir","Profile":"Profil","Work":"Espace admin","Mark all read":"Tout marquer comme lu",
    "From":"De","You":"Vous","Sent":"Envoyé","Member":"Membre","just now":"à l’instant","Choose a valid school level.":"Choisissez un niveau scolaire valide.","Event added.":"Événement ajouté.","Assignment added.":"Devoir ajouté.","Grade saved.":"Note enregistrée.","Attendance saved.":"Présence enregistrée.","School record deleted.":"Élément scolaire supprimé."
  },
  ar: {
    "YOUR SCHOOL COMMUNITY":"مجتمعكم المدرسي","WELCOME BACK":"مرحبًا بعودتك","School life,":"الحياة المدرسية،","closer together.":"أقرب معًا.","Sign in to your portal":"سجّل الدخول إلى حسابك","Pick up right where your classes and community are.":"تابع دروسك وتواصل مع مجتمعك المدرسي.","Username":"اسم المستخدم","Password":"كلمة المرور","Enter your username":"أدخل اسم المستخدم","Enter your password":"أدخل كلمة المرور","Sign in":"تسجيل الدخول","A thoughtful digital campus, built for K.SELMA Private School.":"فضاء رقمي متكامل لمدرسة K.SELMA الخاصة.",
    "Home":"الرئيسية","Create post":"إنشاء منشور","Notifications":"الإشعارات","Explore":"استكشف","My program":"برنامجي","Files":"الملفات","Teacher library":"مكتبة الأستاذ","Messages":"الرسائل","Work":"الإدارة","Settings":"الإعدادات","Profile":"الملف الشخصي","School tools":"الأدوات المدرسية",
    "Group management":"إدارة المجموعات",
    "Your story":"قصتك","Add a story":"أضف قصة","View your story":"شاهد قصتك","Add another story":"أضف قصة أخرى","Share a story":"شارك قصة","Add a photo or short video":"أضف صورة أو مقطع فيديو قصير","Caption":"وصف","Add a little note…":"أضف ملاحظة…","Share story":"نشر القصة","Stories are visible to your school level and expire after 24 hours.":"تظهر القصص لمستواك الدراسي وتنتهي بعد 24 ساعة.","Your story is live for 24 hours.":"قصتك منشورة لمدة 24 ساعة.",
    "Find your people":"تعرّف على زملائك","Discover classmates and connect within your school community.":"اكتشف زملاءك وتواصل مع مجتمع المدرسة.","Search names or usernames…":"ابحث بالاسم أو اسم المستخدم…","No accounts found":"لم يتم العثور على حسابات","Try another name or username.":"جرّب اسمًا أو اسم مستخدم آخر.","Message":"رسالة",
    "PROGRAM ROOM":"فضاء البرنامج","Your personal timetables and school documents, all in one place.":"جداولك ووثائقك المدرسية في مكان واحد.","Documents assigned to your account.":"الوثائق المخصصة لحسابك.","No programs sent yet":"لم يتم إرسال برامج بعد","Your program room is ready":"فضاء برنامجك جاهز","When your school shares a timetable with you, it will appear here.":"ستظهر هنا الجداول التي تشاركها المدرسة معك.","Open ↗":"فتح ↗","Download":"تنزيل",
    "K.SELMA ACADEMICS":"الدراسة في K.SELMA","Keep school dates, assignments, grades, and attendance in one place.":"تابع مواعيد المدرسة والواجبات والنتائج والحضور في مكان واحد.","Calendar":"التقويم","Assignments":"الواجبات","Grades":"النتائج","Attendance":"الحضور","No upcoming events":"لا توجد فعاليات قادمة","School events and important dates will appear here.":"ستظهر هنا فعاليات المدرسة والمواعيد المهمة.","Add a calendar event":"إضافة فعالية إلى التقويم","Event title":"عنوان الفعالية","Details":"التفاصيل","Date":"التاريخ","School level":"المستوى الدراسي","Start time":"وقت البدء","End time":"وقت الانتهاء","Add event":"إضافة فعالية","All day":"طوال اليوم","All school levels":"جميع المستويات","No assignments yet":"لا توجد واجبات بعد","New assignments and due dates will show up here.":"ستظهر هنا الواجبات ومواعيد تسليمها.","Add an assignment":"إضافة واجب","Title":"العنوان","Instructions":"التعليمات","Due date":"موعد التسليم","Add assignment":"إضافة الواجب","No grades recorded":"لا توجد نتائج مسجلة","Your assessment results will appear here.":"ستظهر هنا نتائج تقييماتك.","Record a grade":"تسجيل نتيجة","Student":"التلميذ","Select a student":"اختر تلميذًا","Subject":"المادة","Assessment":"التقييم","Score":"النتيجة","Maximum score":"العلامة القصوى","Assessment date":"تاريخ التقييم","Save grade":"حفظ النتيجة","No active student accounts are available in your school scope.":"لا توجد حسابات تلاميذ نشطة في مستواك الدراسي.","No attendance records":"لا توجد سجلات حضور","Attendance updates will appear here.":"ستظهر هنا تحديثات الحضور.","Record attendance":"تسجيل الحضور","Status":"الحالة","Present":"حاضر","Absent":"غائب","Late":"متأخر","Excused":"بعذر","Note":"ملاحظة","Optional":"اختياري","Save attendance":"حفظ الحضور","Delete":"حذف","Delete this record?":"حذف هذا السجل؟","This will permanently remove this event.":"سيتم حذف هذه الفعالية نهائيًا.","This will permanently remove this assignment.":"سيتم حذف هذا الواجب نهائيًا.","This will permanently remove this grade.":"سيتم حذف هذه النتيجة نهائيًا.","This will permanently remove this attendance record.":"سيتم حذف سجل الحضور نهائيًا.","Cancel":"إلغاء","Add story":"أضف قصة",
    "ACCOUNT":"الحساب","Manage your profile, sign-in details, and session.":"أدر ملفك الشخصي وبيانات الدخول والجلسة.","App preferences":"تفضيلات التطبيق","Language":"اللغة","English":"الإنجليزية","French":"الفرنسية","Arabic":"العربية","Dark appearance":"المظهر الداكن","Use dark colors across the app.":"استخدم الألوان الداكنة في التطبيق.","Groups":"المجموعات","View and manage your groups, or invite people to a new one.":"اعرض مجموعاتك أو أدرها أو ادعُ أشخاصًا إلى مجموعة جديدة.","My groups":"مجموعاتي","New group":"مجموعة جديدة","Profile information":"معلومات الملف الشخصي","Display name":"الاسم الظاهر","Biography":"نبذة شخصية","Class or school year":"القسم أو السنة الدراسية","Profile picture":"الصورة الشخصية","Cover image":"صورة الغلاف","Keep my profile private":"اجعل ملفي الشخصي خاصًا","Save profile":"حفظ الملف الشخصي","Change email":"تغيير البريد الإلكتروني","Current email":"البريد الإلكتروني الحالي","New email":"البريد الإلكتروني الجديد","Confirm with current password":"التأكيد بكلمة المرور الحالية","Update email":"تحديث البريد الإلكتروني","Change password":"تغيير كلمة المرور","Current password":"كلمة المرور الحالية","New password":"كلمة المرور الجديدة","Confirm new password":"تأكيد كلمة المرور الجديدة","Update password":"تحديث كلمة المرور","Sign out":"تسجيل الخروج","End your K.SELMA session on this device.":"إنهاء جلسة K.SELMA على هذا الجهاز.","Log out":"تسجيل الخروج",
    "Create something":"إنشاء","Share a moment with your school community.":"شارك لحظة مع مجتمع مدرستك.","Add story":"إضافة قصة","Like":"إعجاب","Comment":"تعليق","Repost":"إعادة النشر","Share":"مشاركة","Write a kind comment…":"اكتب تعليقًا لطيفًا…","Send":"إرسال","Your feed is ready":"خلاصتك جاهزة","Be the first to share something with your community.":"كن أول من يشارك شيئًا مع مجتمعك.","Your post is live.":"تم نشر منشورك.","Reposted to your feed.":"تمت إعادة نشر المنشور في خلاصتك.","Post link copied.":"تم نسخ رابط المنشور.","All caught up":"لا توجد تحديثات جديدة","New school updates will show up here.":"ستظهر هنا أخبار المدرسة الجديدة.","Posts & reposts":"المنشورات وإعادات النشر","About":"حول","Nothing posted yet":"لا توجد منشورات بعد","When they share with the community, it will appear here.":"ستظهر هنا المنشورات التي تتم مشاركتها.","Close":"إغلاق","Save new password":"حفظ كلمة المرور الجديدة",
    "Welcome, administrator":"مرحبًا أيها المدير","School at a glance":"نظرة عامة على المدرسة","Your school space":"مساحتك المدرسية","Account":"الحساب","Administrator":"مدير","Quick tip":"نصيحة","A gentle reminder":"تذكير","Private & caring":"خصوصية واهتمام","Online now":"متصل الآن","Total accounts":"إجمالي الحسابات","Updated live":"تحديث مباشر","Registered users":"المستخدمون المسجلون","All school levels":"جميع المستويات الدراسية","No level":"لا يوجد مستوى","Accounts":"الحسابات","Group management":"إدارة المجموعات","Browse every group and open its conversation.":"تصفّح جميع المجموعات وافتح محادثاتها.","Open group":"افتح المجموعة","No groups yet":"لا توجد مجموعات بعد","Groups created by your school community will appear here.":"ستظهر هنا المجموعات التي أنشأها مجتمع المدرسة.","Invitation codes":"رموز الدعوة","Generate codes":"إنشاء الرموز","Recent codes":"الرموز الأخيرة","PROGRAM DISTRIBUTION":"توزيع البرامج","Mark all read":"تحديد الكل كمقروء",
    "From":"من","You":"أنت","Sent":"تم الإرسال","Member":"عضو","just now":"الآن","Choose a valid school level.":"اختر مستوى دراسيًا صالحًا.","Event added.":"تمت إضافة الفعالية.","Assignment added.":"تمت إضافة الواجب.","Grade saved.":"تم حفظ النتيجة.","Attendance saved.":"تم حفظ الحضور.","School record deleted.":"تم حذف السجل المدرسي."
  }
};
Object.assign(translations.fr, {
  "Homework":"Devoirs","Send homework":"Envoyer le devoir","Homework sent.":"Devoir envoyé.","No homework yet":"Aucun devoir pour le moment","New homework images and due dates will show up here.":"Les nouvelles images de devoirs et leurs échéances apparaîtront ici.","Keep school dates, homework, grades, and attendance in one place.":"Retrouvez les dates, devoirs, notes et présences au même endroit.","Choose an image before sending the homework.":"Choisissez une image avant d’envoyer le devoir.","This will permanently remove this homework.":"Ce devoir sera supprimé définitivement.",
  "Account management":"Gestion des comptes","Send a timetable to a school year":"Envoyer un emploi du temps à une année scolaire","Send one image to every active student in the selected year. It will appear in their Program Room.":"Envoyez une image à tous les élèves actifs de l’année sélectionnée. Elle apparaîtra dans leur espace programme.","School year":"Année scolaire","Choose a school year":"Choisir une année scolaire","No student years found":"Aucune année scolaire trouvée","Could not load school years":"Impossible de charger les années scolaires","Send to this school year":"Envoyer à cette année scolaire","No active students were found in this school year.":"Aucun élève actif trouvé dans cette année scolaire.",
  "TEACHER FILE LIBRARY":"BIBLIOTHÈQUE DE L’ENSEIGNANT","Save your teaching files privately, organized by subject.":"Enregistrez vos fichiers pédagogiques en privé, classés par matière.","File title":"Titre du fichier","Subject":"Matière","Choose PDF, TXT, CSV, or MP4":"Choisir PDF, TXT, CSV ou MP4","Save file":"Enregistrer le fichier","My teaching files":"Mes fichiers pédagogiques","Saved files stay private to your teacher account.":"Vos fichiers enregistrés restent privés à votre compte enseignant.","No teaching files yet":"Aucun fichier pédagogique","Upload a file to start organizing your teaching materials.":"Ajoutez un fichier pour commencer à organiser vos documents pédagogiques.","Choose a valid PDF, TXT, CSV, or MP4 file smaller than 12 MB.":"Choisissez un fichier PDF, TXT, CSV ou MP4 valide de moins de 12 Mo.","File saved to your library.":"Fichier enregistré dans votre bibliothèque.","Delete teaching file?":"Supprimer ce fichier pédagogique ?","This file will be permanently deleted from your library.":"Ce fichier sera définitivement supprimé de votre bibliothèque.","Choose a file":"Choisir un fichier","Attach a file":"Joindre un fichier","Attach an image":"Joindre un fichier","Write a message or attach a file first.":"Écrivez un message ou joignez un fichier d’abord.","Choose an image, PDF, TXT, CSV, or MP4 file smaller than 12 MB.":"Choisissez une image, un PDF, un fichier TXT, CSV ou MP4 de moins de 12 Mo.",
  "TEACHER FILES":"FICHIERS ENSEIGNANTS","Add file":"Ajouter un fichier","Images, PDF, MP4, TXT, CSV, DOC/DOCX, JS, HTML, CSS, JSON · max 12 MB":"Images, PDF, MP4, TXT, CSV, DOC/DOCX, JS, HTML, CSS, JSON · max 12 Mo","Choose a supported file smaller than 12 MB.":"Choisissez un fichier pris en charge de moins de 12 Mo.",
  "FILE MANAGEMENT":"GESTION DES FICHIERS","Manage shared school files and upload a document for an account.":"Gérez les fichiers scolaires partagés et envoyez un document à un compte.","Browse and download documents shared with your account.":"Consultez et téléchargez les documents partagés avec votre compte.","Upload a file":"Envoyer un fichier","Recipient account":"Compte destinataire","Choose an account":"Choisir un compte","Upload file":"Envoyer le fichier","Choose PDF or image":"Choisir un PDF ou une image","Shared files":"Fichiers partagés","Your files":"Vos fichiers","To":"À","No files shared yet":"Aucun fichier partagé","No files yet":"Aucun fichier","Uploaded documents will appear here.":"Les documents envoyés apparaîtront ici.","Documents shared with you will appear here.":"Les documents partagés avec vous apparaîtront ici.","Choose a PDF, JPEG, PNG, or WebP file smaller than 8 MB.":"Choisissez un PDF, JPEG, PNG ou WebP de moins de 8 Mo.","Choose a PDF or image to upload.":"Choisissez un PDF ou une image à envoyer.","File uploaded.":"Fichier envoyé.","File deleted.":"Fichier supprimé.","Delete this file?":"Supprimer ce fichier ?","This will permanently remove this document.":"Ce document sera supprimé définitivement.",
  "ADMIN WORKSPACE":"ESPACE ADMINISTRATEUR","Manage accounts, send programs, and create registration codes.":"Gérez les comptes, envoyez les programmes et créez des codes d’inscription.","ACCOUNT MANAGEMENT":"GESTION DES COMPTES","Search a registered account to send a program or reset access.":"Recherchez un compte pour envoyer un programme ou réinitialiser son accès.","Search name, username, email, or ID…":"Rechercher un nom, identifiant, e-mail ou ID…","Filter by school level":"Filtrer par niveau scolaire","All levels":"Tous les niveaux","Filter by account type":"Filtrer par type de compte","All account types":"Tous les types de compte","Students":"Élèves","Teachers":"Enseignants","Send an image to a school level":"Envoyer une image à un niveau scolaire","Send one image to every active account at the selected level. It will appear in each person’s Program Room.":"Envoyez une image à chaque compte actif du niveau choisi. Elle apparaîtra dans l’espace programme de chacun.","Document title":"Titre du document","Choose an image":"Choisir une image","Send to everyone at this level":"Envoyer à tout ce niveau","No invitation codes generated yet.":"Aucun code d’invitation généré.","Used":"Utilisé","Ready":"Disponible","No accounts match.":"Aucun compte correspondant.","Choose an account and preview a PDF or image first.":"Choisissez un compte et prévisualisez d’abord un PDF ou une image.","Image delivered to":"Image envoyée à","No conversations yet":"Aucune conversation","Start one from an account in Explore.":"Commencez une conversation depuis un compte dans Découvrir.","Group invitations":"Invitations de groupe","Invited by":"Invité par","Decline":"Refuser","Join":"Rejoindre","No groups yet":"Aucun groupe","Create a group to bring people together.":"Créez un groupe pour rassembler des personnes.","Create a group":"Créer un groupe","Group name":"Nom du groupe","Name your group":"Nommez votre groupe","Group photo":"Photo du groupe","Invite people":"Inviter des personnes","Create group and invite":"Créer le groupe et inviter","No other active accounts are available.":"Aucun autre compte actif disponible.","Choose at least one person to invite.":"Choisissez au moins une personne à inviter.","Group created and invitations sent.":"Groupe créé et invitations envoyées.","Manage":"Gérer","Pending invitations":"Invitations en attente","Invite more people":"Inviter d’autres personnes","No other accounts are available to invite.":"Aucun autre compte à inviter.","Save changes and invite selected":"Enregistrer et inviter la sélection","Group updated.":"Groupe mis à jour.","Group updated and invitations sent.":"Groupe mis à jour et invitations envoyées.","Delete group":"Supprimer le groupe","Delete this group?":"Supprimer ce groupe ?","Delete permanently":"Supprimer définitivement","This permanently deletes the group, its invitations, and all its messages for everyone.":"Le groupe, ses invitations et tous ses messages seront définitivement supprimés pour tous.","Conversation unavailable":"Conversation indisponible","Choose a conversation from your list.":"Choisissez une conversation dans votre liste.","Say hello 👋":"Dites bonjour 👋","Your conversation starts here.":"Votre conversation commence ici.","Write a message…":"Écrivez un message…","Attach an image":"Joindre une image","Write a message or attach a file first.":"Écrivez un message ou joignez d’abord un fichier.","The moments and messages you might have missed.":"Les actualités et messages que vous avez manqués.","A little snapshot of a K.SELMA community member.":"Un aperçu d’un membre de la communauté K.SELMA.","Choose a new password":"Choisissez un nouveau mot de passe","Your administrator gave you a one-time temporary password. Create a new password to continue.":"Votre administrateur vous a donné un mot de passe temporaire à usage unique. Créez-en un nouveau pour continuer.","The new passwords do not match.":"Les nouveaux mots de passe ne correspondent pas.","Your room could not be loaded.":"Impossible de charger votre espace.","We couldn’t load this right now":"Impossible de charger pour le moment","Try again":"Réessayer","Choose a file smaller than 8 MB.":"Choisissez un fichier de moins de 8 Mo.","Choose a story file smaller than 8 MB.":"Choisissez une story de moins de 8 Mo.","Remove this repost from your feed?":"Retirer cette republication de votre fil ?","Repost options":"Options de republication","Repost removed.":"Republication supprimée.","You joined the group.":"Vous avez rejoint le groupe.","Group invitation declined.":"Invitation de groupe refusée.","Invitation code copied.":"Code d’invitation copié.","Sign out?":"Se déconnecter ?","Stay here":"Rester ici","You’ll be signed out of this device. You can sign back in whenever you’re ready.":"Vous serez déconnecté de cet appareil. Vous pourrez vous reconnecter quand vous le souhaitez.","Delete permanently":"Supprimer définitivement","Attendance":"Présences"
});
Object.assign(translations.ar, {
  "Homework":"الواجبات","Send homework":"إرسال الواجب","Homework sent.":"تم إرسال الواجب.","No homework yet":"لا توجد واجبات بعد","New homework images and due dates will show up here.":"ستظهر صور الواجبات الجديدة ومواعيدها هنا.","Keep school dates, homework, grades, and attendance in one place.":"تابع مواعيد المدرسة والواجبات والنتائج والحضور في مكان واحد.","Choose an image before sending the homework.":"اختر صورة قبل إرسال الواجب.","This will permanently remove this homework.":"سيتم حذف هذا الواجب نهائيًا.",
  "Account management":"إدارة الحسابات","Send a timetable to a school year":"إرسال جدول إلى سنة دراسية","Send one image to every active student in the selected year. It will appear in their Program Room.":"أرسل صورة إلى جميع التلاميذ النشطين في السنة المحددة، وستظهر في فضاء البرنامج الخاص بهم.","School year":"السنة الدراسية","Choose a school year":"اختر سنة دراسية","No student years found":"لا توجد سنوات دراسية","Could not load school years":"تعذر تحميل السنوات الدراسية","Send to this school year":"إرسال إلى هذه السنة الدراسية","No active students were found in this school year.":"لم يتم العثور على تلاميذ نشطين في هذه السنة الدراسية.",
  "TEACHER FILE LIBRARY":"مكتبة الأستاذ","Save your teaching files privately, organized by subject.":"احفظ ملفاتك التعليمية بشكل خاص ورتبها حسب المادة.","File title":"عنوان الملف","Subject":"المادة","Choose PDF, TXT, CSV, or MP4":"اختر PDF أو TXT أو CSV أو MP4","Save file":"حفظ الملف","My teaching files":"ملفاتي التعليمية","Saved files stay private to your teacher account.":"تبقى ملفاتك المحفوظة خاصة بحسابك كأستاذ.","No teaching files yet":"لا توجد ملفات تعليمية بعد","Upload a file to start organizing your teaching materials.":"ارفع ملفًا لبدء تنظيم موادك التعليمية.","Choose a valid PDF, TXT, CSV, or MP4 file smaller than 12 MB.":"اختر ملف PDF أو TXT أو CSV أو MP4 صالحًا وأصغر من 12 ميغابايت.","File saved to your library.":"تم حفظ الملف في مكتبتك.","Delete teaching file?":"حذف هذا الملف التعليمي؟","This file will be permanently deleted from your library.":"سيتم حذف هذا الملف نهائيًا من مكتبتك.","Choose a file":"اختر ملفًا","Attach a file":"إرفاق ملف","Attach an image":"إرفاق ملف","Write a message or attach a file first.":"اكتب رسالة أو أرفق ملفًا أولًا.","Choose an image, PDF, TXT, CSV, or MP4 file smaller than 12 MB.":"اختر صورة أو ملف PDF أو TXT أو CSV أو MP4 أصغر من 12 ميغابايت.",
  "TEACHER FILES":"ملفات الأستاذ","Add file":"إضافة ملف","Images, PDF, MP4, TXT, CSV, DOC/DOCX, JS, HTML, CSS, JSON · max 12 MB":"صور، PDF، MP4، TXT، CSV، DOC/DOCX، JS، HTML، CSS، JSON · الحد الأقصى 12 ميغابايت","Choose a supported file smaller than 12 MB.":"اختر ملفًا مدعومًا أصغر من 12 ميغابايت.",
  "FILE MANAGEMENT":"إدارة الملفات","Manage shared school files and upload a document for an account.":"أدر الملفات المدرسية المشتركة وأرسل مستندًا إلى حساب.","Browse and download documents shared with your account.":"تصفح ونزّل المستندات التي تمت مشاركتها مع حسابك.","Upload a file":"إرسال ملف","Recipient account":"حساب المستلم","Choose an account":"اختر حسابًا","Upload file":"إرسال الملف","Choose PDF or image":"اختر PDF أو صورة","Shared files":"الملفات المشتركة","Your files":"ملفاتك","To":"إلى","No files shared yet":"لا توجد ملفات مشتركة","No files yet":"لا توجد ملفات","Uploaded documents will appear here.":"ستظهر المستندات المرسلة هنا.","Documents shared with you will appear here.":"ستظهر هنا المستندات التي تمت مشاركتها معك.","Choose a PDF, JPEG, PNG, or WebP file smaller than 8 MB.":"اختر ملف PDF أو JPEG أو PNG أو WebP أصغر من 8 ميغابايت.","Choose a PDF or image to upload.":"اختر ملف PDF أو صورة لإرسالها.","File uploaded.":"تم إرسال الملف.","File deleted.":"تم حذف الملف.","Delete this file?":"حذف هذا الملف؟","This will permanently remove this document.":"سيتم حذف هذا المستند نهائيًا.",
  "ADMIN WORKSPACE":"مساحة الإدارة","Manage accounts, send programs, and create registration codes.":"أدر الحسابات وأرسل البرامج وأنشئ رموز التسجيل.","ACCOUNT MANAGEMENT":"إدارة الحسابات","Search a registered account to send a program or reset access.":"ابحث عن حساب لإرسال برنامج أو إعادة ضبط الوصول.","Search name, username, email, or ID…":"ابحث بالاسم أو اسم المستخدم أو البريد أو المعرّف…","Filter by school level":"تصفية حسب المستوى الدراسي","All levels":"جميع المستويات","Filter by account type":"تصفية حسب نوع الحساب","All account types":"جميع أنواع الحسابات","Students":"التلاميذ","Teachers":"الأساتذة","Send an image to a school level":"إرسال صورة إلى مستوى دراسي","Send one image to every active account at the selected level. It will appear in each person’s Program Room.":"أرسل صورة إلى كل حساب نشط في المستوى المحدد، وستظهر في فضاء البرنامج لكل مستخدم.","Document title":"عنوان الوثيقة","Choose an image":"اختر صورة","Send to everyone at this level":"إرسال إلى الجميع في هذا المستوى","No invitation codes generated yet.":"لم يتم إنشاء رموز دعوة بعد.","Used":"مستخدم","Ready":"جاهز","No accounts match.":"لا توجد حسابات مطابقة.","Choose an account and preview a PDF or image first.":"اختر حسابًا واعرض معاينة لملف PDF أو صورة أولًا.","No conversations yet":"لا توجد محادثات بعد","Start one from an account in Explore.":"ابدأ محادثة من حساب في الاستكشاف.","Group invitations":"دعوات المجموعة","Invited by":"دعاك","Decline":"رفض","Join":"انضمام","No groups yet":"لا توجد مجموعات بعد","Create a group to bring people together.":"أنشئ مجموعة للتواصل مع الآخرين.","Create a group":"إنشاء مجموعة","Group name":"اسم المجموعة","Name your group":"سمّ مجموعتك","Group photo":"صورة المجموعة","Invite people":"دعوة أشخاص","Create group and invite":"إنشاء المجموعة وإرسال الدعوات","No other active accounts are available.":"لا توجد حسابات نشطة أخرى.","Choose at least one person to invite.":"اختر شخصًا واحدًا على الأقل لدعوته.","Group created and invitations sent.":"تم إنشاء المجموعة وإرسال الدعوات.","Manage":"إدارة","Pending invitations":"الدعوات المعلّقة","Invite more people":"دعوة المزيد","No other accounts are available to invite.":"لا توجد حسابات أخرى لدعوتها.","Save changes and invite selected":"حفظ التغييرات ودعوة المحددين","Group updated.":"تم تحديث المجموعة.","Group updated and invitations sent.":"تم تحديث المجموعة وإرسال الدعوات.","Delete group":"حذف المجموعة","Delete this group?":"حذف هذه المجموعة؟","Delete permanently":"حذف نهائي","This permanently deletes the group, its invitations, and all its messages for everyone.":"سيؤدي ذلك إلى حذف المجموعة ودعواتها وجميع رسائلها نهائيًا للجميع.","Conversation unavailable":"المحادثة غير متاحة","Choose a conversation from your list.":"اختر محادثة من قائمتك.","Say hello 👋":"ألقِ التحية 👋","Your conversation starts here.":"تبدأ محادثتك هنا.","Write a message…":"اكتب رسالة…","Attach an image":"إرفاق صورة","Write a message or attach a file first.":"اكتب رسالة أو أرفق ملفًا أولًا.","The moments and messages you might have missed.":"الأحداث والرسائل التي ربما فاتتك.","A little snapshot of a K.SELMA community member.":"نبذة عن أحد أعضاء مجتمع K.SELMA.","Choose a new password":"اختر كلمة مرور جديدة","Your administrator gave you a one-time temporary password. Create a new password to continue.":"منحك المدير كلمة مرور مؤقتة لمرة واحدة. أنشئ كلمة مرور جديدة للمتابعة.","The new passwords do not match.":"كلمتا المرور الجديدتان غير متطابقتين.","Your room could not be loaded.":"تعذر تحميل مساحتك.","We couldn’t load this right now":"تعذر التحميل الآن","Try again":"أعد المحاولة","Choose a file smaller than 8 MB.":"اختر ملفًا أصغر من 8 ميغابايت.","Choose a story file smaller than 8 MB.":"اختر ملف قصة أصغر من 8 ميغابايت.","Remove this repost from your feed?":"إزالة إعادة النشر من خلاصتك؟","Repost options":"خيارات إعادة النشر","Repost removed.":"تم حذف إعادة النشر.","You joined the group.":"انضممت إلى المجموعة.","Group invitation declined.":"تم رفض دعوة المجموعة.","Invitation code copied.":"تم نسخ رمز الدعوة.","Sign out?":"تسجيل الخروج؟","Stay here":"ابق هنا","You’ll be signed out of this device. You can sign back in whenever you’re ready.":"سيتم تسجيل خروجك من هذا الجهاز. يمكنك تسجيل الدخول مجددًا متى شئت.","Attendance":"الحضور"
});
Object.assign(translations.fr, {
  "Send to your students":"Envoyer à vos élèves","Only students in your school level and selected year can see it.":"Seuls les élèves de votre niveau et de l’année choisie peuvent le voir.",
  "Change student level":"Changer le niveau de l’élève","Choose a school level":"Choisir un niveau scolaire","Update level":"Mettre à jour le niveau","Student level updated.":"Niveau de l’élève mis à jour.",
  "School year":"Année scolaire","Title":"Titre","Message (optional)":"Message (facultatif)","Write instructions or a text message…":"Écrivez des consignes ou un message…",
  "Attach PDF or image (optional)":"Joindre un PDF ou une image (facultatif)","Choose a school year":"Choisir une année scolaire","No active student years found":"Aucune année scolaire active","Could not load school years":"Impossible de charger les années scolaires",
  "Send to this year":"Envoyer à cette année","Send to students":"Envoyer aux élèves","Write a message or attach a PDF or image.":"Écrivez un message ou joignez un PDF ou une image.",
  "All":"Tout","Admin":"Administration","Teacher":"Enseignant","TEXT MESSAGE":"MESSAGE TEXTE","Messages and documents shared with your school year.":"Messages et documents partagés avec votre année scolaire.",
  "Send to a school year":"Envoyer à une année scolaire","Send a text message, PDF, or image to every active student in the selected year.":"Envoyez un message texte, un PDF ou une image à tous les élèves actifs de l’année choisie."
});
Object.assign(translations.ar, {
  "Send to your students":"إرسال إلى تلاميذك","Only students in your school level and selected year can see it.":"سيشاهده فقط التلاميذ في مستواك والسنة التي تختارها.",
  "Change student level":"تغيير مستوى التلميذ","Choose a school level":"اختر المستوى الدراسي","Update level":"تحديث المستوى","Student level updated.":"تم تحديث مستوى التلميذ.",
  "School year":"السنة الدراسية","Title":"العنوان","Message (optional)":"الرسالة (اختياري)","Write instructions or a text message…":"اكتب التعليمات أو الرسالة النصية…",
  "Attach PDF or image (optional)":"إرفاق PDF أو صورة (اختياري)","Choose a school year":"اختر سنة دراسية","No active student years found":"لا توجد سنوات دراسية نشطة","Could not load school years":"تعذر تحميل السنوات الدراسية",
  "Send to this year":"إرسال إلى هذه السنة","Send to students":"إرسال إلى التلاميذ","Write a message or attach a PDF or image.":"اكتب رسالة أو أرفق PDF أو صورة.",
  "All":"الكل","Admin":"الإدارة","Teacher":"الأستاذ","TEXT MESSAGE":"رسالة نصية","Messages and documents shared with your school year.":"الرسائل والوثائق المرسلة إلى سنتك الدراسية.",
  "Send to a school year":"إرسال إلى سنة دراسية","Send a text message, PDF, or image to every active student in the selected year.":"أرسل رسالة نصية أو PDF أو صورة إلى جميع التلاميذ النشطين في السنة المختارة."
});
const originalTextNodes = new WeakMap();
const originalAttributes = new WeakMap();
function translatedValue(value) {
  return translations[state.language]?.[value] || value;
}
function translateTextNode(node) {
  if (node.parentElement?.closest("input,textarea,script,style,code,pre,[contenteditable=true],.post-text,.message-bubble,.comment-line,.profile-bio,.notification-copy")) return;
  const original = originalTextNodes.get(node) ?? node.nodeValue;
  if (!originalTextNodes.has(node)) originalTextNodes.set(node, original);
  const trimmed = original.trim();
  if (!trimmed) return;
  const replacement = translatedValue(trimmed);
  const translated = original.replace(trimmed, replacement);
  if (node.nodeValue !== translated) node.nodeValue = translated;
}
function translateElementAttributes(element) {
  const attrs = ["placeholder", "title", "aria-label"];
  let originals = originalAttributes.get(element);
  if (!originals) {
    originals = {};
    originalAttributes.set(element, originals);
  }
  for (const name of attrs) {
    if (!element.hasAttribute(name)) continue;
    if (!(name in originals)) originals[name] = element.getAttribute(name);
    const replacement = translatedValue(originals[name]);
    if (element.getAttribute(name) !== replacement) element.setAttribute(name, replacement);
  }
}
function translateTree(root) {
  const ownerDocument = root.nodeType === Node.DOCUMENT_NODE ? root : root.ownerDocument;
  if (!ownerDocument) return;
  const walker = ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let textNode;
  while ((textNode = walker.nextNode())) translateTextNode(textNode);
  const elements = [];
  if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
  if (root.querySelectorAll) elements.push(...root.querySelectorAll("*"));
  elements.forEach(translateElementAttributes);
}
function setLanguage(language) {
  if (!supportedLanguages.includes(language)) throw new Error("Choose a supported language.");
  state.language = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  try {
    localStorage.setItem("kselma-language", language);
  } catch (error) {
    console.error("Could not save language preference:", error);
    toast("Language changed for this session, but could not be saved.");
  }
  translateTree(document);
}
function setTheme(theme) {
  if (!["light", "dark"].includes(theme)) throw new Error("Choose a supported appearance.");
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("kselma-theme", theme);
  } catch (error) {
    console.error("Could not save theme preference:", error);
    toast("Appearance changed for this session, but could not be saved.");
  }
}
document.documentElement.dataset.theme = state.theme;
document.documentElement.lang = state.language;
document.documentElement.dir = state.language === "ar" ? "rtl" : "ltr";
const translationObserver = new MutationObserver(records => {
  for (const record of records) {
    if (record.type === "characterData") translateTextNode(record.target);
    else record.addedNodes.forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) translateTextNode(node);
      else if (node.nodeType === Node.ELEMENT_NODE) translateTree(node);
    });
  }
});
translationObserver.observe(document.body, { childList:true, subtree:true, characterData:true });
translateTree(document);
const avatar = (profile, size = "") => `<span class="avatar ${size}" ${profile?.id ? `data-profile="${profile.id}"` : ""}>${profile?.avatar && profile.avatar.startsWith("data:") ? `<img src="${profile.avatar}" alt="">` : escapeHtml(profile?.avatar || profile?.display_name?.[0] || profile?.displayName?.[0] || profile?.username?.[0] || "?")}</span>`;
const fullName = (profile) => profile?.display_name || profile?.displayName || profile?.username || "K.SELMA member";
const dateLabel = (value) => {
  if (!value) return "";
  const date = new Date(value), seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return date.toLocaleDateString({ en:"en-US", fr:"fr-FR", ar:"ar-DZ" }[state.language], { month: "short", day: "numeric" });
};
async function api(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", ...options, headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers } });
  const type = response.headers.get("content-type") || "";
  if (!response.ok) {
    const result = type.includes("application/json") ? await response.json() : {};
    throw new Error(result.error || `Request failed (${response.status}).`);
  }
  return type.includes("application/json") ? response.json() : response;
}
const send = (url, data, method = "POST") => api(url, { method, body: JSON.stringify(data) });
function toast(message) {
  const element = $("#toast"); element.textContent = message; element.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => element.classList.remove("show"), 2600);
}
function startPresenceHeartbeat() {
  if (state.presenceTimer) clearInterval(state.presenceTimer);
  const heartbeat = async () => {
    try { await send("/api/presence/heartbeat", {}); }
    catch (error) {
      if (state.presenceTimer) clearInterval(state.presenceTimer);
      state.presenceTimer = null;
      toast(`Presence update stopped: ${error.message}`);
    }
  };
  heartbeat();
  state.presenceTimer = setInterval(heartbeat, 30000);
}
function setRoom(room) {
  if (state.user?.mustChangePassword) return;
  if (room === "work" && state.user?.role !== "admin") {
    toast("Work is only available to administrators.");
    return;
  }
  if (room === "files" && state.user?.role !== "teacher") {
    toast("The file library is only available to teachers.");
    return;
  }
  if (room === "accounts" && state.user?.role !== "admin") {
    toast("Account management is only available to administrators.");
    return;
  }
  if (room === "admin-groups" && state.user?.role !== "admin") {
    toast("Group management is only available to administrators.");
    return;
  }
  state.room = room;
  if (room !== "profile") state.profileId = null;
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.room === room || (room === "settings" && item.dataset.room === "profile")));
  if (state.poll) clearInterval(state.poll);
  if (state.workTimer) clearInterval(state.workTimer);
  return renderRoom();
}
function setSignedIn(user) {
  state.user = user;
  if (state.room === "files" && user.role !== "teacher") state.room = "home";
  if (location.pathname === "/login") history.replaceState(null, "", "/");
  $$('[data-room="work"]').forEach((item) => item.classList.toggle("hidden", user.role !== "admin"));
  $$('[data-room="accounts"]').forEach((item) => item.classList.toggle("hidden", user.role !== "admin"));
  $$('[data-room="admin-groups"]').forEach((item) => item.classList.toggle("hidden", user.role !== "admin"));
  $$('[data-room="program"]').forEach((item) => item.classList.toggle("hidden", user.role === "admin"));
  $$('[data-room="files"]').forEach((item) => item.classList.toggle("hidden", user.role !== "teacher"));
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.room === state.room || (state.room === "settings" && item.dataset.room === "profile")));
  if (user.mustChangePassword) {
    if (state.presenceTimer) clearInterval(state.presenceTimer);
    state.presenceTimer = null;
  } else {
    startPresenceHeartbeat();
  }
  $("#school-site-frame").classList.add("hidden");
  $("#login-screen").classList.add("hidden"); $("#app").classList.remove("hidden");
  if (user.mustChangePassword) {
    $("#room-content").innerHTML = `${pageHead("Password update required", "Set a new password before using the school app.")}${empty("Choose your own password", "Your temporary password is no longer safe to keep using.", "🔐")}`;
    showPasswordChangeDialog();
    return;
  }
  renderRoom();
}
function empty(title, detail, icon = "✦") {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><b>${escapeHtml(title)}</b><small>${escapeHtml(detail)}</small></div>`;
}
function pageHead(title, detail, button = "") {
  return button ? `<div class="room-actions">${button}</div>` : "";
}
async function renderRoom() {
  $("#app").classList.toggle("messages-chat-active", state.room === "messages" && Boolean(state.activeConversation));
  const root = $("#room-content");
  root.className = "room-content";
  root.innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><b>Getting your room ready…</b><small>One moment</small></div>`;
  try {
    if (state.room === "home") await renderHome(root);
    if (state.room === "explore") await renderExplore(root);
    if (state.room === "program") await renderProgram(root);
    if (state.room === "files" && state.user.role === "teacher") await renderTeacherFiles(root);
    if (state.room === "school") await renderSchoolTools(root);
    if (state.room === "messages") await renderMessages(root);
    if (state.room === "notifications") await renderNotifications(root);
    if (state.room === "profile") await renderProfile(root, state.profileId || state.user.id);
    if (state.room === "settings") await renderSettings(root);
    if (state.room === "work" && state.user.role === "admin") await renderWork(root);
    if (state.room === "accounts" && state.user.role === "admin") await renderAccounts(root);
    if (state.room === "admin-groups" && state.user.role === "admin") await renderAdminGroups(root);
  } catch (error) {
    root.innerHTML = `${pageHead("Something went wrong", "Your room could not be loaded.")}${empty("We couldn’t load this right now", error.message, "↻")}<button class="subtle-button" onclick="renderRoom()">Try again</button>`;
  }
}
function renderStories(stories, users) {
  const activeByUser = new Map();
  for (const story of stories) {
    const userId = String(story.user_id);
    const currentStory = activeByUser.get(userId);
    if (!currentStory || new Date(story.created_at).getTime() > new Date(currentStory.created_at).getTime()) {
      activeByUser.set(userId, story);
    }
  }
  const profiles = users.filter((person) => String(person.id) !== String(state.user.id));
  const storyButton = (person, story) => {
    const hasStory = Boolean(story);
    const hasAvatarImage = person.avatar?.startsWith("data:");
    const image = hasAvatarImage
      ? `<img src="${escapeHtml(person.avatar)}" alt="">`
      : escapeHtml(person.username?.[0] || "?");
    return `<div class="story-entry">
      <button class="story-button" data-action="${hasStory ? "view-story" : "open-profile"}" data-id="${escapeHtml(hasStory ? story.id : person.id)}" aria-label="${hasStory ? "View" : "Open"} ${escapeHtml(person.username || "member")}${hasStory ? "'s story" : "'s profile"}">
        <span class="story-ring ${hasStory ? "has-story" : "no-story"}"><span class="story-inner${hasAvatarImage ? "" : " story-initial"}">${image}</span></span>
      </button>
      <button class="story-profile-link" data-action="open-profile" data-id="${escapeHtml(person.id)}">${escapeHtml(person.username || "member")}</button>
    </div>`;
  };
  const ownStory = activeByUser.get(String(state.user.id));
  const ownStoryButton = ownStory
    ? `<div class="story-entry own-story-entry">
        <button class="story-button add-story" data-action="view-story" data-id="${escapeHtml(ownStory.id)}" aria-label="View your story">
          <span class="story-ring has-story"><span class="story-inner">${avatar(state.user)}</span></span>
          <span class="story-label">Your story</span>
        </button>
        <button class="add-plus add-story-again" type="button" data-action="new-story" aria-label="Add another story" title="Add another story">+</button>
      </div>`
    : `<button class="story-button add-story" data-action="new-story" aria-label="Add a story">
        <span class="story-ring no-story"><span class="story-inner">${avatar(state.user)}</span></span>
        <span class="story-label">Your story</span>
      </button>`;
  return `<div class="stories-strip">
    ${ownStoryButton}
    ${profiles.map((person) => storyButton(person, activeByUser.get(String(person.id)))).join("")}</div>`;
}
function postMarkup(post, comments = []) {
  const isRepost = Boolean(post.repost_of);
  const canRemoveRepost = isRepost && String(post.user_id) === String(state.user.id);
  const author = { id: post.user_id, username: post.username, display_name: post.display_name, avatar: post.avatar };
  const content = isRepost
    ? `<div class="repost-note">↻ <b>${escapeHtml(post.display_name)}</b> reposted</div><div class="repost-original"><div class="post-author">${avatar({ avatar: post.original_avatar, username: post.original_username })}<div class="post-author-info"><b data-profile="${post.repost_of}">@${escapeHtml(post.original_username)}</b><small>Original post</small></div></div><p class="post-text">${escapeHtml(post.original_text)}</p></div>`
    : `${post.text ? `<p class="post-text">${escapeHtml(post.text)}</p>` : ""}${post.image_data ? `<img class="post-media" src="${post.image_data}" alt="Post attachment">` : ""}`;
  const postComments = comments.filter((item) => item.post_id === post.id).slice(0, 3);
  const commentsOpen = state.openComments.has(String(post.id));
  return `<article class="post-card ${isRepost ? "repost-card" : ""}" data-post="${post.id}">
    <div class="post-author">${avatar(author)}<div class="post-author-info"><b data-profile="${post.user_id}">${escapeHtml(post.display_name)}</b><small>@${escapeHtml(post.username)} · ${dateLabel(post.created_at)}</small></div>${canRemoveRepost ? `<button class="post-more" data-action="post-options" data-id="${escapeHtml(post.id)}" aria-label="Repost options">···</button>` : ""}</div>
    ${content}
    <div class="post-stats"><span>${post.like_count} likes</span><span>${post.comment_count} comments</span></div>
    <div class="post-actions"><button class="post-action ${post.liked ? "liked" : ""}" data-action="like">♡ <span>${post.liked ? "Liked" : "Like"}</span></button><button class="post-action" data-action="comment-focus" aria-expanded="${commentsOpen}">▢ <span>Comment</span></button><button class="post-action" data-action="repost">↻ <span>Repost</span></button><button class="post-action" data-action="share">↗ <span>Share</span></button></div>
    ${postComments.length ? `<div class="comments ${commentsOpen ? "" : "hidden"}">${postComments.map((comment) => `<div class="comment-line"><b>${escapeHtml(comment.username)}</b>${escapeHtml(comment.text)}</div>`).join("")}</div>` : ""}
    <form class="comment-entry ${commentsOpen ? "" : "hidden"}"><input name="comment" placeholder="Write a kind comment…" maxlength="500"><button>Send</button></form>
  </article>`;
}
async function renderHome(root) {
  const [{ stories, users }, { posts, comments }] = await Promise.all([api("/api/stories"), api("/api/feed")]);
  root.innerHTML = `${renderStories(stories, users)}<section class="feed-column">
    ${posts.length ? posts.map((post) => postMarkup(post, comments)).join("") : empty("Your feed is ready", "Be the first to share something with your community.", "☀")}</section>`;
}
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}
async function prepareProfileImage(file) {
  const maxBytes = 5 * 1024 * 1024;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP profile image.");
  }
  if (typeof createImageBitmap !== "function") {
    if (file.size <= maxBytes) return readFile(file);
    throw new Error("This browser cannot resize large images. Choose an image smaller than 5 MB.");
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Could not open this image. Choose a JPEG, PNG, or WebP file.");
  }
  try {
    const canvas = document.createElement("canvas");
    const maxDimension = 1600;
    for (let scale = 1; scale >= 0.5; scale *= 0.75) {
      const ratio = Math.min(1, maxDimension * scale / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(result => result ? resolve(result) : reject(new Error("Could not prepare this profile image.")), "image/webp", 0.86);
      });
      if (blob.size <= maxBytes) return await readFile(blob);
    }
    throw new Error("This profile image is too large to prepare. Choose a smaller image.");
  } finally {
    bitmap.close();
  }
}
function normalizeDocumentDataUrl(file, data) {
  const extension = file.name.split(".").pop().toLowerCase();
  const mimeByExtension = {
    pdf:"application/pdf", txt:"text/plain", csv:"text/csv", mp4:"video/mp4",
    jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", webp:"image/webp",
    doc:"application/msword", docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    js:"text/javascript", html:"text/html", htm:"text/html", css:"text/css", json:"application/json"
  };
  const mime = mimeByExtension[extension];
  return mime ? data.replace(/^data:[^;]+/, `data:${mime}`) : data;
}
function openPostComposer() {
  showModal("Create post", `<form id="modal-post-form" class="edit-form">
    <label>Write something<textarea name="text" maxlength="2000" placeholder="What’s happening in your school world?"></textarea></label>
    <label class="upload-area">Add a photo<input id="modal-post-image" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <div id="modal-post-image-preview"></div>
    <div id="modal-post-error" class="form-error" aria-live="polite"></div>
    <button class="primary-button" type="submit">Post</button>
  </form>`, `<button class="subtle-button" data-action="close-modal">Cancel</button>`);
  let imageData = "";
  const imageInput = $("#modal-post-image");
  imageInput.addEventListener("change", async () => {
    const file = imageInput.files[0];
    imageData = "";
    $("#modal-post-image-preview").innerHTML = "";
    const errorElement = $("#modal-post-error");
    errorElement.textContent = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      imageInput.value = "";
      errorElement.textContent = "Choose a JPEG, PNG, or WebP image smaller than 8 MB.";
      return;
    }
    try {
      imageData = await readFile(file);
      $("#modal-post-image-preview").innerHTML = `<img class="preview-media" src="${imageData}" alt="Post photo preview">`;
    } catch (error) { errorElement.textContent = error.message; }
  });
  $("#modal-post-form").addEventListener("submit", async event => {
    event.preventDefault();
    const errorElement = $("#modal-post-error");
    errorElement.textContent = "";
    const text = String(new FormData(event.currentTarget).get("text") || "").trim();
    if (!text && !imageData) {
      errorElement.textContent = "Write something or add a photo before posting.";
      return;
    }
    try {
      await send("/api/posts", { text, image:imageData || null });
      closeModal();
      await renderRoom();
      toast("Your post is live.");
    } catch (error) { errorElement.textContent = error.message; }
  });
}
async function renderExplore(root) {
  const { users } = await api("/api/explore");
  root.innerHTML = `${pageHead("Find your people", "Discover classmates and connect within your school community.")}<section class="explore-content">
    <label class="search-box"><span>⌕</span><input id="explore-search" placeholder="Search names or usernames…" autocomplete="off"></label>
    <div id="explore-results" class="account-list">${accountCards(users)}</div>
    </section>`;
  const input = $("#explore-search");
  input.addEventListener("input", async () => {
    try { const result = await api(`/api/explore?q=${encodeURIComponent(input.value)}`); $("#explore-results").innerHTML = accountCards(result.users); }
    catch (error) { toast(error.message); }
  });
}
function accountCards(users) {
  if (!users.length) return empty("No accounts found", "Try another name or username.", "⌕");
  return users.map((person) => `<article class="account-card">${avatar(person)}<div class="account-meta"><b>${escapeHtml(person.displayName)}</b><small>@${escapeHtml(person.username)} · ${escapeHtml(person.className || person.schoolLevel)}</small></div><div class="account-actions"><button class="subtle-button" data-action="open-profile" data-id="${person.id}">Profile</button></div></article>`).join("");
}
async function renderProgram(root) {
  const { programs } = await api("/api/programs");
  const isTeacher = state.user.role === "teacher";
  const filteredPrograms = programs.filter(program => program.sender_role === state.programSender);
  root.innerHTML = `<header class="page-head"><div><p class="eyebrow">PROGRAM ROOM</p><h1>My program</h1><p>Messages and documents shared with your school year.</p></div></header>
    ${isTeacher ? `<section class="surface program-compose-card"><div class="program-compose-heading"><div><h2>Send to your students</h2><p>Only students in your school level and selected year can see it.</p></div></div>
      <form id="teacher-program-form" class="edit-form">
        <label>School level<input value="${escapeHtml(state.user.schoolLevel)}" readonly></label>
        <label>School year<select id="teacher-program-year" name="schoolYear" required disabled><option value="">Loading years…</option></select></label>
        <label>Title<input name="title" maxlength="100" required placeholder="e.g. Mathematics revision"></label>
        <label>Message (optional)<textarea name="content" maxlength="5000" placeholder="Write instructions or a text message…"></textarea></label>
        <label class="upload-area">Attach PDF or image (optional)<input id="teacher-program-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"></label>
        <div id="teacher-program-preview"></div><div id="teacher-program-error" class="form-error" role="alert"></div>
        <button id="teacher-program-submit" class="primary-button admin-send" type="submit" disabled>Send to this year</button>
      </form>
    </section>` : ""}
    <nav class="program-filters" aria-label="Filter program messages">
      <button type="button" class="${state.programSender === "admin" ? "active" : ""}" data-action="program-sender-filter" data-sender="admin">Admin</button>
      <button type="button" class="${state.programSender === "teacher" ? "active" : ""}" data-action="program-sender-filter" data-sender="teacher">Teacher</button>
    </nav>
    <section class="program-list">
      ${filteredPrograms.length ? filteredPrograms.map((doc) => {
        const fileUrl = doc.file_name ? `/api/programs/${encodeURIComponent(doc.id)}/file` : "";
        const preview = doc.mime.startsWith("image/")
          ? `<div class="document-preview"><img src="${fileUrl}" alt="${escapeHtml(doc.title)}"></div>`
          : doc.mime === "application/pdf"
            ? `<div class="document-preview"><div class="pdf-preview"><span>PDF</span><b>${escapeHtml(doc.file_name)}</b></div></div>`
            : `<div class="program-text-preview"><span>TEXT MESSAGE</span><p>${escapeHtml(doc.content || "")}</p></div>`;
        const fileActions = fileUrl ? `<a class="subtle-button download" href="${fileUrl}" target="_blank" rel="noopener">Open ↗</a><a class="subtle-button download" href="${fileUrl}" download="${escapeHtml(doc.file_name)}">Download</a>` : "";
        const body = doc.mime !== "text/plain" && doc.content ? `<p class="program-message-body">${escapeHtml(doc.content)}</p>` : "";
        return `<article class="program-document">${preview}<div class="document-info"><span class="doc-icon">${doc.mime === "application/pdf" ? "PDF" : doc.mime.startsWith("image/") ? "IMG" : "TXT"}</span><div><b>${escapeHtml(doc.title)}</b><small>From ${escapeHtml(doc.sender_name)} · ${doc.sender_role === "teacher" ? "Teacher" : "Admin"} · ${dateLabel(doc.created_at)}</small></div>${fileActions}</div>${body}</article>`;
      }).join("") : empty("No program messages yet", `Messages and documents from ${state.programSender === "teacher" ? "teachers" : "the admin"} will appear here.`, "▤")}
    </section>`;
  if (isTeacher) await bindProgramBroadcastForm($("#teacher-program-form"), $("#teacher-program-year"), state.user.schoolLevel, "teacher-program");
}
async function bindProgramBroadcastForm(form, yearSelect, schoolLevel, prefix) {
  const submitButton = $(`#${prefix}-submit`);
  const errorElement = $(`#${prefix}-error`);
  const fileInput = $(`#${prefix}-file`);
  const preview = $(`#${prefix}-preview`);
  const levelSelect = form.querySelector('[name="schoolLevel"]');
  let attachment = null;
  const loadYears = async () => {
    submitButton.disabled = true;
    yearSelect.disabled = true;
    yearSelect.innerHTML = `<option value="">Loading years…</option>`;
    errorElement.textContent = "";
    try {
      const currentLevel = levelSelect ? levelSelect.value : schoolLevel;
      const query = currentLevel ? `?level=${encodeURIComponent(currentLevel)}` : "";
      const result = await api(`/api/programs/years${query}`);
      if (!Array.isArray(result.years)) throw new Error("Could not load school years. Refresh the app and try again.");
      const { years } = result;
      yearSelect.innerHTML = years.length
        ? `<option value="">Choose a school year</option>${years.map(year => `<option value="${escapeHtml(year)}">${escapeHtml(year)}</option>`).join("")}`
        : `<option value="">No active student years found</option>`;
      yearSelect.disabled = years.length === 0;
      submitButton.disabled = yearSelect.disabled;
    } catch (error) {
      yearSelect.innerHTML = `<option value="">Could not load school years</option>`;
      yearSelect.disabled = true;
      submitButton.disabled = true;
      errorElement.textContent = error.message;
    }
  };
  if (levelSelect) levelSelect.addEventListener("change", loadYears);
  await loadYears();
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    attachment = null;
    preview.innerHTML = "";
    errorElement.textContent = "";
    if (!file) return;
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      fileInput.value = "";
      errorElement.textContent = "Choose a PDF, JPEG, PNG, or WebP file smaller than 8 MB.";
      return;
    }
    try {
      attachment = { data:await readFile(file), name:file.name };
      preview.innerHTML = file.type.startsWith("image/")
        ? `<img class="preview-media" src="${attachment.data}" alt="Attachment preview">`
        : `<div class="pdf-preview" style="height:90px"><span>PDF</span><b>${escapeHtml(file.name)}</b></div>`;
    } catch (error) { errorElement.textContent = error.message; }
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    errorElement.textContent = "";
    const values = new FormData(form);
    const content = String(values.get("content") || "").trim();
    if (!content && !attachment) {
      errorElement.textContent = "Write a message or attach a PDF or image.";
      return;
    }
    try {
      const result = await send("/api/programs/bulk", {
        schoolLevel:levelSelect ? levelSelect.value : schoolLevel,
        schoolYear:values.get("schoolYear"),
        title:values.get("title"),
        content,
        file:attachment?.data || null,
        fileName:attachment?.name || null
      });
      form.reset();
      attachment = null;
      preview.innerHTML = "";
      await renderRoom();
      toast(`Message sent to ${result.recipientCount} students.`);
    } catch (error) { errorElement.textContent = error.message; }
  });
}
async function renderTeacherFiles(root) {
  if (state.user?.role !== "teacher") throw new Error("This library is only available to teachers.");
  const { files } = await api("/api/teacher/files");
  root.innerHTML = `<header class="page-head teacher-library-head"><div><p class="eyebrow">TEACHER FILES</p><h1>Files</h1><p>Save your teaching files privately, organized by subject.</p></div><button type="button" class="subtle-button teacher-library-add" data-action="toggle-teacher-file-form" aria-controls="teacher-file-form-panel" aria-expanded="false"><span class="teacher-library-add-icon" aria-hidden="true">+</span><span>Add file</span></button></header>
    <section id="teacher-file-form-panel" class="surface teacher-library-form hidden"><h2>Upload a file</h2><p class="muted teacher-file-types">Images, PDF, MP4, TXT, CSV, DOC/DOCX, JS, HTML, CSS, JSON · max 12 MB</p><form id="teacher-file-form" class="edit-form">
      <label>File title<input id="teacher-file-title" name="title" maxlength="120" required placeholder="e.g. Fractions exercises"></label>
      <label>Subject<input name="subject" maxlength="80" required placeholder="e.g. Mathematics"></label>
      <label class="upload-area">Choose a file<input id="teacher-file-input" type="file" accept=".pdf,.txt,.csv,.mp4,.jpg,.jpeg,.png,.webp,.doc,.docx,.js,.html,.htm,.css,.json,application/pdf,text/plain,text/csv,video/mp4,image/jpeg,image/png,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/javascript,text/html,text/css,application/json" required></label>
      <div id="teacher-file-name" class="muted"></div><div id="teacher-file-error" class="form-error" role="alert"></div>
      <button class="primary-button admin-send" type="submit">Save file</button>
    </form></section>
    <section class="file-library"><h2>My teaching files</h2><p class="muted">Saved files stay private to your teacher account.</p><div class="program-list">
      ${files.length ? files.map(file => `<article class="program-document teacher-file-card"><div class="document-info"><span class="doc-icon">${escapeHtml(file.file_name.split(".").pop().toUpperCase())}</span><div class="teacher-file-meta"><b>${escapeHtml(file.title)}</b><small>${escapeHtml(file.file_name)} · ${dateLabel(file.created_at)}</small><span class="teacher-file-subject">${escapeHtml(file.subject)}</span></div><div class="teacher-file-actions"><a class="subtle-button download" href="/api/teacher/files/${encodeURIComponent(file.id)}/file" download="${escapeHtml(file.file_name)}">Download</a><button type="button" class="subtle-button file-delete" data-action="confirm-delete-teacher-file" data-id="${escapeHtml(file.id)}">Delete</button></div></div></article>`).join("") : empty("No teaching files yet", "Upload a file to start organizing your teaching materials.", "▤")}
    </div></section>`;
  const input = $("#teacher-file-input");
  const errorElement = $("#teacher-file-error");
  let selectedFile = null;
  input.addEventListener("change", async () => {
    const file = input.files[0];
    selectedFile = null;
    $("#teacher-file-name").textContent = "";
    errorElement.textContent = "";
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "txt", "csv", "mp4", "jpg", "jpeg", "png", "webp", "doc", "docx", "js", "html", "htm", "css", "json"].includes(extension) || file.size > 12 * 1024 * 1024) {
      input.value = "";
      errorElement.textContent = "Choose a supported file smaller than 12 MB.";
      return;
    }
    try {
      selectedFile = { data:normalizeDocumentDataUrl(file, await readFile(file)), name:file.name };
      $("#teacher-file-name").textContent = file.name;
    } catch (error) {
      errorElement.textContent = error.message;
    }
  });
  $("#teacher-file-form").addEventListener("submit", async event => {
    event.preventDefault();
    errorElement.textContent = "";
    if (!selectedFile) {
      errorElement.textContent = "Choose a supported file smaller than 12 MB.";
      return;
    }
    const form = new FormData(event.currentTarget);
    try {
      await send("/api/teacher/files", {
        title:form.get("title"),
        subject:form.get("subject"),
        file:selectedFile.data,
        fileName:selectedFile.name
      });
      toast("File saved to your library.");
      await renderRoom();
    } catch (error) {
      errorElement.textContent = error.message;
    }
  });
}
function schoolLevelOptions(user) {
  const levels = user.role === "admin"
    ? ["<option value=\"all\">All school levels</option>", ...["Primaire", "CEM", "Lycée"].map(level => `<option value="${level}">${level}</option>`)]
    : [`<option value="${escapeHtml(user.schoolLevel)}">${escapeHtml(user.schoolLevel)}</option>`];
  return levels.join("");
}
function schoolStudentOptions(students) {
  return `<option value="">Select a student</option>${students.map(student =>
    `<option value="${escapeHtml(student.id)}">${escapeHtml(student.displayName)}${student.className ? ` · ${escapeHtml(student.className)}` : ""}</option>`
  ).join("")}`;
}
function schoolDateLabel(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}
function schoolToolDeleteButton(kind, id, label) {
  return `<button type="button" class="subtle-button school-delete" data-action="delete-school-record" data-kind="${kind}" data-id="${escapeHtml(id)}" aria-label="Delete ${escapeHtml(label)}">Delete</button>`;
}
async function renderSchoolTools(root) {
  const canManage = state.user.role === "admin" || state.user.role === "teacher";
  const canManageAssignments = state.user.role === "teacher";
  const [calendarData, assignmentData, recordData] = await Promise.all([
    api("/api/school/calendar"),
    canManageAssignments || state.user.role === "student"
      ? api("/api/school/assignments")
      : Promise.resolve({ assignments:[] }),
    api("/api/school/records")
  ]);
  const tabs = [
    ["calendar", "Calendar"],
    ...(state.user.role === "admin" ? [] : [["assignments", "Assignments"]]),
    ["grades", "Grades"],
    ["attendance", "Attendance"]
  ];
  const tab = tabs.some(([key]) => key === state.schoolTab) ? state.schoolTab : "calendar";
  const studentById = new Map(recordData.students.map(student => [String(student.id), student]));
  let content = "";

  if (tab === "calendar") {
    content = `<div class="school-record-list">${calendarData.events.length ? calendarData.events.map(event => `
      <article class="surface school-record-card">
        <div class="school-record-date"><b>${escapeHtml(schoolDateLabel(event.date))}</b><small>${escapeHtml(event.start_time || "All day")}${event.end_time ? ` – ${escapeHtml(event.end_time)}` : ""}</small></div>
        <div class="school-record-copy"><h3>${escapeHtml(event.title)}</h3><p>${escapeHtml(event.description || "")}</p><small>${event.level === "all" ? "All school levels" : escapeHtml(event.level)}</small></div>
        ${canManage ? schoolToolDeleteButton("calendar", event.id, "event") : ""}
      </article>`).join("") : empty("No upcoming events", "School events and important dates will appear here.", "▦")}</div>
      ${canManage ? `<form id="school-event-form" class="surface edit-form school-form">
        <h2>Add a calendar event</h2>
        <label>Event title<input name="title" maxlength="100" required></label>
        <label>Details<textarea name="description" maxlength="1000"></textarea></label>
        <div class="school-form-row"><label>Date<input name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}"></label><label>School level<select name="level">${schoolLevelOptions(state.user)}</select></label></div>
        <div class="school-form-row"><label>Start time<input name="startTime" type="time"></label><label>End time<input name="endTime" type="time"></label></div>
        <div class="form-error" data-school-error></div><button class="primary-button" type="submit">Add event</button>
      </form>` : ""}`;
  } else if (tab === "assignments") {
    content = `<div class="school-record-list">${assignmentData.assignments.length ? assignmentData.assignments.map(assignment => `
      <article class="surface school-record-card">
        <div class="school-record-date"><b>${escapeHtml(schoolDateLabel(assignment.due_date))}</b><small>Due date</small></div>
        <div class="school-record-copy"><h3>${escapeHtml(assignment.title)}</h3><p>${escapeHtml(assignment.description || "")}</p><small>${assignment.level === "all" ? "All school levels" : escapeHtml(assignment.level)}</small>${assignment.has_image ? `<img class="school-assignment-image" src="/api/school/assignments/${encodeURIComponent(assignment.id)}/image" alt="Homework: ${escapeHtml(assignment.title)}" loading="lazy">` : ""}</div>
        ${canManageAssignments ? schoolToolDeleteButton("assignments", assignment.id, "assignment") : ""}
      </article>`).join("") : empty("No assignments yet", "New assignments and due dates will show up here.", "✓")}</div>
      ${canManageAssignments ? `<form id="school-assignment-form" class="surface edit-form school-form">
        <h2>Add an assignment</h2>
        <label>Title<input name="title" maxlength="100" required></label>
        <label>Instructions<textarea name="description" maxlength="2000"></textarea></label>
        <label class="upload-area">Choose an image<input id="school-assignment-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" required></label>
        <div id="school-assignment-image-preview"></div>
        <div class="school-form-row"><label>Due date<input name="dueDate" type="date" required value="${new Date().toISOString().slice(0, 10)}"></label><label>School level<select name="level">${schoolLevelOptions(state.user)}</select></label></div>
        <div class="form-error" data-school-error></div><button class="primary-button" type="submit">Add assignment</button>
      </form>` : ""}`;
  } else if (tab === "grades") {
    content = `<div class="school-record-list">${recordData.grades.length ? recordData.grades.map(grade => {
      const student = studentById.get(String(grade.student_id));
      const studentName = student?.displayName || (String(state.user.id) === String(grade.student_id) ? state.user.displayName : "Student");
      return `<article class="surface school-record-card">
        <div class="school-record-date"><b>${escapeHtml(grade.score)} / ${escapeHtml(grade.maximum)}</b><small>${escapeHtml(schoolDateLabel(grade.date))}</small></div>
        <div class="school-record-copy"><h3>${escapeHtml(grade.subject)} · ${escapeHtml(grade.assessment)}</h3><p>${canManage ? escapeHtml(studentName) : ""}</p></div>
        ${canManage ? schoolToolDeleteButton("grades", grade.id, "grade") : ""}
      </article>`;
    }).join("") : empty("No grades recorded", "Your assessment results will appear here.", "★")}</div>
      ${canManage ? `<form id="school-grade-form" class="surface edit-form school-form">
        <h2>Record a grade</h2>
        ${recordData.students.length ? `<label>Student<select name="studentId" required>${schoolStudentOptions(recordData.students)}</select></label>` : `<p class="muted">No active student accounts are available in your school scope.</p>`}
        <div class="school-form-row"><label>Subject<input name="subject" maxlength="60" required></label><label>Assessment<input name="assessment" maxlength="100" required></label></div>
        <div class="school-form-row"><label>Score<input name="score" type="number" min="0" step="0.01" required></label><label>Maximum score<input name="maximum" type="number" min="0.01" step="0.01" value="20" required></label></div>
        <label>Date<input name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}"></label>
        <div class="form-error" data-school-error></div><button class="primary-button" type="submit" ${recordData.students.length ? "" : "disabled"}>Save grade</button>
      </form>` : ""}`;
  } else {
    const attendanceStatus = { present: "Present", absent: "Absent", late: "Late", excused: "Excused" };
    content = `<div class="school-record-list">${recordData.attendance.length ? recordData.attendance.map(record => {
      const student = studentById.get(String(record.student_id));
      const studentName = student?.displayName || (String(state.user.id) === String(record.student_id) ? state.user.displayName : "Student");
      return `<article class="surface school-record-card">
        <div class="school-record-date"><b>${escapeHtml(schoolDateLabel(record.date))}</b><small>${escapeHtml(attendanceStatus[record.status] || record.status)}</small></div>
        <div class="school-record-copy"><h3>${canManage ? escapeHtml(studentName) : "Attendance"}</h3><p>${escapeHtml(record.note || "")}</p></div>
        ${canManage ? schoolToolDeleteButton("attendance", record.id, "attendance record") : ""}
      </article>`;
    }).join("") : empty("No attendance records", "Attendance updates will appear here.", "◷")}</div>
      ${canManage ? `<form id="school-attendance-form" class="surface edit-form school-form">
        <h2>Record attendance</h2>
        ${recordData.students.length ? `<label>Student<select name="studentId" required>${schoolStudentOptions(recordData.students)}</select></label>` : `<p class="muted">No active student accounts are available in your school scope.</p>`}
        <div class="school-form-row"><label>Date<input name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}"></label><label>Status<select name="status"><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></label></div>
        <label>Note<input name="note" maxlength="240" placeholder="Optional"></label>
        <div class="form-error" data-school-error></div><button class="primary-button" type="submit" ${recordData.students.length ? "" : "disabled"}>Save attendance</button>
      </form>` : ""}`;
  }

  root.innerHTML = `<header class="page-head"><div><p class="eyebrow">K.SELMA ACADEMICS</p><h1>School tools</h1><p>Keep school dates, assignments, grades, and attendance in one place.</p></div></header>
    <nav class="school-tool-tabs" aria-label="School tools">
      ${tabs.map(([key, label]) => `<button type="button" class="school-tool-tab ${tab === key ? "active" : ""}" data-action="school-tab" data-tab="${key}" aria-current="${tab === key ? "page" : "false"}">${label}</button>`).join("")}
    </nav>
    <section class="school-tool-content">${content}</section>`;
  bindSchoolToolForms(root);
}
function bindSchoolToolForms(root) {
  const bindForm = (selector, endpoint, buildData, successMessage) => {
    const formElement = $(selector, root);
    if (!formElement) return;
    formElement.addEventListener("submit", async event => {
      event.preventDefault();
      const error = $("[data-school-error]", formElement);
      error.textContent = "";
      try {
        await send(endpoint, buildData(new FormData(formElement)));
        await renderRoom();
        toast(successMessage);
      } catch (requestError) {
        error.textContent = requestError.message;
      }
    });
  };
  bindForm("#school-event-form", "/api/school/calendar", form => ({
    title:form.get("title"), description:form.get("description"), date:form.get("date"),
    startTime:form.get("startTime"), endTime:form.get("endTime"), level:form.get("level")
  }), "Event added.");
  const assignmentForm = $("#school-assignment-form", root);
  if (assignmentForm) {
    let homeworkImage = null;
    const imageInput = $("#school-assignment-image", assignmentForm);
    const imagePreview = $("#school-assignment-image-preview", assignmentForm);
    const errorElement = $("[data-school-error]", assignmentForm);
    imageInput.addEventListener("change", async () => {
      homeworkImage = null;
      imagePreview.innerHTML = "";
      errorElement.textContent = "";
      const file = imageInput.files[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
        imageInput.value = "";
        errorElement.textContent = "Choose a JPEG, PNG, or WebP image smaller than 8 MB.";
        return;
      }
      try {
        homeworkImage = await readFile(file);
        imagePreview.innerHTML = `<img class="preview-media" src="${homeworkImage}" alt="Homework image preview">`;
      } catch (error) {
        errorElement.textContent = error.message;
      }
    });
    assignmentForm.addEventListener("submit", async event => {
      event.preventDefault();
      errorElement.textContent = "";
      if (!homeworkImage) {
        errorElement.textContent = "Choose an image before adding the assignment.";
        return;
      }
      const form = new FormData(assignmentForm);
      try {
        await send("/api/school/assignments", {
          title:form.get("title"),
          description:form.get("description"),
          dueDate:form.get("dueDate"),
          level:form.get("level"),
          image:homeworkImage
        });
        await renderRoom();
        toast("Assignment added.");
      } catch (error) {
        errorElement.textContent = error.message;
      }
    });
  }
  bindForm("#school-grade-form", "/api/school/grades", form => ({
    studentId:form.get("studentId"), subject:form.get("subject"), assessment:form.get("assessment"),
    score:Number(form.get("score")), maximum:Number(form.get("maximum")), date:form.get("date")
  }), "Grade saved.");
  bindForm("#school-attendance-form", "/api/school/attendance", form => ({
    studentId:form.get("studentId"), date:form.get("date"), status:form.get("status"), note:form.get("note")
  }), "Attendance saved.");
}
async function renderAccounts(root) {
  const { accounts } = await api("/api/admin/accounts");
  if (state.selectedAdmin) {
    state.selectedAdmin = accounts.find(account => String(account.id) === String(state.selectedAdmin.id)) || null;
  }
  root.innerHTML = `<header class="page-head"><div><p class="eyebrow">ACCOUNT MANAGEMENT</p><h1>Account management</h1><p>Search accounts and send a timetable or document to an individual account.</p></div></header>
    <section class="surface work-tool-card account-management-card">
      <label class="search-box"><span>⌕</span><input id="admin-search" placeholder="Search name, username, email, or ID…" autocomplete="off"></label>
      <label class="admin-level-filter">Filter by school level<select id="admin-level-filter"><option value="">All levels</option><option value="Primaire">Primaire</option><option value="CEM">CEM</option><option value="Lycée">Lycée</option></select></label>
      <label class="admin-level-filter">Filter by account type<select id="admin-role-filter"><option value="">All account types</option><option value="student">Students</option><option value="teacher">Teachers</option></select></label>
      <div id="admin-accounts" class="admin-account-results">${adminAccounts(accounts)}</div>
      <div id="admin-file-panel">${state.selectedAdmin ? adminUploadForm(state.selectedAdmin) : ""}</div>
    </section>`;
  const input = $("#admin-search");
  const levelFilter = $("#admin-level-filter");
  const roleFilter = $("#admin-role-filter");
  let filterRequest = 0;
  const filterAccounts = async () => {
    const requestId = ++filterRequest;
    try {
      const query = new URLSearchParams();
      if (input.value.trim()) query.set("q", input.value.trim());
      if (levelFilter.value) query.set("level", levelFilter.value);
      if (roleFilter.value) query.set("role", roleFilter.value);
      const result = await api(`/api/admin/accounts?${query}`);
      if (requestId !== filterRequest || state.room !== "accounts") return;
      $("#admin-accounts").innerHTML = adminAccounts(result.accounts);
    } catch (error) {
      if (requestId === filterRequest && state.room === "accounts") toast(error.message);
    }
  };
  input.addEventListener("input", filterAccounts);
  levelFilter.addEventListener("change", filterAccounts);
  roleFilter.addEventListener("change", filterAccounts);
  if (state.workTimer) clearInterval(state.workTimer);
  state.workTimer = setInterval(filterAccounts, 15000);
  if (state.selectedAdmin) {
    bindAdminProgramForm();
    if (state.selectedAdmin.role === "student") bindAdminSchoolLevelForm(state.selectedAdmin);
  }
}
async function renderAdminGroups(root) {
  const { groups } = await api("/api/admin/groups");
  root.innerHTML = `<header class="page-head"><div><p class="eyebrow">ADMIN WORKSPACE</p><h1>Group management</h1><p>Browse every group and open its conversation.</p></div></header>
    <section class="surface work-tool-card admin-groups-card">
      <div class="admin-groups-list">${groups.length ? groups.map(group => `<article class="admin-group-row">
        ${avatar({ avatar:group.image || group.name?.[0] || "G", display_name:group.name })}
        <div class="admin-group-copy"><b>${escapeHtml(group.name)}</b><small>${group.member_count} members · ${group.invited_count} pending invitations · Created by ${escapeHtml(group.created_by_name || "Unknown")}</small></div>
        <button class="primary-button" type="button" data-action="admin-open-group" data-id="${escapeHtml(group.id)}">Open group</button>
      </article>`).join("") : empty("No groups yet", "Groups created by your school community will appear here.", "✉")}</div>
    </section>`;
}
async function renderWork(root) {
  const [dashboard, codeData] = await Promise.all([
    api("/api/admin/dashboard"),
    api("/api/admin/access-codes")
  ]);
  root.innerHTML = `<header class="page-head"><div><p class="eyebrow">ADMIN WORKSPACE</p><h1>Work</h1><p>Manage registration and distribute school programs.</p><span id="work-stats-error" class="form-error" aria-live="polite"></span></div></header>
    <section class="work-metrics">
      <article class="surface work-metric"><small>Online now</small><b id="work-active-now">${dashboard.activeNow}</b><span>Updated live</span></article>
      <article class="surface work-metric"><small>Total accounts</small><b id="work-total-accounts">${dashboard.totalAccounts}</b><span>Registered users</span></article>
    </section>
    <div class="work-tools-grid">
      <section class="surface work-tool-card access-code-card"><p class="eyebrow">REGISTRATION</p><h2>Invitation codes</h2><p>Generate one-time codes for student or teacher accounts. Full codes are shown once.</p>
        <form id="access-code-form" class="edit-form">
          <label>School level<select name="schoolLevel"><option value="Primaire">Primaire</option><option value="CEM">CEM</option><option value="Lycée">Lycée</option></select></label>
          <label>Account type<select name="role"><option value="student">Student</option><option value="teacher">Teacher</option></select></label>
          <label id="access-code-year-wrap">School year<select id="access-code-year" name="schoolYear" required disabled><option value="">Loading years…</option></select></label>
          <div id="access-code-year-error" class="form-error" aria-live="polite"></div>
          <label>Number of codes<input name="count" type="number" min="1" max="50" value="1" required></label>
          <button id="access-code-submit" class="primary-button admin-send">Generate codes</button>
        </form>
        <div id="new-invite-codes" class="generated-code-list"></div>
        <h3>Recent codes</h3><div id="access-code-history">${accessCodeHistory(codeData.codes)}</div>
      </section>
      <section class="surface work-tool-card bulk-program-card"><p class="eyebrow">PROGRAM DISTRIBUTION</p><h2>Send to a school year</h2><p>Send a text message, PDF, or image to every active student in the selected year.</p>
        <form id="bulk-program-form" class="edit-form">
          <label>School level<select name="schoolLevel"><option value="Primaire">Primaire</option><option value="CEM">CEM</option><option value="Lycée">Lycée</option></select></label>
          <label>School year<select id="bulk-program-year" name="schoolYear" required disabled><option value="">Loading years…</option></select></label>
          <label>Title<input name="title" maxlength="100" required placeholder="e.g. Class timetable"></label>
          <label>Message (optional)<textarea name="content" maxlength="5000" placeholder="Write a text message…"></textarea></label>
          <label class="upload-area">Attach PDF or image (optional)<input id="bulk-program-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"></label>
          <div id="bulk-program-preview"></div>
          <div id="bulk-program-error" class="form-error" aria-live="polite"></div>
          <button id="bulk-program-submit" class="primary-button admin-send" type="submit" disabled>Send to students</button>
        </form>
        <p id="bulk-program-result" class="bulk-program-result" role="status" aria-live="polite"></p>
      </section>
    </div>`;
  await bindProgramBroadcastForm($("#bulk-program-form"), $("#bulk-program-year"), null, "bulk-program");
  $("#access-code-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await send("/api/admin/access-codes", {
        schoolLevel:form.get("schoolLevel"),
        role:form.get("role"),
        schoolYear:form.get("role") === "student" ? form.get("schoolYear") : null,
        count:Number(form.get("count"))
      });
      $("#new-invite-codes").innerHTML = result.codes.map((code) =>
        `<div class="generated-code"><code>${escapeHtml(code)}</code><button type="button" class="subtle-button" data-action="copy-invite-code" data-code="${escapeHtml(code)}">Copy</button></div>`
      ).join("");
      const history = await api("/api/admin/access-codes");
      $("#access-code-history").innerHTML = accessCodeHistory(history.codes);
      toast("Single-use invitation codes generated.");
    } catch (error) { toast(error.message); }
  });
  const accessCodeForm = $("#access-code-form");
  const accessCodeYear = $("#access-code-year");
  const accessCodeYearWrap = $("#access-code-year-wrap");
  const accessCodeYearError = $("#access-code-year-error");
  const accessCodeSubmit = $("#access-code-submit");
  let yearRequest = 0;
  const updateAccessCodeYears = async () => {
    const requestId = ++yearRequest;
    const isStudent = accessCodeForm.elements.role.value === "student";
    accessCodeYearWrap.hidden = !isStudent;
    accessCodeYear.required = isStudent;
    accessCodeYear.disabled = true;
    accessCodeSubmit.disabled = isStudent;
    accessCodeYearError.textContent = "";
    if (!isStudent) {
      accessCodeYear.innerHTML = "";
      accessCodeSubmit.disabled = false;
      return;
    }

    accessCodeYear.innerHTML = `<option value="">Loading years…</option>`;
    try {
      const schoolLevel = accessCodeForm.elements.schoolLevel.value;
      const result = await api(`/api/programs/years?level=${encodeURIComponent(schoolLevel)}`);
      if (requestId !== yearRequest) return;
      if (!Array.isArray(result.years)) throw new Error("Could not load school years. Refresh the app and try again.");
      accessCodeYear.innerHTML = result.years.length
        ? `<option value="">Choose a school year</option>${result.years.map(year => `<option value="${escapeHtml(year)}">${escapeHtml(year)}</option>`).join("")}`
        : `<option value="">No student years found</option>`;
      accessCodeYear.disabled = result.years.length === 0;
      accessCodeSubmit.disabled = result.years.length === 0;
    } catch (error) {
      if (requestId !== yearRequest) return;
      accessCodeYear.innerHTML = `<option value="">Could not load school years</option>`;
      accessCodeYearError.textContent = error.message;
    }
  };
  accessCodeForm.elements.schoolLevel.addEventListener("change", updateAccessCodeYears);
  accessCodeForm.elements.role.addEventListener("change", updateAccessCodeYears);
  updateAccessCodeYears();
  if (state.workTimer) clearInterval(state.workTimer);
  state.workTimer = setInterval(refreshWorkStats, 15000);
}
async function refreshWorkStats() {
  if (state.room !== "work" || state.user?.role !== "admin") return;
  try {
    const dashboard = await api("/api/admin/dashboard");
    $("#work-active-now").textContent = dashboard.activeNow;
    $("#work-total-accounts").textContent = dashboard.totalAccounts;
    $("#work-stats-error").textContent = "";
  } catch (error) {
    const status = $("#work-stats-error");
    if (status) status.textContent = error.message;
  }
}
function accessCodeHistory(codes) {
  if (!codes.length) return `<small class="muted">No invitation codes generated yet.</small>`;
  return codes.slice(0,8).map((code) => `<div class="code-history-row"><span><code>••••-${escapeHtml(code.code_hint)}</code><small>${escapeHtml(code.school_level)}${code.school_year ? ` · ${escapeHtml(code.school_year)}` : ""} · ${escapeHtml(code.role)}</small></span><b>${code.used_at ? "Used" : "Ready"}</b></div>`).join("");
}
function adminAccounts(accounts) {
  return accounts.map((person) => {
    const roleLabel = person.role === "teacher" ? "Teacher" : person.role === "admin" ? "Admin" : "Student";
    const schoolLevel = accountSchoolLevel(person);
    return `<button type="button" class="admin-account ${String(state.selectedAdmin?.id) === String(person.id) ? "selected" : ""}" data-action="select-student" data-id="${escapeHtml(person.id)}">
    <span class="admin-account-field admin-account-email">${avatar({ username: person.username, avatar: person.avatar }, `admin-account-avatar ${person.hasStory ? "has-story" : ""}`)}<span><small>${escapeHtml(roleLabel)} · ${escapeHtml(schoolLevel)}</small><b>${escapeHtml(person.email)}</b></span></span>
    <span class="admin-account-field"><small>Username</small><b>${escapeHtml(person.username)}</b></span>
    <span class="admin-account-field"><small>Account ID</small><b>${escapeHtml(person.id)}</b></span>
    <span class="admin-account-presence ${person.online ? "online" : "offline"}"><i aria-hidden="true"></i>${person.online ? "Online" : "Offline"}</span>
  </button>`;
  }).join("") || `<small class="muted">No accounts match.</small>`;
}
function accountSchoolLevel(person) {
  if (person.role === "admin") return "All school levels";
  const className = person.className && person.className !== "Non défini" ? person.className : "";
  return [person.schoolLevel, className].filter(Boolean).join(" · ") || "No level";
}
function adminUploadForm(person) {
  const roleLabel = person.role === "teacher" ? "Teacher" : person.role === "admin" ? "Admin" : "Student";
  const schoolLevelForm = person.role === "student" ? adminSchoolLevelForm(person) : "";
  return `<form id="program-form" class="edit-form"><p style="font-size:10px;color:#79859a;margin:13px 0 0">Sending to <b>${escapeHtml(person.username)}</b> · ${escapeHtml(roleLabel)} · ${escapeHtml(accountSchoolLevel(person))}</p>
    <label>Document title<input name="title" placeholder="e.g. Weekly timetable" required maxlength="100"></label>
    <label class="upload-area">Choose PDF or image<input id="program-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required></label>
    <div id="program-preview"></div><button class="primary-button admin-send" type="submit">Send to Program Room</button></form>${schoolLevelForm}`;
}
function adminSchoolLevelForm(person) {
  const levels = ["Primaire", "CEM", "Lycée"];
  const schoolLevelOptions = `<option value="">Choose a school level</option>${levels.map(level =>
    `<option value="${level}" ${person.schoolLevel === level ? "selected" : ""}>${level}</option>`
  ).join("")}`;
  return `<form id="admin-school-level-form" class="edit-form admin-level-edit-form">
    <h3>Change student level</h3>
    <label>School level<select name="schoolLevel" required>${schoolLevelOptions}</select></label>
    <label>School year<select id="admin-school-year" name="schoolYear" required disabled><option value="">Choose a school level</option></select></label>
    <div id="admin-school-level-error" class="form-error" aria-live="polite"></div>
    <button id="admin-school-level-submit" class="primary-button admin-send" type="submit" disabled>Update level</button>
  </form>`;
}
function bindAdminSchoolLevelForm(person) {
  const form = $("#admin-school-level-form");
  if (!form) return;
  const levelSelect = form.elements.schoolLevel;
  const yearSelect = $("#admin-school-year");
  const errorElement = $("#admin-school-level-error");
  const submitButton = $("#admin-school-level-submit");
  let yearRequest = 0;
  const loadYears = async (preferredYear = "") => {
    const requestId = ++yearRequest;
    const schoolLevel = levelSelect.value;
    errorElement.textContent = "";
    yearSelect.disabled = true;
    submitButton.disabled = true;
    if (!schoolLevel) {
      yearSelect.innerHTML = `<option value="">Choose a school level</option>`;
      return;
    }

    yearSelect.innerHTML = `<option value="">Loading years…</option>`;
    try {
      const result = await api(`/api/programs/years?level=${encodeURIComponent(schoolLevel)}`);
      if (requestId !== yearRequest) return;
      if (!Array.isArray(result.years)) throw new Error("Could not load school years. Refresh the app and try again.");
      yearSelect.innerHTML = `<option value="">Choose a school year</option>${result.years.map(year =>
        `<option value="${escapeHtml(year)}">${escapeHtml(year)}</option>`
      ).join("")}`;
      if (result.years.includes(preferredYear)) yearSelect.value = preferredYear;
      yearSelect.disabled = result.years.length === 0;
      submitButton.disabled = result.years.length === 0;
    } catch (error) {
      if (requestId !== yearRequest) return;
      yearSelect.innerHTML = `<option value="">Could not load school years</option>`;
      errorElement.textContent = error.message;
    }
  };
  levelSelect.addEventListener("change", () => loadYears());
  form.addEventListener("submit", async event => {
    event.preventDefault();
    errorElement.textContent = "";
    try {
      await send(`/api/admin/accounts/${encodeURIComponent(person.id)}/school-level`, {
        schoolLevel:levelSelect.value,
        schoolYear:yearSelect.value
      });
      toast("Student level updated.");
      await renderRoom();
    } catch (error) {
      errorElement.textContent = error.message;
    }
  });
  loadYears(person.schoolYear || person.className);
}
function bindAdminProgramForm() {
  const fileInput = $("#program-file"), formElement = $("#program-form");
  if (!fileInput || !formElement) return;
  fileInput.addEventListener("change", (event) => selectProgramFile(event.target.files[0]));
  formElement.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      if (!state.draftProgram || !state.selectedAdmin) throw new Error("Choose an account and preview a PDF or image first.");
      const form = new FormData(event.currentTarget);
      await send("/api/programs", {
        recipientId:state.selectedAdmin.id,
        title:form.get("title"),
        file:state.draftProgram.data,
        fileName:state.draftProgram.name
      });
      state.draftProgram = null;
      state.selectedAdmin = null;
      toast("Document delivered to the selected account’s Program Room.");
      await renderRoom();
    } catch (error) { toast(error.message); }
  });
}
async function renderSettings(root) {
  root.innerHTML = `<header class="settings-page-hero">
      <span class="settings-hero-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"/><path d="M12 2.8v2m0 14.4v2m9.2-9.2h-2M4.8 12h-2m15.7-6.5-1.4 1.4M6.9 17.1l-1.4 1.4m13.6 0-1.4-1.4M6.9 6.9 5.5 5.5"/></svg></span>
      <div><p class="eyebrow">ACCOUNT</p><h1>Settings</h1><p>Manage your profile, sign-in details, and session.</p></div>
    </header>
    <div class="settings-layout">
      <section class="surface settings-card settings-preferences">
        <div class="settings-section-heading"><span class="settings-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10m-7 6h4"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></svg></span><div><h2>App preferences</h2><p>Use dark colors across the app.</p></div></div>
        <div class="settings-preference-controls">
          <label>Language<select id="app-language" name="language">
            <option value="en" ${state.language === "en" ? "selected" : ""}>English</option>
            <option value="fr" ${state.language === "fr" ? "selected" : ""}>Français</option>
            <option value="ar" ${state.language === "ar" ? "selected" : ""}>العربية</option>
          </select></label>
          <label class="settings-privacy"><input id="app-dark-mode" type="checkbox" ${state.theme === "dark" ? "checked" : ""}> Dark appearance</label>
        </div>
      </section>
      <section class="surface settings-card settings-accordion">
        <h2><button class="settings-accordion-toggle" type="button" aria-expanded="false" aria-controls="settings-groups-panel"><span class="settings-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4"/></svg></span><span class="settings-accordion-title">Groups</span></button></h2>
        <div id="settings-groups-panel" class="settings-accordion-panel" hidden>
          <p>View and manage your groups, or invite people to a new one.</p>
          <div class="settings-group-actions"><button class="primary-button" data-action="show-my-groups">My groups</button><button class="primary-button" data-action="create-group">New group</button></div>
        </div>
      </section>
      <section class="surface settings-card settings-accordion">
        <h2><button class="settings-accordion-toggle" type="button" aria-expanded="false" aria-controls="settings-profile-panel"><span class="settings-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><span class="settings-accordion-title">Profile information</span></button></h2>
        <div id="settings-profile-panel" class="settings-accordion-panel" hidden><form id="settings-profile-form" class="edit-form">
          <label>Display name<input name="displayName" maxlength="60" required value="${escapeHtml(state.user.displayName)}"></label>
          <label>Username<input name="username" maxlength="24" required value="${escapeHtml(state.user.username)}"></label>
          <label>Biography<textarea name="bio" maxlength="300">${escapeHtml(state.user.bio)}</textarea></label>
          <label>Class or school year<input name="className" maxlength="50" value="${escapeHtml(state.user.className)}"></label>
          <label>Profile picture<input name="avatar" type="file" accept="image/jpeg,image/png,image/webp"><small>JPEG, PNG, or WebP; automatically resized.</small></label>
          <label>Cover image<input name="cover" type="file" accept="image/jpeg,image/png,image/webp"><small>JPEG, PNG, or WebP; automatically resized.</small></label>
          <label class="settings-privacy"><input name="private" type="checkbox" ${state.user.private ? "checked" : ""}> Keep my profile private</label>
          <div id="settings-profile-error" class="form-error" aria-live="polite"></div>
          <button class="primary-button" type="submit">Save profile</button>
        </form></div>
      </section>
      <section class="surface settings-card settings-accordion">
        <h2><button class="settings-accordion-toggle" type="button" aria-expanded="false" aria-controls="settings-email-panel"><span class="settings-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span><span class="settings-accordion-title">Change email</span></button></h2>
        <div id="settings-email-panel" class="settings-accordion-panel" hidden><form id="account-email-form" class="edit-form">
          <label>Current email<input type="email" value="${escapeHtml(state.user.email)}" disabled></label>
          <label>New email<input name="email" type="email" maxlength="254" autocomplete="email" required></label>
          <label>Confirm with current password<input name="currentPassword" type="password" autocomplete="current-password" required></label>
          <div id="account-email-error" class="form-error" aria-live="polite"></div>
          <button class="primary-button" type="submit">Update email</button>
        </form></div>
      </section>
      <section class="surface settings-card settings-accordion">
        <h2><button class="settings-accordion-toggle" type="button" aria-expanded="false" aria-controls="settings-password-panel"><span class="settings-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></span><span class="settings-accordion-title">Change password</span></button></h2>
        <div id="settings-password-panel" class="settings-accordion-panel" hidden><form id="account-password-form" class="edit-form">
          <label>Current password<input name="currentPassword" type="password" autocomplete="current-password" required></label>
          <label>New password<input name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>
          <label>Confirm new password<input name="confirmPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>
          <div id="account-password-error" class="form-error" aria-live="polite"></div>
          <button class="primary-button" type="submit">Update password</button>
        </form></div>
      </section>
      <section class="surface settings-card settings-accordion settings-session-card">
        <h2><button class="settings-accordion-toggle" type="button" aria-expanded="false" aria-controls="settings-signout-panel"><span class="settings-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5M15 12H3M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg></span><span class="settings-accordion-title">Sign out</span></button></h2>
        <div id="settings-signout-panel" class="settings-accordion-panel" hidden><p>End your K.SELMA session on this device.</p><button class="subtle-button settings-logout" data-action="logout">Log out</button></div>
      </section>
    </div>`;
  window.enhancePasswordInputs(root);
  $("#app-language").addEventListener("change", event => {
    setLanguage(event.currentTarget.value);
    renderRoom();
  });
  $("#app-dark-mode").addEventListener("change", event => setTheme(event.currentTarget.checked ? "dark" : "light"));
  $$(".settings-accordion-toggle", root).forEach(button => {
    button.addEventListener("click", () => {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      const expanded = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(expanded));
      panel.hidden = !expanded;
    });
  });
  $("#settings-profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const error = $("#settings-profile-error");
    error.textContent = "";
    try {
      const avatarFile = form.get("avatar"), coverFile = form.get("cover");
      const data = {
        displayName:form.get("displayName"),
        username:form.get("username"),
        bio:form.get("bio"),
        className:form.get("className"),
        private:form.get("private") === "on"
      };
      if (avatarFile.size) data.avatar = await prepareProfileImage(avatarFile);
      if (coverFile.size) data.cover = await prepareProfileImage(coverFile);
      const result = await api("/api/profile", { method:"PUT", body:JSON.stringify(data) });
      state.user = result.user;
      await renderRoom();
      toast("Profile settings saved.");
    } catch (requestError) { error.textContent = requestError.message; }
  });
  $("#account-email-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const error = $("#account-email-error");
    error.textContent = "";
    try {
      const result = await send("/api/account/email", {
        email:String(form.get("email") || "").trim(),
        currentPassword:String(form.get("currentPassword") || "")
      });
      state.user = result.user;
      await renderRoom();
      toast("Email address updated.");
    } catch (requestError) { error.textContent = requestError.message; }
  });
  $("#account-password-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("currentPassword") || "");
    const newPassword = String(form.get("newPassword") || "");
    const error = $("#account-password-error");
    error.textContent = "";
    if (newPassword !== form.get("confirmPassword")) {
      error.textContent = "The new passwords do not match.";
      return;
    }
    try {
      const result = await send("/api/account/password", { currentPassword, newPassword });
      state.user = result.user;
      await renderRoom();
      toast("Your password has been updated.");
    } catch (requestError) { error.textContent = requestError.message; }
  });
}
async function renderMessages(root) {
  root.classList.add("messages-room");
  const { conversations, invitations = [] } = await api("/api/conversations");
  root.innerHTML = `<div id="messages-layout" class="messages-layout ${state.activeConversation ? "has-selection" : ""}">
    <aside class="conversation-sidebar">
      ${invitations.length ? `<section class="group-invitations"><h3>Group invitations</h3>${invitations.map((invite) => `<article class="group-invite">${avatar({ avatar:invite.image || invite.name?.[0] || "G", display_name:invite.name })}<div class="group-invite-copy"><b>${escapeHtml(invite.name)}</b><small>Invited by ${escapeHtml(invite.invited_by)}</small><div class="group-invite-actions"><button class="subtle-button" data-action="decline-group" data-id="${escapeHtml(invite.id)}">Decline</button><button class="primary-button" data-action="accept-group" data-id="${escapeHtml(invite.id)}">Join</button></div></div></article>`).join("")}</section>` : ""}
      <div id="conversation-list" class="conversation-list">${conversationRows(conversations)}</div>
    </aside>
    <section class="conversation-pane" id="conversation-pane"></section></div>`;
  if (state.activeConversation) await openConversation(state.activeConversation);
}
function conversationRows(conversations) {
  if (!conversations.length) return `<div style="padding:18px">${empty("No conversations yet", "Start one from an account in Explore.", "✉")}</div>`;
  return conversations.map((item) => `<button class="conversation-row ${String(state.activeConversation) === String(item.id) ? "selected" : ""}" data-action="select-conversation" data-id="${escapeHtml(item.id)}" data-other="${escapeHtml(item.other_id || "")}">${avatar({ id:item.type === "group" ? "" : item.other_id, username:item.username, display_name:item.display_name, avatar:item.avatar })}<span class="con-meta"><b>${escapeHtml(item.display_name)}</b><small>${escapeHtml(item.last_message || (item.type === "group" ? `${item.member_count} members` : "Say hello 👋"))}</small></span><span class="conversation-time">${dateLabel(item.last_time)}</span></button>`).join("");
}
async function openGroupComposer() {
  const { users } = await api("/api/explore");
  const inviteCandidates = users.filter(person => String(person.id) !== String(state.user.id));
  showModal("Create a group", `<form id="create-group-form" class="edit-form">
    <label>Group name<input name="name" maxlength="50" required placeholder="Name your group"></label>
    <label>Group photo<input id="group-image" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <div id="group-image-preview"></div>
    <fieldset class="group-member-picker"><legend>Invite people</legend>${inviteCandidates.length ? inviteCandidates.map(person => `<label class="group-member-option"><input type="checkbox" name="memberIds" value="${escapeHtml(person.id)}">${avatar(person)}<span><b>${escapeHtml(person.displayName)}</b><small>@${escapeHtml(person.username)}</small></span></label>`).join("") : `<p class="muted">No other active accounts are available.</p>`}</fieldset>
    <div id="create-group-error" class="form-error" aria-live="polite"></div>
    <button class="primary-button" type="submit">Create group and invite</button>
  </form>`, `<button class="subtle-button" data-action="close-modal">Cancel</button>`);
  const form = $("#create-group-form");
  const imageInput = $("#group-image");
  let imageData = "";
  imageInput.addEventListener("change", async () => {
    const file = imageInput.files[0];
    imageData = "";
    $("#group-image-preview").innerHTML = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      imageInput.value = "";
      $("#create-group-error").textContent = "Choose a JPEG, PNG, or WebP image smaller than 5 MB.";
      return;
    }
    try {
      imageData = await readFile(file);
      $("#group-image-preview").innerHTML = `<img class="group-image-preview" src="${imageData}" alt="Group photo preview">`;
      $("#create-group-error").textContent = "";
    } catch (error) {
      $("#create-group-error").textContent = error.message;
    }
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const errorElement = $("#create-group-error");
    errorElement.textContent = "";
    const memberIds = $$('input[name="memberIds"]:checked', form).map(input => input.value);
    if (!memberIds.length) {
      errorElement.textContent = "Choose at least one person to invite.";
      return;
    }
    try {
      const result = await send("/api/groups", { name:form.elements.name.value, image:imageData || null, memberIds });
      closeModal();
      state.activeConversation = result.conversationId;
      await renderRoom();
      toast("Group created and invitations sent.");
    } catch (error) { errorElement.textContent = error.message; }
  });
}
async function showMyGroups() {
  const { groups } = await api("/api/groups/mine");
  const content = groups.length
    ? `<div class="my-groups-list">${groups.map(group => `<article class="my-group-row">${avatar({ avatar:group.image || group.name[0] || "G", display_name:group.name })}<div class="my-group-copy"><b>${escapeHtml(group.name)}</b><small>${group.members.length} members · ${group.invited.length} pending invitations</small></div><button class="subtle-button" data-action="manage-group" data-id="${escapeHtml(group.id)}">Manage</button></article>`).join("")}</div>`
    : empty("No groups yet", "Create a group to bring people together.", "✉");
  showModal("My groups", content, `<button class="subtle-button" data-action="close-modal">Close</button><button class="primary-button" data-action="create-group">Create group</button>`);
}
async function manageGroup(id) {
  const [{ group }, { users }] = await Promise.all([
    api(`/api/groups/${encodeURIComponent(id)}`),
    api("/api/explore")
  ]);
  const excludedIds = new Set([String(state.user.id), ...group.members.map(member => String(member.id)), ...group.invited.map(member => String(member.id))]);
  const candidates = users.filter(person => !excludedIds.has(String(person.id)));
  showModal(`Manage ${group.name}`, `<form id="manage-group-form" class="edit-form">
    <label>Group name<input name="name" maxlength="50" required value="${escapeHtml(group.name)}"></label>
    <label>Group photo<input id="manage-group-image" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <div id="manage-group-image-preview">${group.image ? `<img class="group-image-preview" src="${escapeHtml(group.image)}" alt="Current group photo">` : ""}</div>
    <div class="group-roster"><h3>Members</h3>${group.members.map(member => `<span>${escapeHtml(member.name)}</span>`).join("")}</div>
    ${group.invited.length ? `<div class="group-roster"><h3>Pending invitations</h3>${group.invited.map(member => `<span>${escapeHtml(member.name)}</span>`).join("")}</div>` : ""}
    ${candidates.length ? `<fieldset class="group-member-picker"><legend>Invite more people</legend>${candidates.map(person => `<label class="group-member-option"><input type="checkbox" name="memberIds" value="${escapeHtml(person.id)}">${avatar(person)}<span><b>${escapeHtml(person.displayName)}</b><small>@${escapeHtml(person.username)}</small></span></label>`).join("")}</fieldset>` : `<p class="muted">No other accounts are available to invite.</p>`}
    <div id="manage-group-error" class="form-error" aria-live="polite"></div>
    <button class="primary-button" type="submit">Save changes and invite selected</button>
  </form>`, `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="subtle-button delete-group-button" data-action="delete-group" data-id="${escapeHtml(group.id)}">Delete group</button>`);
  const form = $("#manage-group-form");
  const imageInput = $("#manage-group-image");
  let imageData;
  imageInput.addEventListener("change", async () => {
    const file = imageInput.files[0];
    if (!file) return;
    const errorElement = $("#manage-group-error");
    errorElement.textContent = "";
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      imageInput.value = "";
      errorElement.textContent = "Choose a JPEG, PNG, or WebP image smaller than 5 MB.";
      return;
    }
    try {
      imageData = await readFile(file);
      $("#manage-group-image-preview").innerHTML = `<img class="group-image-preview" src="${imageData}" alt="New group photo preview">`;
    } catch (error) { errorElement.textContent = error.message; }
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const errorElement = $("#manage-group-error");
    errorElement.textContent = "";
    try {
      const updates = { name:form.elements.name.value };
      if (imageData !== undefined) updates.image = imageData;
      await api(`/api/groups/${encodeURIComponent(id)}`, { method:"PUT", body:JSON.stringify(updates) });
      const memberIds = $$('input[name="memberIds"]:checked', form).map(input => input.value);
      if (memberIds.length) await send(`/api/groups/${encodeURIComponent(id)}/invitations`, { memberIds });
      closeModal();
      await renderRoom();
      toast(memberIds.length ? "Group updated and invitations sent." : "Group updated.");
    } catch (error) { errorElement.textContent = error.message; }
  });
}
async function openConversation(id, otherId) {
  state.activeConversation = String(id);
  $("#app").classList.add("messages-chat-active");
  const [messageData, conversationData] = await Promise.all([api(`/api/conversations/${id}/messages`), api("/api/conversations")]);
  const other = conversationData.conversations.find((item) => String(item.id) === String(id));
  const pane = $("#conversation-pane");
  $("#messages-layout").classList.add("has-selection");
  $("#conversation-list").innerHTML = conversationRows(conversationData.conversations);
  if (!other) {
    pane.innerHTML = `<div class="chat-empty"><span><b>Conversation unavailable</b>Choose a conversation from your list.</span></div>`;
    return;
  }
  const isGroup = other.type === "group";
  pane.innerHTML = `<header class="conversation-toolbar"><button class="mobile-back" data-action="back-conversations" aria-label="Back to conversations">‹</button>${avatar({ id:isGroup ? "" : other.other_id, username:other.username, display_name:other.display_name, avatar:other.avatar },"message-avatar")}<span class="conversation-recipient"><b ${isGroup ? "" : `data-profile="${other.other_id}"`}>${escapeHtml(other.display_name)}</b><small>${isGroup ? `${other.member_count} members` : `@${escapeHtml(other.username)}`}</small></span>${isGroup ? "" : `<button class="subtle-button" style="margin-left:auto" data-action="open-profile" data-id="${other.other_id}">Profile</button>`}</header>
    <div id="message-history" class="message-history">${messageData.messages.length ? messageData.messages.map(message => messageMarkup(message, isGroup)).join("") : `<div class="chat-empty"><span><b>Say hello 👋</b>Your conversation starts here.</span></div>`}</div>
    <div id="message-attachment-preview" class="message-attachment-preview"></div>
    <form id="message-form" class="message-compose"><button class="attach-button message-file-button" type="button" data-action="select-message-file" aria-label="Attach a file" title="Attach a file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><input id="message-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,text/csv,video/mp4,.pdf,.txt,.csv,.mp4" hidden><input class="message-text-input" name="text" placeholder="Write a message…" maxlength="2000" autocomplete="off"><button type="submit">Send</button></form>`;
  const history = $("#message-history"); history.scrollTop = history.scrollHeight;
  $("#message-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text") || "").trim();
    const attachment = state.messageAttachment;
    if (!text && !attachment) {
      toast("Write a message or attach a file first.");
      return;
    }
    try {
      await send(`/api/conversations/${id}/messages`, {
        text,
        attachment: attachment ? { data:attachment.dataUrl, name:attachment.name } : null
      });
      state.messageAttachment = null;
      await openConversation(id);
    }
    catch (error) { toast(error.message); }
  });
  $("#message-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      event.target.value = "";
      toast("Choose an image, PDF, TXT, CSV, or MP4 file smaller than 12 MB.");
      return;
    }
    const extension = file.name.split(".").pop().toLowerCase();
    if (!["jpg", "jpeg", "png", "webp", "pdf", "txt", "csv", "mp4"].includes(extension)) {
      event.target.value = "";
      toast("Choose an image, PDF, TXT, CSV, or MP4 file smaller than 12 MB.");
      return;
    }
    try {
      const data = await readFile(file);
      state.messageAttachment = { dataUrl:normalizeDocumentDataUrl(file, data), name:file.name };
      $("#message-attachment-preview").innerHTML = `<div class="attachment-chip"><span>📎 ${escapeHtml(file.name)}</span><button type="button" data-action="remove-message-file" aria-label="Remove attachment">×</button></div>`;
    } catch (error) { toast(error.message); }
  });
  if (state.poll) clearInterval(state.poll);
  state.poll = setInterval(async () => {
    if (state.room !== "messages" || String(state.activeConversation) !== String(id)) return;
    try {
      const current = await api(`/api/conversations/${id}/messages`);
      const latest = $("#message-history");
      if (latest && current.messages.length !== messageData.messages.length) await openConversation(id);
    } catch { /* The conversation view remains available while the connection recovers. */ }
  }, 4000);
}
function messageMarkup(message, isGroup = false) {
  const fileUrl = `/api/conversations/${encodeURIComponent(message.conversation_id)}/messages/${encodeURIComponent(message.id)}/file`;
  const fileLink = message.file_name
    ? `<a class="message-attachment" href="${fileUrl}" download="${escapeHtml(message.file_name)}">⬇ ${escapeHtml(message.file_name)}</a>`
    : "";
  const sender = isGroup ? `<b class="message-sender">${message.sender_id === state.user.id ? "You" : escapeHtml(message.sender_name || "Member")}</b>` : "";
  const preview = message.file_mime?.startsWith("image/")
    ? `<img src="${fileUrl}?inline=1" alt="${escapeHtml(message.file_name || "Message image")}">`
    : message.file_mime === "video/mp4" ? `<video src="${fileUrl}?inline=1" controls preload="metadata"></video>` : "";
  return `<div class="message-bubble ${message.sender_id === state.user.id ? "mine" : ""}">${sender}${message.text ? escapeHtml(message.text) : ""}${message.image_data ? `<img src="${message.image_data}" alt="Message attachment">` : preview}${fileLink}<small>${dateLabel(message.created_at)}${message.sender_id === state.user.id ? " · Sent" : ""}</small></div>`;
}
async function renderNotifications(root) {
  const { notifications } = await api("/api/notifications");
  await send("/api/notifications/read", {});
  root.innerHTML = `${pageHead("Notifications", "The moments and messages you might have missed.", notifications.some((item) => !item.is_read) ? `<button class="subtle-button" data-action="mark-read">Mark all read</button>` : "")}
    <div class="notification-list">${notifications.length ? notifications.map((item) => `<article class="notification-row ${item.is_read ? "" : "unread"}" data-action="open-notification" data-type="${item.type}" data-ref="${item.reference_id || ""}">${avatar({ username:item.username,display_name:item.display_name,avatar:item.avatar })}<div class="notification-copy"><b>${escapeHtml(item.display_name || "K.SELMA")}</b> ${escapeHtml(item.body)}<small>${dateLabel(item.created_at)}</small></div>${item.is_read ? "" : `<i class="unread-mark"></i>`}</article>`).join("") : empty("All caught up", "New school updates will show up here.", "♧")}</div>`;
}
async function renderProfile(root, id) {
  const { profile, posts } = await api(`/api/profiles/${id}`);
  const isSelf = profile.id === state.user.id;
  const postCards = posts.map((post) => ({ ...post, username:profile.username, display_name:profile.displayName, avatar:profile.avatar, user_id:profile.id, comment_count:0 })).map((post) => postMarkup(post)).join("");
  root.innerHTML = `${pageHead(isSelf ? "Your profile" : "Profile", "A little snapshot of a K.SELMA community member.")}
    <section class="profile-posts"><div class="profile-cover" style="${profile.cover ? `background-image:url('${escapeHtml(profile.cover)}')` : ""}"></div>
    <div class="profile-summary"><div class="profile-avatar">${profile.avatar?.startsWith("data:") ? `<img src="${escapeHtml(profile.avatar)}" alt="">` : escapeHtml(profile.avatar || profile.displayName?.[0] || "?")}</div><div class="profile-meta"><h1>${escapeHtml(profile.displayName)}</h1><small>@${escapeHtml(profile.username)} · ${escapeHtml(profile.schoolLevel)}${profile.className ? ` · ${escapeHtml(profile.className)}` : ""}</small></div>${isSelf ? `<button type="button" class="subtle-button profile-settings-button" data-room="settings" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8Z"/></svg><span>Settings</span></button>` : `<button class="subtle-button" data-action="message-user" data-id="${escapeHtml(profile.id)}">Message</button>`}</div>
    <p class="profile-bio">${escapeHtml(profile.bio || "A member of the K.SELMA community.")}</p><div class="profile-stats"><div><b>${posts.length}</b><span>Posts & reposts</span></div><div><b>${escapeHtml(profile.schoolLevel)}</b><span>School level</span></div><div><b>${escapeHtml(profile.className || "—")}</b><span>Class</span></div></div>
    <div class="section-tabs"><button class="active">Posts & reposts</button><button>About</button></div>    ${postCards || empty("Nothing posted yet", "When they share with the community, it will appear here.", "▤")}</section>`;
}
function showModal(title, content, actions = "", options = {}) {
  const dismissible = options.dismissible !== false;
  $("#modal-root").innerHTML = `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><div class="modal-head"><h2>${escapeHtml(title)}</h2>${dismissible ? `<button class="modal-close" data-action="close-modal" aria-label="Close">×</button>` : ""}</div>${content}${actions ? `<div class="modal-actions">${actions}</div>` : ""}</section></div>`;
  const backdrop = $(".modal-backdrop", $("#modal-root"));
  if (dismissible) backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeModal();
  });
}
function closeModal() { $("#modal-root").innerHTML = ""; }
function showPasswordChangeDialog() {
  showModal("Choose a new password", `<p class="muted" style="font-size:11px;line-height:1.6">Your administrator gave you a one-time temporary password. Create a new password to continue.</p><form id="password-change-form" class="edit-form"><label>New password<input name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label><label>Confirm new password<input name="confirmPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label><div id="password-change-error" class="form-error" aria-live="polite"></div><button class="primary-button" style="width:100%">Save new password</button></form>`, `<button class="subtle-button" type="button" data-action="force-logout">Sign out</button>`, {dismissible:false});
  window.enhancePasswordInputs($("#password-change-form"));
  $("#password-change-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword") || "");
    const error = $("#password-change-error");
    if (newPassword !== form.get("confirmPassword")) {
      error.textContent = "The passwords do not match.";
      return;
    }
    try {
      const result = await send("/api/account/password",{newPassword});
      state.user = result.user;
      startPresenceHeartbeat();
      closeModal();
      await renderRoom();
      toast("Your password has been updated.");
    } catch (requestError) { error.textContent = requestError.message; }
  });
}
async function completeLogout() {
  await api("/api/logout",{ method:"POST" });
  if (state.presenceTimer) clearInterval(state.presenceTimer);
  if (state.workTimer) clearInterval(state.workTimer);
  state.presenceTimer = null;
  state.workTimer = null;
  closeModal(); state.user = null; state.activeConversation = null;
  $("#app").classList.add("hidden");
  $("#school-site-frame").classList.remove("hidden");
  $("#school-site-frame").contentWindow.postMessage({type:"kselma-logout-complete"},location.origin);
  $("#login-screen").classList.add("hidden");
}
async function beginMessage(id) {
  try {
    const result = await send("/api/conversations", { userId:id });
    state.activeConversation = result.conversationId;
    setRoom("messages");
  } catch (error) { toast(error.message); }
}
async function viewStory(id) {
  const { stories } = await api("/api/stories");
  const story = stories.find((item) => String(item.id) === String(id)); if (!story) return;
  const media = story.media_type.startsWith("video/") ? `<video class="preview-media" src="${story.media_data}" controls autoplay></video>` : `<img class="preview-media" src="${story.media_data}" alt="Story">`;
  showModal(`@${story.username} · story`, `${media}<p class="muted" style="font-size:11px">${escapeHtml(story.caption || "")}</p><small class="muted">Expires ${new Date(story.expires_at).toLocaleString()}</small>`);
}
function selectProgramFile(file) {
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) { toast("Choose a file smaller than 8 MB."); return; }
  readFile(file).then((data) => {
    state.draftProgram = { data, name:file.name };
    $("#program-preview").innerHTML = `<p style="font-size:10px;color:#758199">Preview · ${escapeHtml(file.name)}</p>${file.type.startsWith("image/") ? `<img class="preview-media" src="${data}" alt="Program preview">` : `<div class="pdf-preview" style="height:90px"><span>PDF</span><b>${escapeHtml(file.name)}</b></div>`}`;
  }).catch((error) => toast(error.message));
}
function openStoryComposer() {
  showModal("Share a story", `<form id="story-form" class="edit-form"><label>Add a photo or short video<input name="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required></label><div id="story-preview"></div><label>Caption<input name="caption" maxlength="180" placeholder="Add a little note…"></label><p class="muted" style="font-size:10px">Stories are visible to your school level and expire after 24 hours.</p><button class="primary-button" style="width:100%">Share story</button></form>`);
  $("#story-form [name=media]").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      event.target.value = "";
      toast("Choose a story file smaller than 8 MB.");
      return;
    }
    const data = await readFile(file);
    $("#story-preview").innerHTML = file.type.startsWith("video/")
      ? `<video class="preview-media" src="${data}" controls></video>`
      : `<img class="preview-media" src="${data}" alt="Story preview">`;
  });
  $("#story-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const form = new FormData(event.currentTarget), file = form.get("media");
      await send("/api/stories", { media:await readFile(file), caption:form.get("caption") });
      closeModal();
      toast("Your story is live for 24 hours.");
      if (state.room === "home") await renderRoom();
    } catch (error) { toast(error.message); }
  });
}
document.addEventListener("click", async (event) => {
  const roomButton = event.target.closest("[data-room]");
  if (roomButton) { setRoom(roomButton.dataset.room); return; }
  const actionElement = event.target.closest("[data-action]");
  if (!actionElement) {
    const profileLink = event.target.closest("[data-profile]");
    if (profileLink) { state.profileId = profileLink.dataset.profile; setRoom("profile"); }
    return;
  }
  const action = actionElement.dataset.action, id = actionElement.dataset.id;
  try {
    if (action === "program-sender-filter") {
      if (!["admin", "teacher"].includes(actionElement.dataset.sender)) throw new Error("Choose a valid sender filter.");
      state.programSender = actionElement.dataset.sender;
      await renderRoom();
    }
    if (action === "toggle-teacher-file-form") {
      if (state.user?.role !== "teacher") throw new Error("Only teachers can manage their teaching files.");
      const panel = $("#teacher-file-form-panel");
      if (!panel) throw new Error("The file upload form is unavailable.");
      const expanded = panel.classList.contains("hidden");
      panel.classList.toggle("hidden", !expanded);
      actionElement.setAttribute("aria-expanded", String(expanded));
      actionElement.querySelector(".teacher-library-add-icon").textContent = expanded ? "−" : "+";
      if (expanded) $("#teacher-file-title").focus();
    }
    if (action === "new-post") {
      showModal("Create something", `<p class="muted">Share a moment with your school community.</p>`, `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="subtle-button" data-action="choose-create-post">Create post</button><button class="primary-button" data-action="choose-create-story">Add story</button>`);
    }
    if (action === "choose-create-post") {
      closeModal();
      if (state.room !== "home") await setRoom("home");
      openPostComposer();
    }
    if (action === "choose-create-story" || action === "new-story") { closeModal(); openStoryComposer(); }
    if (action === "view-story") await viewStory(id);
    if (action === "like") { await send(`/api/posts/${actionElement.closest("[data-post]").dataset.post}/like`,{}); await renderRoom(); }
    if (action === "post-options") {
      const postCard = actionElement.closest("[data-post]");
      showModal("Repost options", `<p class="muted" style="font-size:11px;line-height:1.6">Remove this repost from your feed?</p>`, `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="primary-button" data-action="delete-repost" data-id="${escapeHtml(postCard.dataset.post)}" style="background:#b84b54">Remove repost</button>`);
    }
    if (action === "delete-repost") {
      await api(`/api/posts/${encodeURIComponent(id)}`, { method:"DELETE" });
      closeModal();
      await renderRoom();
      toast("Repost removed.");
    }
    if (action === "comment-focus") {
      const postCard = actionElement.closest(".post-card");
      const postId = String(postCard.dataset.post);
      const shouldOpen = !state.openComments.has(postId);
      if (shouldOpen) state.openComments.add(postId);
      else state.openComments.delete(postId);
      postCard.querySelector(".comments")?.classList.toggle("hidden", !shouldOpen);
      postCard.querySelector(".comment-entry").classList.toggle("hidden", !shouldOpen);
      actionElement.setAttribute("aria-expanded", String(shouldOpen));
      if (shouldOpen) postCard.querySelector("[name=comment]").focus();
    }
    if (action === "repost") { await send(`/api/posts/${actionElement.closest("[data-post]").dataset.post}/repost`,{}); toast("Reposted to your feed."); await renderRoom(); }
    if (action === "share") {
      const url = `${location.origin}/#post-${actionElement.closest("[data-post]").dataset.post}`;
      if (navigator.share) await navigator.share({ title:"K.SELMA post", url });
      else { await navigator.clipboard.writeText(url); toast("Post link copied."); }
    }
    if (action === "open-profile") { state.profileId = id; setRoom("profile"); }
    if (action === "message-user") await beginMessage(id);
    if (action === "select-conversation") await openConversation(id, actionElement.dataset.other);
    if (action === "admin-open-group") {
      if (state.user?.role !== "admin") throw new Error("Only administrators can open every group.");
      state.activeConversation = String(id);
      await setRoom("messages");
    }
    if (action === "back-conversations") { state.activeConversation = null; await renderRoom(); }
    if (action === "back-to-home") { state.activeConversation = null; state.messageAttachment = null; await setRoom("messages"); }
    if (action === "create-group") await openGroupComposer();
    if (action === "show-my-groups") await showMyGroups();
    if (action === "manage-group") await manageGroup(id);
    if (action === "delete-group") {
      showModal("Delete this group?", `<p class="muted">This permanently deletes the group, its invitations, and all its messages for everyone.</p>`, `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="primary-button delete-group-button" data-action="confirm-delete-group" data-id="${escapeHtml(id)}">Delete permanently</button>`);
    }
    if (action === "confirm-delete-group") {
      await api(`/api/groups/${encodeURIComponent(id)}`, { method:"DELETE" });
      if (String(state.activeConversation) === String(id)) state.activeConversation = null;
      closeModal();
      await renderRoom();
      toast("Group and its messages deleted.");
    }
    if (action === "accept-group") {
      await send(`/api/groups/${encodeURIComponent(id)}/accept`, {});
      await renderRoom();
      toast("You joined the group.");
    }
    if (action === "decline-group") {
      await send(`/api/groups/${encodeURIComponent(id)}/decline`, {});
      await renderRoom();
      toast("Group invitation declined.");
    }
    if (action === "copy-invite-code") {
      await navigator.clipboard.writeText(actionElement.dataset.code);
      toast("Invitation code copied.");
    }
    if (action === "select-message-file") $("#message-file").click();
    if (action === "remove-message-file") {
      state.messageAttachment = null;
      $("#message-file").value = "";
      $("#message-attachment-preview").innerHTML = "";
    }
    if (action === "select-student") {
      const { accounts } = await api("/api/admin/accounts");
      state.selectedAdmin = accounts.find((person) => String(person.id) === String(id));
      if (!state.selectedAdmin) throw new Error("That account is no longer available.");
      $("#admin-accounts").innerHTML = adminAccounts(accounts);
      $("#admin-file-panel").innerHTML = adminUploadForm(state.selectedAdmin);
      bindAdminProgramForm();
      if (state.selectedAdmin.role === "student") bindAdminSchoolLevelForm(state.selectedAdmin);
    }
    if (action === "mark-read") { await send("/api/notifications/read",{}); await renderRoom(); }
    if (action === "open-notification") {
      const type = actionElement.dataset.type;
      if (type === "program") setRoom("program");
      else if (type === "message") { state.activeConversation = actionElement.dataset.ref; setRoom("messages"); }
      else if (type === "like" || type === "comment" || type === "repost") setRoom("home");
      else if (actionElement.dataset.ref) { state.profileId = actionElement.dataset.ref; setRoom("profile"); }
    }
    if (action === "logout") {
      showModal("Sign out?", `<p class="muted" style="font-size:12px;line-height:1.6">You’ll be signed out of this device. You can sign back in whenever you’re ready.</p>`,`<button class="subtle-button" data-action="close-modal">Stay here</button><button class="primary-button" data-action="confirm-logout">Sign out</button>`);
    }
    if (action === "confirm-logout") {
      await completeLogout();
    }
    if (action === "force-logout") await completeLogout();
    if (action === "school-tab") {
      state.schoolTab = actionElement.dataset.tab;
      await renderRoom();
    }
    if (action === "delete-school-record") {
      const deleteLabels = { calendar:"this event", assignments:"this assignment", grades:"this grade", attendance:"this attendance record" };
      if (!deleteLabels[actionElement.dataset.kind]) throw new Error("Unknown school record type.");
      showModal("Delete this record?", `<p class="muted">This will permanently remove ${deleteLabels[actionElement.dataset.kind]}.</p>`,
        `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="primary-button school-delete-confirm" data-action="confirm-school-delete" data-kind="${actionElement.dataset.kind}" data-id="${escapeHtml(id)}">Delete</button>`);
    }
    if (action === "confirm-delete-file") {
      if (state.user?.role !== "admin") throw new Error("Only administrators can delete shared files.");
      showModal("Delete this file?", `<p class="muted">This will permanently remove this document.</p>`,
        `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="primary-button school-delete-confirm" data-action="delete-file" data-id="${escapeHtml(id)}">Delete</button>`);
    }
    if (action === "confirm-delete-teacher-file") {
      if (state.user?.role !== "teacher") throw new Error("Only teachers can manage their teaching files.");
      showModal("Delete teaching file?", `<p class="muted">This file will be permanently deleted from your library.</p>`,
        `<button class="subtle-button" data-action="close-modal">Cancel</button><button class="primary-button school-delete-confirm" data-action="delete-teacher-file" data-id="${escapeHtml(id)}">Delete</button>`);
    }
    if (action === "delete-teacher-file") {
      if (state.user?.role !== "teacher") throw new Error("Only teachers can manage their teaching files.");
      await api(`/api/teacher/files/${encodeURIComponent(id)}`, { method:"DELETE" });
      closeModal();
      await renderRoom();
      toast("File deleted.");
    }
    if (action === "delete-file") {
      await api(`/api/programs/${encodeURIComponent(id)}`, { method:"DELETE" });
      closeModal();
      await renderRoom();
      toast("File deleted.");
    }
    if (action === "confirm-school-delete") {
      const endpoints = { calendar:"calendar", assignments:"assignments", grades:"grades", attendance:"attendance" };
      const resource = endpoints[actionElement.dataset.kind];
      if (!resource) throw new Error("Unknown school record type.");
      await api(`/api/school/${resource}/${encodeURIComponent(id)}`, { method:"DELETE" });
      closeModal();
      await renderRoom();
      toast("School record deleted.");
    }
    if (action === "close-modal") closeModal();
  } catch (error) { toast(error.message); }
});
document.addEventListener("submit", async (event) => {
  const form = event.target.closest(".comment-entry");
  if (!form) return;
  event.preventDefault();
  const postId = form.closest("[data-post]").dataset.post, text = new FormData(form).get("comment");
  try { await send(`/api/posts/${postId}/comment`,{text}); await renderRoom(); }
  catch (error) { toast(error.message); }
});
$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault(); $("#login-error").textContent = "";
  const data = new FormData(event.currentTarget);
  try { const result = await send("/api/login",{username:data.get("username"),password:data.get("password")}); setSignedIn(result.user); }
  catch (error) { $("#login-error").textContent = error.message; }
});
$("#room-nav").addEventListener("click", (event) => {
  const button = event.target.closest("[data-room]");
  if (button && button.dataset.room === "profile") state.profileId = state.user.id;
});
if (window.visualViewport) {
  const updateAppVisualHeight = () => {
    document.documentElement.style.setProperty("--app-visual-height", `${window.visualViewport.height}px`);
  };
  updateAppVisualHeight();
  window.visualViewport.addEventListener("resize", updateAppVisualHeight);
  window.visualViewport.addEventListener("scroll", updateAppVisualHeight);
}
const standaloneApp = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
  window.navigator.standalone === true;
const appLaunch = location.pathname === "/app" || standaloneApp;
if (location.pathname === "/login" || appLaunch) {
  const query = new URLSearchParams({ page:"signup" });
  if (appLaunch) query.set("mode", "app");
  $("#school-site-frame").src = `/school-site.html?${query}`;
}
(async function boot() {
  try { const result = await api("/api/session"); if (result.user) setSignedIn(result.user); }
  catch (error) { $("#login-error").textContent = error.message; }
})();
window.addEventListener("message", async (event) => {
  if (event.origin !== location.origin ||
      event.source !== $("#school-site-frame").contentWindow ||
      event.data?.type !== "kselma-login-complete") return;
  try {
    const result = await api("/api/session");
    if (!result.user) throw new Error("Sign-in did not create an authenticated session.");
    setSignedIn(result.user);
  } catch (error) { toast(error.message); }
});
