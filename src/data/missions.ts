import type { MissionSpec, TerroirId } from '../core/cart.ts'
import type { Motif, Text3 } from './products.ts'

export interface Mission extends MissionSpec {
  name: Text3
  /** The note left on the fridge. */
  brief: Text3
  /** What happens once everybody is served. */
  epilogue: Text3
  motif: Motif
  color: string
}

const m = (id: string, motif: Motif, color: string, budget: number, items: string[], name: Text3, brief: Text3, epilogue: Text3): Mission => ({
  id, motif, color, budget: budget * 100, items, name, brief, epilogue,
})

export const MISSIONS: readonly Mission[] = [
  m('ftour', 'teapot', '#0f7a4b', 145, ['msemen', 'baghrir', 'amlou', 'beurre', 'menthe', 'gunpowder', 'lait'],
    ['Petit-déj du dimanche', 'Sunday breakfast', 'فطور الأحد'],
    ['Toute la maison dort encore. Ramène de quoi les réveiller en douceur.', 'The whole house is asleep. Bring back something worth waking up for.', 'البيت كله نائم. أحضر ما يوقظهم بلطف.'],
    ['Le msemen n’a pas eu le temps de refroidir. Il en manque déjà deux.', 'The msemen never had time to cool. Two are already missing.', 'لم يبرد المسمن بعد، واختفت منه قطعتان.']),
  m('couscous', 'wheat', '#c2261f', 65, ['couscousmoyen', 'carotte', 'courgette', 'navet', 'potiron', 'poischiches', 'lben'],
    ['Couscous du vendredi', 'Friday couscous', 'كسكس الجمعة'],
    ['Khalti arrive à treize heures. Sept légumes ? Quatre suffiront, mais n’oublie pas le lben.', 'Auntie arrives at one. Seven vegetables? Four will do, but do not forget the lben.', 'خالتي تصل في الواحدة. أربع خضر تكفي، لكن لا تنس اللبن.'],
    ['Le plat est revenu vide. Khalti a demandé qui avait fait les courses.', 'The dish came back empty. Auntie asked who did the shopping.', 'عاد الطبق فارغا، وسألت خالتي من تسوق.']),
  m('invites', 'leaf', '#0a57a8', 190, ['gunpowder', 'menthe', 'qaleb', 'chebakia', 'kaab', 'verres', 'fleuroranger'],
    ['Des invités ce soir', 'Guests tonight', 'ضيوف هذا المساء'],
    ['Ils passent « juste cinq minutes ». Prévois donc pour trois heures.', 'They are coming “just for five minutes”. So plan for three hours.', 'سيأتون «خمس دقائق فقط»، فاستعد لثلاث ساعات.'],
    ['Ils sont repartis à minuit, avec une assiette de kaab el ghzal sous le bras.', 'They left at midnight with a plate of kaab el ghzal.', 'غادروا عند منتصف الليل ومعهم طبق كعب الغزال.']),
  m('harira', 'tomato', '#d1481f', 190, ['tomate', 'coriandre', 'lentilles', 'poischiches', 'concentre', 'dattes', 'chebakia', 'oeufs'],
    ['La harira de Mama', 'Mama’s harira', 'حريرة ماما'],
    ['Elle a dit « comme d’habitude ». Voilà la liste que tu aurais dû connaître par cœur.', 'She said “the usual”. Here is the list you should know by heart.', 'قالت «كالعادة». هذه هي اللائحة التي كان عليك حفظها.'],
    ['Elle a goûté, rajouté du sel, puis souri. C’est gagné.', 'She tasted it, added salt, then smiled. You did it.', 'ذاقت وأضافت الملح ثم ابتسمت. لقد نجحت.']),
  m('ifrane', 'mountain', '#2f9e44', 70, ['khobz', 'triangle', 'thon', 'chipssel', 'clementine', 'eau15', 'gaufrette'],
    ['Pique-nique à Ifrane', 'Picnic in Ifrane', 'نزهة في إفران'],
    ['Départ à sept heures, retour quand les singes auront tout mangé.', 'Leaving at seven, back once the macaques have eaten everything.', 'الانطلاق في السابعة والعودة حين تأكل القردة كل شيء.'],
    ['Les magots ont eu les chips. Le reste a été défendu avec bravoure.', 'The macaques got the crisps. The rest was bravely defended.', 'أخذت القردة الشيبس، ودافعنا عن الباقي بشجاعة.']),
  m('hammam', 'rose', '#b0305a', 205, ['savonnoir', 'ghassoul', 'eaurose', 'huilecheveux', 'orange', 'eau50'],
    ['Après-midi hammam', 'Hammam afternoon', 'عشية الحمام'],
    ['Rien de compliqué : de la vapeur, du temps et ces six choses.', 'Nothing complicated: steam, time and these six things.', 'لا شيء معقد: بخار ووقت وهذه الأشياء الستة.'],
    ['Peau neuve, orange pressée. Personne ne répond au téléphone.', 'New skin, fresh orange juice. Nobody is answering the phone.', 'بشرة جديدة وعصير برتقال، ولا أحد يجيب على الهاتف.']),
]

