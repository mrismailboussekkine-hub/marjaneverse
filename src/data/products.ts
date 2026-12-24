import type { Priced, TerroirId } from '../core/cart.ts'

export type DeptId =
  | 'fruits' | 'boulangerie' | 'epices' | 'cremerie' | 'huiles' | 'couscous' | 'conserves' | 'the'
  | 'petitdej' | 'biscuits' | 'snacks' | 'boissons' | 'eaux' | 'entretien' | 'beaute' | 'maison'

export type Shape =
  | 'box' | 'bottle' | 'jug' | 'jar' | 'can' | 'bag' | 'gable' | 'tub' | 'cone' | 'round' | 'disc' | 'slab'
  | 'long' | 'bunch' | 'heap' | 'tagine' | 'teapot' | 'glass' | 'bowl' | 'crescent' | 'flower' | 'pack'

export type Motif =
  | 'olive' | 'wheat' | 'teapot' | 'leaf' | 'date' | 'mountain' | 'star' | 'cow' | 'bee' | 'argan' | 'orange'
  | 'tomato' | 'fish' | 'pepper' | 'bubbles' | 'rose' | 'bean' | 'cookie' | 'chip' | 'sparkle' | 'drop' | 'egg'

export type LabelStyle = 'band' | 'arch' | 'medal' | 'split' | 'zellige' | 'stripe'

export interface Label {
  style: LabelStyle
  motif: Motif
  bg: string
  fg: string
  ac: string
}

export type Text3 = readonly [fr: string, en: string, ar: string]

export interface Product extends Priced {
  dept: DeptId
  shape: Shape
  name: Text3
  brand: string
  size: string
  origin: string
  note: Text3
  /** width, height, depth in metres */
  dims: readonly [number, number, number]
  /** body colour, cap or accent colour */
  col: readonly [string, string]
  label?: Label
  was?: number
}

type Extra = { l?: [LabelStyle, Motif, string, string, string]; t?: TerroirId; was?: number }

const all: Product[] = []
let dept: DeptId = 'fruits'

function p(
  id: string, shape: Shape, name: Text3, brand: string, size: string, price: number, per: 'u' | 'kg',
  origin: string, dims: [number, number, number], col: [string, string], note: Text3, x: Extra = {},
) {
  all.push({
    id, dept, shape, name, brand, size, price: Math.round(price * 100), per, origin, dims, col, note,
    ...(x.l && { label: { style: x.l[0], motif: x.l[1], bg: x.l[2], fg: x.l[3], ac: x.l[4] } }),
    ...(x.t && { terroir: x.t }),
    ...(x.was && { was: Math.round(x.was * 100) }),
  })
}

// ───────────────────────────── Fruits & légumes
dept = 'fruits'
p('orange', 'round', ['Oranges Navel', 'Navel oranges', 'برتقال نافيل'], 'Vrac', '1 kg', 6.9, 'kg', 'Berkane', [0.085, 0.085, 0.085], ['#f28a1c', '#3f7d2c'], ['Juteuses, parfaites pressées le matin.', 'Juicy, made for morning juice.', 'عصيرية ومثالية لعصير الصباح.'])
p('clementine', 'round', ['Clémentines', 'Clementines', 'كليمانتين'], 'Vrac', '1 kg', 8.5, 'kg', 'Berkane', [0.066, 0.058, 0.066], ['#f4a01f', '#3f7d2c'], ['Sans pépins, elles se pèlent toutes seules.', 'Seedless and easy to peel.', 'بلا بذور وسهلة التقشير.'], { was: 10.9 })
p('tomate', 'round', ['Tomates rondes', 'Round tomatoes', 'طماطم'], 'Vrac', '1 kg', 7.9, 'kg', 'Chtouka', [0.074, 0.064, 0.074], ['#d6301f', '#3f7d2c'], ['La base de la harira et des salades cuites.', 'The base of harira and cooked salads.', 'أساس الحريرة والسلطات المطبوخة.'])
p('citron', 'round', ['Citrons beldi', 'Beldi lemons', 'حامض بلدي'], 'Vrac', '1 kg', 12.5, 'kg', 'Taroudant', [0.055, 0.052, 0.055], ['#f1d22c', '#5a8f2e'], ['Petits et parfumés, à confire au sel.', 'Small and fragrant, ideal for preserving.', 'صغير وعطري، مثالي للتصيير.'])
p('oignon', 'round', ['Oignons rouges', 'Red onions', 'بصل أحمر'], 'Vrac', '1 kg', 5.5, 'kg', 'El Hajeb', [0.072, 0.066, 0.072], ['#9c3350', '#c98a6a'], ['Doux une fois confits avec les raisins secs.', 'Sweet once slow-cooked with raisins.', 'حلو عند طهيه مع الزبيب.'])
p('pomme', 'round', ['Pommes de Midelt', 'Midelt apples', 'تفاح ميدلت'], 'Vrac', '1 kg', 14.9, 'kg', 'Midelt', [0.078, 0.072, 0.078], ['#c62f2a', '#7a4a22'], ['Croquantes, cueillies en altitude.', 'Crisp, picked at altitude.', 'مقرمش ومقطوف من المرتفعات.'], { t: 'atlas' })
p('grenade', 'round', ['Grenades Sefri', 'Sefri pomegranates', 'رمان سفري'], 'Vrac', '1 kg', 13.9, 'kg', 'Béni Mellal', [0.095, 0.09, 0.095], ['#c23a45', '#8b2a2a'], ['Grains sucrés presque sans pépins.', 'Sweet arils, almost seedless.', 'حبات حلوة شبه خالية من البذور.'])
p('carotte', 'long', ['Carottes', 'Carrots', 'جزر'], 'Vrac', '1 kg', 5.9, 'kg', 'Doukkala', [0.036, 0.036, 0.19], ['#ee7a1d', '#4f8f32'], ['Indispensables au couscous du vendredi.', 'A must in Friday couscous.', 'ضروري لكسكس الجمعة.'])
p('courgette', 'long', ['Courgettes', 'Courgettes', 'كوسة'], 'Vrac', '1 kg', 6.9, 'kg', 'Gharb', [0.046, 0.046, 0.2], ['#4f8c3a', '#89b36a'], ['Tendres, à ajouter en fin de cuisson.', 'Tender, add near the end of cooking.', 'طرية، تضاف في نهاية الطهي.'])
p('navet', 'round', ['Navets', 'Turnips', 'لفت'], 'Vrac', '1 kg', 6.5, 'kg', 'Doukkala', [0.07, 0.064, 0.07], ['#efe2ea', '#a34f86'], ['Le petit goût poivré du bouillon.', 'The peppery note in the broth.', 'النكهة الخفيفة في المرق.'])
p('potiron', 'round', ['Potiron rouge', 'Red pumpkin', 'قرع أحمر'], 'Vrac', '1 kg', 7.5, 'kg', 'Gharb', [0.24, 0.17, 0.24], ['#d9662a', '#7d7a3a'], ['Fond dans le bouillon et l’adoucit.', 'Melts into the broth and sweetens it.', 'يذوب في المرق ويحليه.'])
p('menthe', 'bunch', ['Menthe fraîche', 'Fresh mint', 'نعناع طري'], 'Botte', '1 botte', 2.5, 'u', 'Meknès', [0.13, 0.2, 0.13], ['#2f8a3c', '#1f6a2c'], ['Nanah du jour, pour un vrai atay.', 'Today’s nanah, for proper atay.', 'نعناع اليوم لأتاي أصيل.'], { t: 'meknes' })
p('coriandre', 'bunch', ['Coriandre et persil', 'Coriander and parsley', 'قزبر ومعدنوس'], 'Botte', '1 botte', 2, 'u', 'Bouskoura', [0.12, 0.17, 0.12], ['#4fa03e', '#2d7a34'], ['Le duo de toutes les chermoulas.', 'The pair behind every chermoula.', 'ثنائي كل شرمولة.'])
p('dattes', 'heap', ['Dattes Majhoul', 'Medjool dates', 'تمر المجهول'], 'Vrac', '1 kg', 129, 'kg', 'Erfoud', [0.05, 0.036, 0.034], ['#5a2f1c', '#3b1d12'], ['Charnues et fondantes, la reine du Tafilalet.', 'Plump and soft, the queen of Tafilalet.', 'لينة وممتلئة، ملكة تافيلالت.'], { t: 'tafilalet' })

