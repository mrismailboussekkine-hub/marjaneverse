import { lang } from './state.ts'
import type { Text3 } from './data/products.ts'

const S = {
  tagline: ['Tout le Maroc sous un même toit', 'All of Morocco under one roof', 'المغرب كله تحت سقف واحد'],
  pitch: ['Prenez un chariot, remplissez la liste et passez les portes qui mènent là où poussent les produits.', 'Take a cart, work through the list, and step through the doors that lead to where the food is grown.', 'خذ عربة، أكمل اللائحة، واعبر الأبواب المؤدية إلى حيث تنمو المنتجات.'],
  enter: ['Entrer dans le magasin', 'Enter the store', 'ادخل إلى المتجر'],
  resumeShop: ['Reprendre mes courses', 'Continue shopping', 'متابعة التسوق'],
  no3d: ['Parcourir sans 3D', 'Browse without 3D', 'تصفح بدون ثلاثي الأبعاد'],
  to3d: ['Visiter en 3D', 'Visit in 3D', 'زيارة ثلاثية الأبعاد'],
  loading: ['On installe les rayons', 'Stocking the shelves', 'نرتب الرفوف'],
  legal: ['Création indépendante inspirée de Marjane. Sans lien avec Marjane Group. Marques, prix et paiements fictifs.', 'Independent creation inspired by Marjane. Not affiliated with Marjane Group. Brands, prices and payments are fictional.', 'عمل مستقل مستوحى من مرجان، ولا صلة له بمجموعة مرجان. العلامات والأسعار والأداء خيالية.'],
  cart: ['Chariot', 'Cart', 'العربة'], list: ['Liste', 'List', 'اللائحة'], map: ['Plan', 'Map', 'الخريطة'], search: ['Chercher', 'Search', 'بحث'], settings: ['Réglages', 'Settings', 'الإعدادات'], tickets: ['Tickets', 'Receipts', 'التذاكر'], help: ['Commandes', 'Controls', 'التحكم'],
  close: ['Fermer', 'Close', 'إغلاق'], exitStore: ['Sortir', 'Leave', 'خروج'],
  take: ['Prendre', 'Pick up', 'خذ'], act: ['Interagir', 'Interact', 'تفاعل'],
  add: ['Mettre au chariot', 'Put in cart', 'ضع في العربة'], putBack: ['Reposer', 'Put back', 'أعد إلى الرف'],
  addList: ['Noter sur ma liste', 'Add to my list', 'أضف إلى لائحتي'], onList: ['Sur ma liste', 'On my list', 'في لائحتي'],
  origin: ['Origine', 'Origin', 'المنشأ'], brand: ['Marque', 'Brand', 'العلامة'], format: ['Format', 'Size', 'الحجم'], perKg: ['DH le kg', 'DH per kg', 'درهم للكيلو'], dh: ['DH', 'DH', 'درهم'],
  quantity: ['Quantité', 'Quantity', 'الكمية'], weight: ['Poids', 'Weight', 'الوزن'], less: ['Moins', 'Less', 'أقل'], more: ['Plus', 'More', 'أكثر'], remove: ['Retirer', 'Remove', 'حذف'],
  added: ['{0} dans le chariot', '{0} is in the cart', '{0} في العربة'],
  harvestHint: ['Vient de {0}. Récoltez là-bas et payez ces produits 10 % moins cher.', 'Comes from {0}. Harvest there and pay 10% less for these products.', 'من {0}. اجن هناك وادفع أقل بنسبة 10% على هذه المنتجات.'],
  harvestOn: ['Remise récolte de 10 % active', '10% harvest discount active', 'تخفيض الجني 10% مفعل'],
  showDoor: ['Me montrer la porte', 'Show me the door', 'أرني الباب'],
  emptyCart: ['Le chariot est vide. Les plus belles courses commencent par une liste.', 'The cart is empty. Good shopping starts with a list.', 'العربة فارغة. أجمل تسوق يبدأ بلائحة.'],
  pickList: ['Choisir une liste', 'Choose a list', 'اختر لائحة'],
  subtotal: ['Sous-total', 'Subtotal', 'المجموع الفرعي'], discount: ['Remise récolte', 'Harvest discount', 'تخفيض الجني'], total: ['Total', 'Total', 'المجموع'],
  article: ['article', 'item', 'منتج'], articles: ['articles', 'items', 'منتجات'],
  checkout: ['Passer en caisse', 'Go to checkout', 'إلى الصندوق'],
  missions: ['Les listes du frigo', 'Lists from the fridge', 'لوائح الثلاجة'], myList: ['Ma liste', 'My list', 'لائحتي'],
  noMission: ['Aucune liste en cours', 'No list in progress', 'لا توجد لائحة حالية'],
  startMission: ['Prendre cette liste', 'Take this list', 'خذ هذه اللائحة'], currentMission: ['En cours', 'In progress', 'قيد الإنجاز'], dropMission: ['Abandonner', 'Drop it', 'تخل عنها'],
  budget: ['Budget', 'Budget', 'الميزانية'],
  starsHelp: ['Une étoile pour la liste complète, une pour le budget, une pour une remise récolte.', 'One star for the full list, one for the budget, one for a harvest discount.', 'نجمة لإكمال اللائحة، ونجمة للميزانية، ونجمة لتخفيض الجني.'],
  myListEmpty: ['Ajoutez des produits depuis la recherche ou depuis leur fiche.', 'Add products from search or from their card.', 'أضف المنتجات من البحث أو من بطاقتها.'],
  guideMe: ['Me guider', 'Guide me', 'أرشدني'], goThere: ['M’y placer', 'Take me there', 'خذني إلى هناك'], stopGuide: ['Arrêter le guidage', 'Stop guiding', 'أوقف الإرشاد'],
  meters: ['{0} m', '{0} m', '{0} م'], youAreHere: ['Vous êtes ici', 'You are here', 'أنت هنا'], doors: ['Portes des terroirs', 'Doors to the terroirs', 'أبواب المناطق'], mapHelp: ['Touchez un rayon, puis suivez les étoiles au sol.', 'Pick a department, then follow the stars on the floor.', 'اختر رفا ثم اتبع النجوم على الأرض.'],
  searchPlaceholder: ['Menthe, couscous, savon noir…', 'Mint, couscous, black soap…', 'نعناع، كسكس، صابون بلدي…'], noResult: ['Rien à ce nom. Essayez un autre mot ou un rayon.', 'Nothing by that name. Try another word or a department.', 'لا شيء بهذا الاسم. جرب كلمة أخرى أو رفا.'],
  graphics: ['Graphismes', 'Graphics', 'الرسومات'], qAuto: ['Auto', 'Auto', 'تلقائي'], qLow: ['Léger', 'Light', 'خفيف'], qMedium: ['Moyen', 'Medium', 'متوسط'], qHigh: ['Élevé', 'High', 'عال'],
  graphicsHelp: ['En Auto, la netteté s’ajuste en continu pour garder l’image fluide. Changer de niveau recharge le magasin.', 'In Auto, sharpness adjusts continuously to stay smooth. Changing level reloads the store.', 'في الوضع التلقائي تتكيف الدقة باستمرار. تغيير المستوى يعيد تحميل المتجر.'],
  sound: ['Sons', 'Sound', 'الأصوات'], music: ['Musique', 'Music', 'الموسيقى'], sensitivity: ['Vitesse du regard', 'Look speed', 'سرعة النظر'], invertY: ['Inverser haut et bas', 'Invert up and down', 'عكس الأعلى والأسفل'], calm: ['Réduire les mouvements', 'Reduce motion', 'تقليل الحركة'], showStats: ['Afficher les performances', 'Show performance', 'عرض الأداء'], language: ['Langue', 'Language', 'اللغة'],
  noTickets: ['Pas encore de ticket. Passez en caisse pour imprimer le premier.', 'No receipts yet. Go through checkout to print the first.', 'لا توجد تذاكر بعد. مر على الصندوق لطباعة الأولى.'],
  scanning: ['La caissière passe vos articles', 'Your items are being scanned', 'يتم تمرير منتجاتك'], skip: ['Aller au paiement', 'Skip to payment', 'إلى الأداء'],
  howPay: ['Comment réglez-vous ?', 'How would you like to pay?', 'كيف تود الأداء؟'], cash: ['En espèces', 'Cash', 'نقدا'], cashHelp: ['Comptez vos billets et vos pièces.', 'Count out your notes and coins.', 'عد أوراقك وقطعك النقدية.'], demo: ['Carte de démonstration', 'Demo card', 'بطاقة تجريبية'], demoHelp: ['Un clic, aucune donnée bancaire demandée.', 'One tap, no bank details asked.', 'نقرة واحدة دون أي بيانات بنكية.'],
  noRealPay: ['Simulation : aucun argent réel n’est débité.', 'Simulation: no real money is charged.', 'محاكاة: لا يخصم أي مال حقيقي.'],
  toPay: ['À payer', 'To pay', 'المبلغ'], given: ['Donné', 'Given', 'المدفوع'], left: ['Reste', 'Left', 'الباقي للأداء'], change: ['Monnaie rendue', 'Change', 'الصرف'], undo: ['Reprendre', 'Take back', 'استرجع'], exact: ['Faire l’appoint', 'Exact amount', 'المبلغ بالضبط'], pay: ['Encaisser', 'Pay', 'أداء'], backStep: ['Retour', 'Back', 'رجوع'],
  thanks: ['Merci, à très vite', 'Thank you, see you soon', 'شكرا وإلى اللقاء'], ticketNo: ['Ticket n° {0}', 'Receipt no. {0}', 'تذكرة رقم {0}'], download: ['Télécharger le ticket', 'Download receipt', 'تحميل التذكرة'], again: ['Continuer', 'Continue', 'متابعة'], walked: ['{0} m parcourus en {1} min', '{0} m walked in {1} min', '{0} م في {1} د'],
  mDone: ['Liste complète', 'List complete', 'اللائحة كاملة'], mMissing: ['Il manque {0} produits à la liste. Elle reste ouverte.', '{0} products are missing from the list. It stays open.', 'تنقص اللائحة {0} منتجات وتبقى مفتوحة.'], sList: ['Liste', 'List', 'اللائحة'], sBudget: ['Budget', 'Budget', 'الميزانية'], sHarvest: ['Récolte', 'Harvest', 'الجني'],
  enterTerroir: ['Passer la porte : {0}', 'Step through: {0}', 'اعبر الباب: {0}'], harvest: ['Récolter', 'Harvest', 'اجن'], backToStore: ['Retourner au magasin', 'Back to the store', 'العودة إلى المتجر'], found: ['{0} sur {1} {2}', '{0} of {1} {2}', '{0} من {1} {2}'], stampWon: ['{0} tamponné : 10 % de remise en caisse sur ses produits', '{0} stamped: 10% off its products at checkout', 'ختم {0}: تخفيض 10% على منتجاته'], stampAgain: ['Belle récolte. {0} est déjà tamponné.', 'Good harvest. {0} is already stamped.', 'جني موفق. {0} مختوم من قبل.'], passport: ['Passeport des terroirs', 'Terroir passport', 'جواز المناطق'],
  petCat: ['Caresser Mimoun', 'Pet Mimoun', 'داعب ميمون'], catPurrs: ['Mimoun ronronne. Il ne quittera pas sa farine.', 'Mimoun purrs. He is not leaving his flour.', 'ميمون يخرخر ولن يغادر دقيقه.'],
  pourTea: ['Servir le thé', 'Pour the tea', 'صب الشاي'], teaTitle: ['Versez de haut', 'Pour from up high', 'صب من الأعلى'], teaHelp: ['Maintenez pour verser. Plus la théière monte, plus la mousse est belle.', 'Hold to pour. The higher the pot rises, the better the foam.', 'اضغط مطولا للصب. كلما ارتفع البراد زادت الرغوة.'], teaHold: ['Maintenir pour verser', 'Hold to pour', 'اضغط للصب'], teaFoam: ['Mousse', 'Foam', 'الرغوة'], teaGreat: ['Une vraie keshkoucha. On vous confie la théière.', 'A proper keshkoucha. The pot is yours.', 'كشكوشة حقيقية. البراد لك.'], teaOk: ['Bon thé. Montez plus haut pour la mousse.', 'Good tea. Go higher for the foam.', 'شاي جيد. ارفع أكثر من أجل الرغوة.'], teaAgain: ['Un autre verre', 'Another glass', 'كأس أخرى'],
  payHere: ['Passer en caisse ici', 'Check out here', 'أد هنا'], emptyLane: ['Le chariot est vide pour l’instant', 'The cart is empty for now', 'العربة فارغة حاليا'], goOutside: ['Sortir du magasin', 'Leave the store', 'غادر المتجر'],
  lostContext: ['La carte graphique a lâché. Votre chariot est intact, voici le catalogue.', 'The graphics card gave up. Your cart is safe, here is the catalogue.', 'توقفت بطاقة الرسوم. عربتك محفوظة، وهذا هو الكتالوج.'], slowDevice: ['L’image peine à suivre. Essayez les graphismes légers ou le catalogue sans 3D.', 'Frames are struggling. Try light graphics or the catalogue without 3D.', 'الصورة بطيئة. جرب الرسومات الخفيفة أو الكتالوج.'], noWebgl: ['Ce navigateur n’affiche pas la 3D. Tout le magasin est disponible ici.', 'This browser cannot show 3D. The whole store is available here.', 'هذا المتصفح لا يعرض ثلاثي الأبعاد. المتجر كله متاح هنا.'],
  pa1: ['Un petit garçon attend sa maman au rayon biscuits. Il a déjà choisi.', 'A little boy is waiting for his mother by the biscuits. He has already chosen.', 'طفل ينتظر أمه في رف البسكويت، وقد اختار بالفعل.'], pa2: ['Le khobz sort du four. Suivez l’odeur, au fond à gauche.', 'The khobz is out of the oven. Follow the smell, back left.', 'خرج الخبز من الفرن. اتبعوا الرائحة، في العمق يسارا.'], pa3: ['Le propriétaire du petit taxi rouge est attendu sur le parking.', 'Would the driver of the red petit taxi please return to the car park.', 'المرجو من صاحب الطاكسي الصغير الأحمر التوجه إلى الموقف.'], pa4: ['Mimoun, le chat, n’est pas à vendre. Merci de ne plus demander.', 'Mimoun the cat is not for sale. Please stop asking.', 'القط ميمون ليس للبيع. شكرا على عدم السؤال.'], pa5: ['La menthe de Meknès vient d’arriver au rayon fruits et légumes.', 'Mint from Meknes has just reached the fruit and vegetables.', 'وصل نعناع مكناس إلى رف الخضر والفواكه.'], pa6: ['On cherche une main ferme au salon de thé pour servir de haut.', 'The tea room needs a steady hand to pour from up high.', 'صالون الشاي يبحث عن يد ثابتة للصب من الأعلى.'],
  hMove: ['Marcher', 'Walk', 'المشي'], hRun: ['Presser le pas', 'Walk faster', 'الإسراع'], hLook: ['Regarder', 'Look around', 'النظر'], hTake: ['Prendre, ouvrir, caresser', 'Pick up, open, pet', 'أخذ وفتح ومداعبة'], hPanels: ['Chariot, liste, plan, chercher', 'Cart, list, map, search', 'العربة، اللائحة، الخريطة، البحث'], hFree: ['Libérer la souris', 'Free the mouse', 'تحرير الفأرة'],
  kMouse: ['Souris', 'Mouse', 'الفأرة'], kClick: ['Clic ou E', 'Click or E', 'نقر أو E'], kStick: ['Pouce gauche', 'Left thumb', 'الإبهام الأيسر'], kDrag: ['Glisser à droite', 'Drag on the right', 'السحب يمينا'], kTap: ['Toucher un produit', 'Tap a product', 'المس منتجا'], gotIt: ['C’est parti', 'Let’s go', 'هيا بنا'],
  clickToLook: ['Cliquez dans le magasin pour regarder autour de vous', 'Click in the store to look around', 'انقر داخل المتجر للنظر حولك'],
  allDepts: ['Tous les rayons', 'All departments', 'كل الأرفف'], promoOnly: ['Promotions', 'Offers', 'العروض'], results: ['{0} produits', '{0} products', '{0} منتجا'],
} satisfies Record<string, Text3>

export type Key = keyof typeof S
const index = () => (lang.value === 'fr' ? 0 : lang.value === 'en' ? 1 : 2)
export const nameOf = (x: Text3): string => x[index()]!
/** The other script, so signs stay bilingual whatever the interface language. */
export const secondName = (x: Text3): string => (lang.value === 'ar' ? x[0] : x[2])
export function t(k: Key, ...args: (string | number)[]): string {
  let s: string = S[k][index()]!
  args.forEach((a, i) => { s = s.replace(`{${i}}`, String(a)) })
  return s
}