export const missionById = (id: string | null): Mission | undefined => MISSIONS.find((x) => x.id === id)

export interface Terroir {
  id: TerroirId
  name: Text3
  place: Text3
  story: Text3
  harvest: Text3
  color: string
}

export const TERROIRS: readonly Terroir[] = [
  {
    id: 'meknes', color: '#7f9427',
    name: ['L’oliveraie', 'The olive grove', 'بستان الزيتون'], place: ['Meknès', 'Meknes', 'مكناس'],
    story: ['On récolte la Picholine marocaine d’octobre à janvier. Le moulin la presse le jour même.', 'Moroccan Picholine is picked from October to January. The mill presses it the same day.', 'تجنى البيشولين المغربية من أكتوبر إلى يناير وتعصر في اليوم نفسه.'],
    harvest: ['paniers d’olives', 'olive baskets', 'سلال زيتون'],
  },
  {
    id: 'tafilalet', color: '#c8781e',
    name: ['La palmeraie', 'The palm grove', 'واحة النخيل'], place: ['Tafilalet', 'Tafilalet', 'تافيلالت'],
    story: ['Sous les palmiers d’Erfoud, l’eau arrive par des canaux partagés entre voisins.', 'Beneath the palms of Erfoud, water arrives through channels shared by neighbours.', 'تحت نخيل أرفود يصل الماء عبر سواقي يتقاسمها الجيران.'],
    harvest: ['régimes de dattes', 'date bunches', 'عراجين تمر'],
  },
  {
    id: 'souss', color: '#c8901c',
    name: ['L’arganeraie', 'The argan forest', 'غابة الأركان'], place: ['Souss', 'Souss', 'سوس'],
    story: ['L’arganier sauvage pousse presque uniquement ici. Il faut environ trente kilos de fruits pour un litre d’huile.', 'Wild argan trees grow almost nowhere else. A litre of oil takes around thirty kilos of fruit.', 'يكاد الأركان البري لا ينمو إلا هنا. يحتاج لتر الزيت إلى نحو ثلاثين كيلوغراما من الثمار.'],
    harvest: ['paniers d’argan', 'argan baskets', 'سلال أركان'],
  },
  {
    id: 'atlas', color: '#1d7fd0',
    name: ['La source', 'The spring', 'العين'], place: ['Moyen Atlas', 'Middle Atlas', 'الأطلس المتوسط'],
    story: ['La neige fond, traverse la roche sous les cèdres et ressort claire des années plus tard.', 'Snow melts, seeps through rock beneath the cedars and comes out clear years later.', 'يذوب الثلج ويعبر الصخر تحت الأرز ليخرج صافيا بعد سنوات.'],
    harvest: ['cruches d’eau', 'water jugs', 'جرار ماء'],
  },
]
export const terroirById = (id: TerroirId): Terroir => TERROIRS.find((x) => x.id === id)!