// ───────────────────────────── Boulangerie
dept = 'boulangerie'
p('khobz', 'disc', ['Khobz maison', 'Moroccan round bread', 'خبز الدار'], 'Le Four', '1 pièce', 2, 'u', 'Cuit sur place', [0.24, 0.05, 0.24], ['#d9a45c', '#a86a2c'], ['Sorti du four toutes les heures.', 'Out of the oven every hour.', 'يخرج من الفرن كل ساعة.'])
p('khobzorge', 'disc', ['Pain d’orge', 'Barley bread', 'خبز الشعير'], 'Le Four', '1 pièce', 3.5, 'u', 'Cuit sur place', [0.22, 0.045, 0.22], ['#a9773f', '#74491f'], ['Rustique, avec un filet d’huile d’olive.', 'Rustic, best with olive oil.', 'بلدي، لذيذ مع زيت الزيتون.'])
p('msemen', 'slab', ['Msemen', 'Msemen flatbread', 'مسمن'], 'Le Four', '1 pièce', 3, 'u', 'Cuit sur place', [0.2, 0.016, 0.2], ['#e4bd78', '#b9803d'], ['Feuilleté à la main, doré à la plaque.', 'Hand-folded, griddled until golden.', 'مورق باليد ومحمر على الصاج.'])
p('baghrir', 'disc', ['Baghrir mille trous', 'Thousand-hole pancake', 'بغرير'], 'Le Four', '1 pièce', 2.5, 'u', 'Cuit sur place', [0.2, 0.014, 0.2], ['#efd08d', '#d4a558'], ['Mille trous pour boire le beurre au miel.', 'A thousand holes to soak up honey butter.', 'ألف ثقب لتشرب الزبدة بالعسل.'])
p('harcha', 'disc', ['Harcha', 'Semolina harcha', 'حرشة'], 'Le Four', '1 pièce', 4, 'u', 'Cuit sur place', [0.17, 0.03, 0.17], ['#e8c56f', '#b8873a'], ['Semoule croustillante, cœur moelleux.', 'Crisp semolina, soft centre.', 'سميد مقرمش وقلب طري.'])
p('chebakia', 'flower', ['Chebakia au miel', 'Honey chebakia', 'شباكية بالعسل'], 'Le Four', '1 kg', 65, 'kg', 'Cuit sur place', [0.085, 0.035, 0.085], ['#b0581c', '#e8b04a'], ['Sésame, fleur d’oranger, beaucoup de miel.', 'Sesame, orange blossom, plenty of honey.', 'سمسم وماء زهر وعسل وفير.'], { was: 79 })
p('kaab', 'crescent', ['Kaab el ghzal', 'Gazelle horns', 'كعب الغزال'], 'Le Four', '1 kg', 140, 'kg', 'Cuit sur place', [0.09, 0.03, 0.05], ['#f0dfbd', '#d9b981'], ['Pâte fine, amande et fleur d’oranger.', 'Thin pastry, almond and orange blossom.', 'عجين رقيق ولوز وماء زهر.'])
p('ghriba', 'disc', ['Ghriba aux amandes', 'Almond ghriba', 'غريبة باللوز'], 'Le Four', '1 kg', 95, 'kg', 'Cuit sur place', [0.07, 0.026, 0.07], ['#f3e6cb', '#cfa566'], ['Craquelée dehors, tendre dedans.', 'Cracked outside, tender inside.', 'متشققة من الخارج وطرية من الداخل.'])

// ───────────────────────────── Épices & olives
dept = 'epices'
p('raselhanout', 'heap', ['Ras el hanout', 'Ras el hanout', 'راس الحانوت'], 'Vrac', '1 kg', 180, 'kg', 'Fès', [0.07, 0.05, 0.07], ['#9c5a22', '#7a3f14'], ['Vingt-sept épices, la tête de la boutique.', 'Twenty-seven spices, the best of the shop.', 'سبع وعشرون توابل، رأس المحل.'])
p('cumin', 'heap', ['Cumin d’Alnif', 'Alnif cumin', 'كمون ألنيف'], 'Vrac', '1 kg', 160, 'kg', 'Alnif', [0.07, 0.05, 0.07], ['#8f7a3c', '#6d5b26'], ['Puissant, cultivé aux portes du désert.', 'Bold, grown at the desert’s edge.', 'قوي، يزرع على أبواب الصحراء.'], { t: 'tafilalet' })
p('paprika', 'heap', ['Paprika doux', 'Sweet paprika', 'تحميرة'], 'Vrac', '1 kg', 90, 'kg', 'Béni Mellal', [0.07, 0.05, 0.07], ['#c5351c', '#93240f'], ['La couleur de la tchermila.', 'The colour of tchermila.', 'لون التشرميلة.'])
p('curcuma', 'heap', ['Curcuma', 'Turmeric', 'خرقوم'], 'Vrac', '1 kg', 80, 'kg', 'Mélange maison', [0.07, 0.05, 0.07], ['#e8a81c', '#b97d0c'], ['Une pincée dore tout le tagine.', 'A pinch turns the whole tagine gold.', 'رشة تذهب الطاجين كله.'])
p('gingembre', 'heap', ['Gingembre moulu', 'Ground ginger', 'سكنجبير'], 'Vrac', '1 kg', 95, 'kg', 'Mélange maison', [0.07, 0.05, 0.07], ['#dcc08a', '#b89a5e'], ['La chaleur discrète du bouillon.', 'The quiet heat in the broth.', 'حرارة المرق الهادئة.'])
p('olivesvertes', 'heap', ['Olives vertes concassées', 'Cracked green olives', 'زيتون أخضر مشرمل'], 'Vrac', '1 kg', 32, 'kg', 'Meknès', [0.028, 0.026, 0.034], ['#8c9a34', '#6b7a22'], ['Marinées à l’ail, au citron et au persil.', 'With garlic, lemon and parsley.', 'بالثوم والحامض والمعدنوس.'], { t: 'meknes' })
p('olivesnoires', 'heap', ['Olives noires au sel', 'Dry-salted black olives', 'زيتون أسود'], 'Vrac', '1 kg', 38, 'kg', 'Meknès', [0.026, 0.024, 0.03], ['#2c2426', '#18120f'], ['Ridées et intenses, pour le petit-déjeuner.', 'Wrinkled and intense, for breakfast.', 'مجعدة وقوية لوجبة الفطور.'], { t: 'meknes' })
p('olivesrouges', 'heap', ['Olives violettes', 'Purple olives', 'زيتون بنفسجي'], 'Vrac', '1 kg', 34, 'kg', 'Meknès', [0.028, 0.026, 0.034], ['#7d3a4e', '#5a2435'], ['Pour le tagine de poulet au citron confit.', 'For chicken tagine with preserved lemon.', 'لطاجين الدجاج بالحامض.'], { t: 'meknes' })

// ───────────────────────────── Crèmerie
dept = 'cremerie'
p('lait', 'gable', ['Lait frais entier', 'Fresh whole milk', 'حليب طري كامل'], 'Atlasia', '1 L', 10.5, 'u', 'Moyen Atlas', [0.075, 0.24, 0.075], ['#f7fafc', '#0a57a8'], ['Collecté le matin dans les coopératives.', 'Collected each morning from co-ops.', 'يجمع كل صباح من التعاونيات.'], { t: 'atlas', l: ['split', 'cow', '#ffffff', '#0a3f86', '#1d7fd0'] })
p('lben', 'gable', ['Lben beldi', 'Lben buttermilk', 'لبن بلدي'], 'Atlasia', '1 L', 11.5, 'u', 'Moyen Atlas', [0.075, 0.24, 0.075], ['#f7fafc', '#1c8a56'], ['Le compagnon du couscous.', 'Couscous’s best companion.', 'رفيق الكسكس.'], { t: 'atlas', l: ['arch', 'drop', '#fdfdf6', '#0f5c39', '#46b377'] })
p('raib', 'tub', ['Raïb à la grenadine', 'Raib with grenadine', 'رايب بالرمان'], 'Atlasia', '110 g', 3, 'u', 'Moyen Atlas', [0.07, 0.085, 0.07], ['#fbeef1', '#c5304a'], ['Le goût de la sortie d’école.', 'Tastes like after school.', 'مذاق الخروج من المدرسة.'], { t: 'atlas', l: ['band', 'drop', '#fff3f5', '#a01d38', '#e24a63'] })
p('yaourt', 'tub', ['Yaourt nature', 'Plain yoghurt', 'ياغورت طبيعي'], 'Atlasia', '110 g', 2.5, 'u', 'Moyen Atlas', [0.07, 0.08, 0.07], ['#ffffff', '#0a57a8'], ['Lait et ferments, rien d’autre.', 'Milk and cultures, nothing else.', 'حليب وخمائر فقط.'], { t: 'atlas', l: ['medal', 'cow', '#eef7ff', '#0a3f86', '#1d7fd0'] })
p('jben', 'tub', ['Jben de chèvre', 'Goat jben', 'جبن الماعز'], 'Chaouen Jbel', '200 g', 22, 'u', 'Chefchaouen', [0.1, 0.07, 0.1], ['#ffffff', '#2f6fb0'], ['Frais et citronné, venu du Rif.', 'Fresh and lemony, from the Rif.', 'طري وحامضي من الريف.'], { l: ['zellige', 'mountain', '#f3f8ff', '#1f4f86', '#4b94d8'] })
p('beurre', 'box', ['Beurre beldi', 'Beldi butter', 'زبدة بلدية'], 'Atlasia', '200 g', 26.9, 'u', 'Moyen Atlas', [0.11, 0.055, 0.07], ['#f6d873', '#d8a81e'], ['Baratté, légèrement salé.', 'Churned and lightly salted.', 'ممخوضة ومملحة قليلا.'], { t: 'atlas', l: ['band', 'cow', '#fbe38c', '#7a4a00', '#e2a91c'] })
p('triangle', 'box', ['Fromage en portions', 'Cheese portions', 'جبن مثلثات'], 'Jbel & Co', '16 portions', 15.9, 'u', 'Tanger', [0.12, 0.05, 0.12], ['#d62839', '#ffffff'], ['Dans tous les cartables et les pique-niques.', 'In every school bag and picnic.', 'في كل محفظة ونزهة.'], { was: 18.9, l: ['medal', 'star', '#d62839', '#ffffff', '#ffd23f'] })
p('oeufs', 'box', ['Œufs frais x 15', 'Fresh eggs x 15', 'بيض طري 15'], 'Ferme Oulja', '15 œufs', 21, 'u', 'Salé', [0.25, 0.075, 0.16], ['#c9b28e', '#a68a5e'], ['Ramassés cette semaine.', 'Collected this week.', 'جمعت هذا الأسبوع.'], { l: ['stripe', 'egg', '#dcc7a4', '#5a3a16', '#f0b13c'] })

// ───────────────────────────── Huiles
dept = 'huiles'
p('huileolive', 'bottle', ['Huile d’olive vierge extra', 'Extra virgin olive oil', 'زيت الزيتون البكر الممتاز'], 'Oued Zitoun', '1 L', 69.9, 'u', 'Meknès', [0.08, 0.31, 0.08], ['#5d6b1e', '#24330f'], ['Picholine marocaine, première pression.', 'Moroccan Picholine, first press.', 'بيشولين مغربية، عصرة أولى.'], { t: 'meknes', was: 79.9, l: ['arch', 'olive', '#f5efd6', '#31400f', '#7f9427'] })
p('huileolive5', 'jug', ['Huile d’olive 5 L', 'Olive oil 5 L', 'زيت الزيتون 5 لتر'], 'Oued Zitoun', '5 L', 289, 'u', 'Meknès', [0.17, 0.32, 0.13], ['#8a9a2c', '#24330f'], ['Le bidon de la famille pour l’hiver.', 'The family can for winter.', 'بيدون العائلة للشتاء.'], { t: 'meknes', l: ['zellige', 'olive', '#f5efd6', '#31400f', '#a4b53a'] })
p('argan', 'bottle', ['Huile d’argan alimentaire', 'Culinary argan oil', 'زيت أركان للأكل'], 'Taghanimt', '250 ml', 119, 'u', 'Essaouira', [0.055, 0.2, 0.055], ['#a8661a', '#2c1a08'], ['Amandons torréfiés, coopérative féminine.', 'Roasted kernels, women’s co-operative.', 'نواة محمصة من تعاونية نسائية.'], { t: 'souss', l: ['medal', 'argan', '#fff4dc', '#5a2f08', '#d08a24'] })
p('huiletable', 'bottle', ['Huile de tournesol', 'Sunflower oil', 'زيت نوار الشمس'], 'Nouara', '1 L', 19.9, 'u', 'Casablanca', [0.08, 0.29, 0.08], ['#f2c62f', '#d62839'], ['Légère, pour frire et cuisiner.', 'Light, for frying and cooking.', 'خفيفة للقلي والطبخ.'], { l: ['band', 'star', '#fff6cf', '#b01f2e', '#f2a516'] })
p('vinaigre', 'bottle', ['Vinaigre blanc', 'White vinegar', 'خل أبيض'], 'Nouara', '1 L', 6.9, 'u', 'Casablanca', [0.075, 0.28, 0.075], ['#e9f0f2', '#1c8a56'], ['En cuisine comme au ménage.', 'For the kitchen and the cleaning.', 'للمطبخ وللتنظيف.'], { l: ['stripe', 'drop', '#ffffff', '#0f5c39', '#62bd8a'] })
p('citronconfit', 'jar', ['Citrons confits', 'Preserved lemons', 'حامض مصير'], 'Lalla Zhor', '350 g', 24.5, 'u', 'Taroudant', [0.08, 0.12, 0.08], ['#e0bf2e', '#c5304a'], ['Un quart suffit à réveiller un tagine.', 'A quarter wakes up a tagine.', 'ربع واحدة يوقظ الطاجين.'], { l: ['arch', 'orange', '#fffbe0', '#6a4d00', '#e6b91d'] })

// ───────────────────────────── Couscous & farines
dept = 'couscous'
p('couscousfin', 'box', ['Couscous fin', 'Fine couscous', 'كسكس رقيق'], 'Dar Smida', '1 kg', 14.9, 'u', 'Berrechid', [0.13, 0.21, 0.06], ['#e9b63c', '#c2261f'], ['Roulé fin, pour la seffa sucrée.', 'Finely rolled, for sweet seffa.', 'مفتول رقيق للسفة.'], { l: ['arch', 'wheat', '#f6c945', '#7a1712', '#d8362c'] })
p('couscousmoyen', 'box', ['Couscous moyen', 'Medium couscous', 'كسكس متوسط'], 'Dar Smida', '1 kg', 14.9, 'u', 'Berrechid', [0.13, 0.21, 0.06], ['#d8362c', '#f6c945'], ['Trois passages à la vapeur, sans exception.', 'Steamed three times, no exceptions.', 'يفور ثلاث مرات بلا استثناء.'], { was: 17.5, l: ['arch', 'wheat', '#d8362c', '#fff4d0', '#f6c945'] })
p('belboula', 'bag', ['Couscous d’orge belboula', 'Barley couscous', 'بلبولة الشعير'], 'Dar Smida', '1 kg', 18.5, 'u', 'Abda', [0.15, 0.22, 0.07], ['#a9773f', '#5a3a16'], ['Couscous d’orge, goût de noisette.', 'Barley couscous with a nutty taste.', 'كسكس الشعير بنكهة البندق.'], { l: ['stripe', 'wheat', '#c89a5a', '#3b220a', '#f0d29a'] })
p('farine', 'bag', ['Farine de blé tendre', 'Soft wheat flour', 'دقيق القمح اللين'], 'Tahounat', '5 kg', 32, 'u', 'Settat', [0.22, 0.32, 0.12], ['#f4f0e6', '#0a57a8'], ['Le sac du pain de toute la semaine.', 'The bag behind a week of bread.', 'كيس خبز الأسبوع كله.'], { l: ['medal', 'wheat', '#fbf7ec', '#0a3f86', '#3b83c9'] })
p('semoule', 'bag', ['Semoule fine', 'Fine semolina', 'سميد رقيق'], 'Tahounat', '1 kg', 11.5, 'u', 'Settat', [0.13, 0.2, 0.07], ['#f0dc9c', '#b07a14'], ['Pour harcha, baghrir et basboussa.', 'For harcha, baghrir and basboussa.', 'للحرشة والبغرير والبسبوسة.'], { l: ['band', 'wheat', '#f7e6ae', '#6e4704', '#d99a1e'] })
p('poischiches', 'bag', ['Pois chiches', 'Chickpeas', 'حمص'], 'Lalla Zhor', '500 g', 16.9, 'u', 'Fès', [0.12, 0.18, 0.06], ['#dcb878', '#1c8a56'], ['À tremper la veille.', 'Soak them the night before.', 'ينقع من الليلة السابقة.'], { l: ['split', 'bean', '#f3e2bf', '#0f5c39', '#3fa56b'] })
p('lentilles', 'bag', ['Lentilles vertes', 'Green lentils', 'عدس'], 'Lalla Zhor', '500 g', 15.5, 'u', 'Aïn Sbit', [0.12, 0.18, 0.06], ['#7d8a3e', '#1c8a56'], ['Petites et tendres, sans trempage.', 'Small and tender, no soaking.', 'صغير وطري بلا نقع.'], { l: ['split', 'bean', '#e4e8c4', '#3a4a12', '#7d9a2c'] })

// ───────────────────────────── Conserves
dept = 'conserves'
p('concentre', 'can', ['Double concentré de tomate', 'Double tomato paste', 'مركز الطماطم'], 'Lalla Zhor', '400 g', 11.9, 'u', 'Doukkala', [0.076, 0.11, 0.076], ['#c22a1e', '#e8c04a'], ['Une cuillère et la sauce prend.', 'One spoon and the sauce comes together.', 'ملعقة واحدة تكفي للصلصة.'], { l: ['band', 'tomato', '#c22a1e', '#ffffff', '#1c7a3e'] })
p('sardines', 'can', ['Sardines à l’huile d’olive', 'Sardines in olive oil', 'سردين بزيت الزيتون'], 'Mersa', '125 g', 7.5, 'u', 'Safi', [0.11, 0.032, 0.07], ['#1d5f9e', '#e8c04a'], ['Pêchées et mises en boîte à Safi.', 'Caught and canned in Safi.', 'مصطادة ومعلبة بآسفي.'], { l: ['stripe', 'fish', '#f2f8ff', '#0d3f74', '#e5a823'] })
p('thon', 'can', ['Thon à l’huile', 'Tuna in oil', 'تونة بالزيت'], 'Mersa', '160 g', 14.9, 'u', 'Agadir', [0.085, 0.045, 0.085], ['#0d3f74', '#e5a823'], ['Avec du khobz et des olives, rien de plus.', 'With khobz and olives, that’s it.', 'مع الخبز والزيتون فقط.'], { was: 17.9, l: ['medal', 'fish', '#0d3f74', '#ffffff', '#e5a823'] })
p('harissa', 'can', ['Harissa forte', 'Hot harissa', 'هريسة حارة'], 'Lalla Zhor', '135 g', 6.5, 'u', 'Gharb', [0.055, 0.085, 0.055], ['#b3180f', '#f2b01e'], ['Vraiment forte. On vous aura prévenus.', 'Really hot. You have been warned.', 'حارة فعلا، لقد حذرناكم.'], { l: ['split', 'pepper', '#ffcf2e', '#8c0f08', '#d8261a'] })
p('sauceTomate', 'jar', ['Sauce tomate cuisinée', 'Cooked tomato sauce', 'صلصة طماطم'], 'Lalla Zhor', '350 g', 18.9, 'u', 'Doukkala', [0.08, 0.13, 0.08], ['#b92a1c', '#1c7a3e'], ['Ail, cumin et tomates mûres.', 'Garlic, cumin and ripe tomatoes.', 'ثوم وكمون وطماطم ناضجة.'], { l: ['arch', 'tomato', '#fff6e8', '#8c1a10', '#d8362c'] })
p('capres', 'jar', ['Câpres de Safi', 'Safi capers', 'كبار آسفي'], 'Lalla Zhor', '210 g', 21.5, 'u', 'Safi', [0.062, 0.1, 0.062], ['#59692c', '#2f6fb0'], ['Cueillies à la main à l’aube.', 'Hand-picked at dawn.', 'مقطوفة باليد عند الفجر.'], { l: ['zellige', 'olive', '#f4f7e4', '#38461a', '#7d9a3c'] })

// ───────────────────────────── Thé, café & sucre
dept = 'the'
p('gunpowder', 'box', ['Thé vert gunpowder', 'Gunpowder green tea', 'شاي أخضر'], 'Bab Atay', '200 g', 18.9, 'u', 'Conditionné à Casablanca', [0.09, 0.13, 0.06], ['#0f6b43', '#e8c04a'], ['Feuilles roulées, la base de l’atay.', 'Rolled leaves, the base of atay.', 'أوراق ملفوفة، أساس أتاي.'], { l: ['arch', 'teapot', '#0f6b43', '#fff4d0', '#e8c04a'] })
p('thementhe', 'box', ['Thé vert à la menthe', 'Mint green tea', 'شاي بالنعناع'], 'Bab Atay', '25 sachets', 16.5, 'u', 'Conditionné à Casablanca', [0.13, 0.085, 0.07], ['#3fa56b', '#ffffff'], ['Pour les jours sans théière.', 'For days without a teapot.', 'لأيام بلا براد.'], { l: ['band', 'leaf', '#dff5e6', '#0f5c39', '#3fa56b'] })
p('verveine', 'box', ['Louiza, verveine', 'Verbena infusion', 'لويزة'], 'Bab Atay', '25 sachets', 19.9, 'u', 'Marrakech', [0.13, 0.085, 0.07], ['#a8c24a', '#ffffff'], ['La tisane du soir.', 'The evening infusion.', 'مشروب المساء.'], { l: ['medal', 'leaf', '#f4f9dc', '#4a5f10', '#a8c24a'] })
p('cafe', 'bag', ['Café moulu aux épices', 'Spiced ground coffee', 'قهوة بالتوابل'], 'Qahwat Derb', '250 g', 34.9, 'u', 'Torréfié à Tanger', [0.11, 0.19, 0.065], ['#3b2016', '#d8362c'], ['Cannelle, gingembre et une pointe de muscade.', 'Cinnamon, ginger and a touch of nutmeg.', 'قرفة وزنجبيل ولمسة كوزة.'], { was: 39.9, l: ['zellige', 'bean', '#3b2016', '#ffe9c9', '#d8862c'] })
p('nescaf', 'jar', ['Café soluble', 'Instant coffee', 'قهوة سريعة الذوبان'], 'Qahwat Derb', '100 g', 42, 'u', 'Casablanca', [0.08, 0.14, 0.08], ['#4a2a1a', '#d8362c'], ['Avec du lait bien chaud.', 'With very hot milk.', 'مع حليب ساخن جدا.'], { l: ['band', 'bean', '#5a3420', '#ffffff', '#e0a040'] })
p('qaleb', 'cone', ['Pain de sucre', 'Sugar loaf', 'قالب السكر'], 'Qaleb Nour', '2 kg', 15.5, 'u', 'Mohammedia', [0.13, 0.32, 0.13], ['#2456a6', '#7a2f8f'], ['On l’offre aux mariages, on le casse pour le thé.', 'Given at weddings, cracked for tea.', 'يهدى في الأعراس ويكسر للشاي.'], { l: ['zellige', 'star', '#2456a6', '#ffffff', '#ffffff'] })
p('sucre', 'box', ['Sucre en morceaux', 'Sugar lumps', 'سكر قطع'], 'Qaleb Nour', '1 kg', 8.5, 'u', 'Mohammedia', [0.16, 0.09, 0.09], ['#ffffff', '#2456a6'], ['Les gros morceaux du verre de thé.', 'Big lumps for a glass of tea.', 'القطع الكبيرة لكأس الشاي.'], { l: ['stripe', 'star', '#ffffff', '#1b4384', '#5b8fdc'] })

// ───────────────────────────── Petit-déjeuner
dept = 'petitdej'
p('amlou', 'jar', ['Amlou aux amandes', 'Almond amlou', 'أملو باللوز'], 'Taghanimt', '250 g', 64.9, 'u', 'Tafraout', [0.078, 0.1, 0.078], ['#9a5b26', '#2c1a08'], ['Amandes, argan et miel. À tartiner sans compter.', 'Almond, argan and honey. Spread freely.', 'لوز وأركان وعسل، يدهن بسخاء.'], { t: 'souss', was: 74.9, l: ['arch', 'argan', '#fff1d6', '#5a2f08', '#c8781e'] })
p('mielthym', 'jar', ['Miel de thym', 'Thyme honey', 'عسل الزعتر'], 'Souss Nhel', '500 g', 145, 'u', 'Argana', [0.085, 0.12, 0.085], ['#c8780e', '#f2c62f'], ['Ambré, au parfum de montagne.', 'Amber, with a mountain scent.', 'عنبري برائحة الجبل.'], { t: 'souss', l: ['medal', 'bee', '#ffe9a8', '#6a3a00', '#e8a01c'] })
p('mieleuph', 'jar', ['Miel d’euphorbe', 'Euphorbia honey', 'عسل الدغموس'], 'Souss Nhel', '250 g', 110, 'u', 'Tiznit', [0.07, 0.1, 0.07], ['#a85e10', '#f2c62f'], ['Il pique un peu la gorge, c’est normal.', 'It tingles the throat, as it should.', 'يلسع الحلق قليلا، وهذا طبيعي.'], { t: 'souss', l: ['zellige', 'bee', '#fff0c4', '#6a3a00', '#c8780e'] })
p('confabricot', 'jar', ['Confiture d’abricot', 'Apricot jam', 'مربى المشمش'], 'Lalla Zhor', '370 g', 17.9, 'u', 'Marrakech', [0.08, 0.11, 0.08], ['#e88a1e', '#ffffff'], ['Gros morceaux, peu de sucre.', 'Big chunks, less sugar.', 'قطع كبيرة وسكر أقل.'], { l: ['band', 'orange', '#fff3dc', '#a04a00', '#f0962a'] })
p('conffigue', 'jar', ['Confiture de figue', 'Fig jam', 'مربى التين'], 'Lalla Zhor', '370 g', 19.9, 'u', 'Ouezzane', [0.08, 0.11, 0.08], ['#6b2c4a', '#ffffff'], ['Parfaite avec un jben.', 'Perfect with jben.', 'مثالية مع الجبن.'], { l: ['band', 'date', '#f8e8f0', '#5a1838', '#9c4470'] })
p('sellou', 'box', ['Sellou', 'Sellou almond mix', 'سلو'], 'Dar Halwa', '500 g', 58, 'u', 'Fès', [0.15, 0.16, 0.06], ['#8c5a2c', '#f2c62f'], ['Farine grillée, amandes et sésame.', 'Toasted flour, almonds and sesame.', 'دقيق محمص ولوز وسمسم.'], { l: ['zellige', 'star', '#f3dfbf', '#5a3208', '#b9782c'] })

// ───────────────────────────── Biscuits
dept = 'biscuits'
p('petitbeurre', 'box', ['Petit-beurre', 'Butter biscuits', 'بسكويت بالزبدة'], 'Goûter Médina', '200 g', 5.5, 'u', 'Casablanca', [0.17, 0.06, 0.06], ['#f2c62f', '#d62839'], ['À tremper deux secondes, pas trois.', 'Dunk for two seconds, not three.', 'يغمس ثانيتين لا ثلاثا.'], { l: ['stripe', 'cookie', '#ffd84a', '#a01520', '#ffffff'] })
p('gaufrette', 'box', ['Gaufrettes chocolat', 'Chocolate wafers', 'كوفريط بالشوكولاتة'], 'Goûter Médina', '150 g', 6.9, 'u', 'Casablanca', [0.18, 0.05, 0.06], ['#6b3a1e', '#f2c62f'], ['Feuilletées, elles ne survivent pas à la route.', 'Flaky. They never survive the drive home.', 'مورقة لا تصل إلى البيت.'], { l: ['split', 'cookie', '#7a4524', '#fff2d6', '#f2b01e'] })
p('fekkas', 'bag', ['Fekkas aux amandes', 'Almond fekkas', 'فقاص باللوز'], 'Dar Halwa', '400 g', 39, 'u', 'Fès', [0.16, 0.2, 0.08], ['#d9a45c', '#7a3f14'], ['Cuits deux fois, pour le thé de cinq heures.', 'Twice-baked, for five o’clock tea.', 'مطهو مرتين لشاي العصر.'], { l: ['arch', 'cookie', '#f7e3c0', '#6a3408', '#c8842c'] })
p('sablechoco', 'box', ['Biscuits fourrés cacao', 'Cocoa sandwich biscuits', 'بسكويت محشو بالكاكاو'], 'Goûter Médina', '6 x 38 g', 9.9, 'u', 'Casablanca', [0.15, 0.13, 0.06], ['#1f4fa3', '#f2c62f'], ['Le goûter de la récré.', 'The playground snack.', 'لمجة الاستراحة.'], { was: 12.9, l: ['medal', 'cookie', '#1f4fa3', '#ffffff', '#f2c62f'] })
p('halwachamia', 'tub', ['Halwa chamia', 'Sesame halva', 'حلوى شامية'], 'Dar Halwa', '350 g', 23.5, 'u', 'Meknès', [0.12, 0.075, 0.12], ['#efe0c0', '#1c8a56'], ['Sésame qui fond sur le khobz chaud.', 'Sesame that melts on warm khobz.', 'سمسم يذوب على الخبز الساخن.'], { l: ['zellige', 'star', '#fff6df', '#0f5c39', '#3fa56b'] })

// ───────────────────────────── Snacks
dept = 'snacks'
p('chipssel', 'bag', ['Chips au sel de Zima', 'Zima salt crisps', 'شيبس بملح زيما'], 'Krak', '120 g', 11.9, 'u', 'Larache', [0.19, 0.27, 0.09], ['#1d7fd0', '#ffffff'], ['Pommes de terre du Loukkos.', 'Potatoes from the Loukkos valley.', 'بطاطس من اللوكوس.'], { l: ['split', 'chip', '#1d7fd0', '#ffffff', '#ffd23f'] })
p('chipspaprika', 'bag', ['Chips paprika et cumin', 'Paprika cumin crisps', 'شيبس بالتحميرة والكمون'], 'Krak', '120 g', 11.9, 'u', 'Larache', [0.19, 0.27, 0.09], ['#d8362c', '#ffffff'], ['Le goût des brochettes du bord de route.', 'Tastes like roadside brochettes.', 'مذاق قطبان الطريق.'], { was: 14.5, l: ['split', 'chip', '#d8362c', '#ffffff', '#ffd23f'] })
p('cacahuetes', 'bag', ['Cacahuètes grillées', 'Roasted peanuts', 'كاوكاو محمص'], 'Zriâa', '250 g', 13.5, 'u', 'Larache', [0.14, 0.2, 0.06], ['#c89a5a', '#a01520'], ['Pour le match du dimanche.', 'For the Sunday match.', 'لمباراة الأحد.'], { l: ['band', 'bean', '#f2d9a8', '#7a1712', '#d8862c'] })
p('zriaa', 'bag', ['Graines de tournesol', 'Sunflower seeds', 'زريعة نوار الشمس'], 'Zriâa', '200 g', 8.9, 'u', 'Gharb', [0.14, 0.2, 0.06], ['#2a2a2e', '#f2c62f'], ['On commence, on ne s’arrête plus.', 'Once you start, you can’t stop.', 'تبدأ ولا تتوقف.'], { l: ['medal', 'star', '#26282e', '#ffe28a', '#f2b01e'] })
p('amandes', 'bag', ['Amandes beldi', 'Beldi almonds', 'لوز بلدي'], 'Taghanimt', '250 g', 46, 'u', 'Tafraout', [0.14, 0.19, 0.06], ['#b06a34', '#ffffff'], ['Petites, au goût bien marqué.', 'Small, with a strong flavour.', 'صغير بنكهة قوية.'], { t: 'souss', l: ['arch', 'argan', '#f9e6cc', '#6a3408', '#b9692c'] })

// ───────────────────────────── Boissons
dept = 'boissons'
p('jusorange', 'gable', ['Jus d’orange', 'Orange juice', 'عصير البرتقال'], 'Assir Berkane', '1 L', 16.9, 'u', 'Berkane', [0.08, 0.24, 0.08], ['#f7941d', '#2f7d32'], ['Cent pour cent pressé, avec pulpe.', 'All squeezed, with pulp.', 'معصور كله مع اللب.'], { l: ['medal', 'orange', '#ff9d2b', '#ffffff', '#2f7d32'] })
p('juspomme', 'gable', ['Nectar de pomme', 'Apple nectar', 'عصير التفاح'], 'Assir Berkane', '1 L', 14.5, 'u', 'Midelt', [0.08, 0.24, 0.08], ['#9cc23a', '#7a1712'], ['Pommes de Midelt.', 'Made with Midelt apples.', 'من تفاح ميدلت.'], { t: 'atlas', l: ['medal', 'tomato', '#b4d455', '#2c4a08', '#d8362c'] })
p('sodaorange', 'bottle', ['Soda à l’orange', 'Orange soda', 'مشروب غازي بالبرتقال'], 'Fizza', '1 L', 9.9, 'u', 'Casablanca', [0.08, 0.3, 0.08], ['#f26a1b', '#ffffff'], ['Glacé, avec un sandwich au kefta.', 'Ice cold, with a kefta sandwich.', 'بارد جدا مع ساندويتش كفتة.'], { l: ['split', 'bubbles', '#ff7a1f', '#ffffff', '#0a57a8'] })
p('sodacola', 'bottle', ['Cola de Casa', 'Casa cola', 'كولا كازا'], 'Fizza', '1,5 L', 12.5, 'u', 'Casablanca', [0.09, 0.33, 0.09], ['#2a1410', '#d62839'], ['La bouteille du milieu de table.', 'The bottle in the middle of the table.', 'قنينة وسط المائدة.'], { was: 14.9, l: ['band', 'bubbles', '#d62839', '#ffffff', '#ffffff'] })
p('limonade', 'bottle', ['Limonade citron', 'Lemon soda', 'ليمونادة'], 'Fizza', '1 L', 8.9, 'u', 'Casablanca', [0.08, 0.3, 0.08], ['#d8ecd0', '#1c8a56'], ['Bulles fines, citron net.', 'Fine bubbles, clean lemon.', 'فقاعات ناعمة وليمون صاف.'], { l: ['split', 'bubbles', '#e8f8d8', '#0f5c39', '#f1d22c'] })
p('fleuroranger', 'bottle', ['Eau de fleur d’oranger', 'Orange blossom water', 'ماء الزهر'], 'Dar Halwa', '500 ml', 22, 'u', 'Fès', [0.065, 0.24, 0.065], ['#dcebf7', '#2456a6'], ['Quelques gouttes dans les gâteaux et le café.', 'A few drops in pastries and coffee.', 'قطرات في الحلويات والقهوة.'], { l: ['arch', 'rose', '#f2f8ff', '#1b4384', '#7fb0ea'] })

// ───────────────────────────── Eaux
dept = 'eaux'
p('eau15', 'bottle', ['Eau minérale naturelle', 'Natural mineral water', 'ماء معدني طبيعي'], 'Aïn Arz', '1,5 L', 6, 'u', 'Moyen Atlas', [0.085, 0.33, 0.085], ['#a9d8f2', '#0a57a8'], ['Filtrée par la cédraie du Moyen Atlas.', 'Filtered beneath the Atlas cedars.', 'مصفاة تحت أرز الأطلس المتوسط.'], { t: 'atlas', l: ['band', 'mountain', '#eaf7ff', '#0a3f86', '#1d9ad0'] })
p('eau50', 'bottle', ['Petite eau minérale', 'Small mineral water', 'ماء معدني صغير'], 'Aïn Arz', '50 cl', 3.5, 'u', 'Moyen Atlas', [0.06, 0.22, 0.06], ['#a9d8f2', '#0a57a8'], ['Pour la route.', 'For the road.', 'للطريق.'], { t: 'atlas', l: ['band', 'mountain', '#eaf7ff', '#0a3f86', '#1d9ad0'] })
p('eaupack', 'pack', ['Pack eau 6 x 1,5 L', 'Water 6 x 1.5 L', 'ماء 6 × 1.5 لتر'], 'Aïn Arz', '9 L', 33, 'u', 'Moyen Atlas', [0.27, 0.33, 0.18], ['#a9d8f2', '#0a57a8'], ['Le pack qui finit au fond du chariot.', 'The one that goes at the bottom of the cart.', 'الحزمة التي توضع أسفل العربة.'], { t: 'atlas', was: 36, l: ['band', 'mountain', '#eaf7ff', '#0a3f86', '#1d9ad0'] })
p('gazeuse', 'bottle', ['Eau gazeuse naturelle', 'Sparkling water', 'ماء غازي طبيعي'], 'Bouqala', '1 L', 8.5, 'u', 'Plateau central', [0.08, 0.3, 0.08], ['#3f9a6a', '#d62839'], ['Bulles vives, après un tagine.', 'Lively bubbles after a tagine.', 'فقاعات منعشة بعد الطاجين.'], { t: 'atlas', l: ['medal', 'bubbles', '#e4f7ea', '#0f5c39', '#2f9a5c'] })

// ───────────────────────────── Entretien
dept = 'entretien'
p('javel', 'bottle', ['Eau de Javel', 'Bleach', 'جافيل'], 'Nqi', '1 L', 7.9, 'u', 'Casablanca', [0.085, 0.27, 0.085], ['#f1e26a', '#0a57a8'], ['À diluer, jamais mélangée.', 'Dilute it, never mix it.', 'يخفف ولا يخلط أبدا.'], { l: ['band', 'sparkle', '#fff7b0', '#0a3f86', '#1d7fd0'] })
p('lessive', 'box', ['Lessive en poudre', 'Washing powder', 'مسحوق الغسيل'], 'Nqi', '2,5 kg', 54.9, 'u', 'Casablanca', [0.21, 0.29, 0.1], ['#0a57a8', '#ffd23f'], ['Parfum savon de Marseille.', 'Marseille soap scent.', 'برائحة صابون مرسيليا.'], { was: 64.9, l: ['split', 'sparkle', '#0a57a8', '#ffffff', '#ffd23f'] })
p('vaisselle', 'bottle', ['Liquide vaisselle citron', 'Lemon dish soap', 'سائل الأواني بالليمون'], 'Nqi', '750 ml', 13.9, 'u', 'Casablanca', [0.085, 0.24, 0.055], ['#c6dc2e', '#1c8a56'], ['Vient à bout du plat à tagine.', 'Beats even the tagine dish.', 'يقهر حتى طبق الطاجين.'], { l: ['medal', 'sparkle', '#eef8b0', '#2c5a10', '#7fb01e'] })
p('eponges', 'pack', ['Éponges x 6', 'Sponges x 6', 'إسفنج × 6'], 'Nqi', '6 pièces', 9.9, 'u', 'Casablanca', [0.2, 0.1, 0.08], ['#f7c62a', '#1c8a56'], ['Une face douce, une face courage.', 'One soft side, one brave side.', 'وجه ناعم ووجه شجاع.'], { l: ['stripe', 'sparkle', '#ffe27a', '#0f5c39', '#2f9a5c'] })
p('papier', 'pack', ['Papier hygiénique x 12', 'Toilet paper x 12', 'ورق صحي × 12'], 'Nqi', '12 rouleaux', 36.9, 'u', 'Kénitra', [0.32, 0.32, 0.2], ['#f4f8fc', '#5fa8e0'], ['Trois épaisseurs.', 'Three-ply.', 'ثلاث طبقات.'], { l: ['band', 'leaf', '#f2f9ff', '#1b4384', '#7fb8ea'] })

// ───────────────────────────── Hammam & beauté
dept = 'beaute'
p('savonnoir', 'tub', ['Savon noir à l’eucalyptus', 'Eucalyptus black soap', 'صابون بلدي'], 'Hammamia', '200 g', 24.9, 'u', 'Marrakech', [0.09, 0.07, 0.09], ['#4a3a1c', '#e8c04a'], ['Cinq minutes à la vapeur, puis le kessa.', 'Five minutes in steam, then the kessa.', 'خمس دقائق في البخار ثم الكيس.'], { l: ['zellige', 'olive', '#efe6cc', '#3a2c0c', '#9a7a2a'] })
p('ghassoul', 'bag', ['Ghassoul en poudre', 'Ghassoul clay', 'غاسول'], 'Hammamia', '250 g', 29, 'u', 'Missour', [0.13, 0.18, 0.06], ['#a88a6a', '#5a3a22'], ['Argile extraite au pied de l’Atlas, près de Missour.', 'Clay mined at the foot of the Atlas, near Missour.', 'طين يستخرج عند سفح الأطلس قرب ميسور.'], { l: ['arch', 'mountain', '#efe2d2', '#4a2c14', '#a87a4c'] })
p('eaurose', 'bottle', ['Eau de rose de Kelaa', 'Kelaa rose water', 'ماء الورد'], 'Hammamia', '250 ml', 35, 'u', 'Kelâat M’Gouna', [0.055, 0.2, 0.055], ['#f6c3cf', '#b0305a'], ['Distillée au mois de mai.', 'Distilled in May.', 'مقطر في شهر ماي.'], { t: 'tafilalet', l: ['arch', 'rose', '#fff0f4', '#8c1c44', '#e0668c'] })
p('huilecheveux', 'bottle', ['Huile d’argan cosmétique', 'Cosmetic argan oil', 'زيت أركان للتجميل'], 'Hammamia', '100 ml', 89, 'u', 'Essaouira', [0.045, 0.14, 0.045], ['#c8902c', '#2c1a08'], ['Pour les cheveux et les mains sèches.', 'For hair and dry hands.', 'للشعر واليدين الجافتين.'], { t: 'souss', l: ['medal', 'argan', '#fff6e0', '#5a2f08', '#d09a34'] })
p('shampoing', 'bottle', ['Shampoing henné', 'Henna shampoo', 'شامبو بالحناء'], 'Hammamia', '400 ml', 32.9, 'u', 'Tazarine', [0.075, 0.21, 0.05], ['#3f7a3c', '#e8c04a'], ['Reflets cuivrés, sans colorer.', 'Copper shine without dyeing.', 'لمعان نحاسي بلا صباغة.'], { was: 38.9, l: ['split', 'leaf', '#e4f2d8', '#1f4a1c', '#b0642c'] })

// ───────────────────────────── Maison
dept = 'maison'
p('tagine', 'tagine', ['Tagine en terre cuite', 'Clay tagine', 'طاجين طيني'], 'Fekhara', '28 cm', 75, 'u', 'Salé', [0.29, 0.24, 0.29], ['#b0562c', '#8c3d1a'], ['À faire tremper une nuit avant le premier feu.', 'Soak it overnight before first use.', 'ينقع ليلة قبل أول استعمال.'], { was: 95 })
p('theiere', 'teapot', ['Théière berrad', 'Berrad teapot', 'براد أتاي'], 'Nhas', '1 L', 149, 'u', 'Fès', [0.23, 0.22, 0.15], ['#cfd6dc', '#9aa4ad'], ['Le bec est fait pour verser de haut.', 'The spout is made for a high pour.', 'مصنوع للصب من الأعلى.'])
p('verres', 'glass', ['Verre à thé', 'Tea glass', 'كأس أتاي'], 'Beldi Verre', '1 pièce', 8, 'u', 'Casablanca', [0.06, 0.09, 0.06], ['#3f9a6a', '#e8c04a'], ['Verre recyclé, plein de petites bulles.', 'Recycled glass full of tiny bubbles.', 'زجاج معاد تدويره مليء بالفقاعات.'])
p('bolfes', 'bowl', ['Bol de Fès', 'Fez bowl', 'زلافة فاسية'], 'Fekhara', '14 cm', 45, 'u', 'Fès', [0.15, 0.08, 0.15], ['#f2f5fa', '#1f4fa3'], ['Peint à la main, pour la harira.', 'Hand-painted, for harira.', 'مرسومة باليد للحريرة.'])
p('couscoussier', 'jug', ['Couscoussier inox', 'Steel couscoussier', 'كسكاس إينوكس'], 'Nhas', '8 L', 249, 'u', 'Casablanca', [0.28, 0.33, 0.28], ['#c4ccd2', '#8a949c'], ['Pour douze convives, ou huit cousins.', 'Feeds twelve guests, or eight cousins.', 'لاثني عشر ضيفا أو ثمانية أبناء عمومة.'], { was: 299, l: ['band', 'star', '#dfe5ea', '#1b2c40', '#d62839'] })

export const PRODUCTS: readonly Product[] = all
const byId = new Map(all.map((x) => [x.id, x]))
export const productById = (id: string): Product | undefined => byId.get(id)
export const productsOf = (d: DeptId): Product[] => all.filter((x) => x.dept === d)
