import type {
  AttachmentId,
  CrosshairSettings,
  GameSettings,
  LocationId,
  PlayerSave,
  WeaponId,
  WeaponSaveState,
} from './types';
import { DEFAULT_CROSSHAIR, DEFAULT_SETTINGS } from './types';

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  role: string;
  unlockCost: number;
  baseDamage: number;
  headshotMult: number;
  pellets: number;
  baseRpm: number;
  auto: boolean;
  baseMag: number;
  baseReserve: number;
  baseReloadSec: number;
  spreadHip: number;
  spreadAds: number;
  recoilPitch: number;
  recoilYaw: number;
  adsFov: number;
  range: number;
  kickZ: number;
  kickPitch: number;
  muzzleColor: number;
  tracerLen: number;
  allowedAttachments: AttachmentId[];
}

export const WEAPON_CONFIGS: Record<WeaponId, WeaponConfig> = {
  pm_sil: {
    id: 'pm_sil',
    name: 'ПБ-9',
    role: 'Пистолет',
    unlockCost: 0,
    baseDamage: 34,
    headshotMult: 2.6,
    pellets: 1,
    baseRpm: 420,
    auto: false,
    baseMag: 12,
    baseReserve: 96,
    baseReloadSec: 0.92,
    spreadHip: 0.008,
    spreadAds: 0.0014,
    recoilPitch: 0.012,
    recoilYaw: 0.004,
    adsFov: 58,
    range: 100,
    kickZ: 0.06,
    kickPitch: 0.075,
    muzzleColor: 0xffe4a0,
    tracerLen: 5.0,
    allowedAttachments: ['optic', 'suppressor', 'ext_mag', 'laser'],
  },
  ak74m: {
    id: 'ak74m',
    name: 'АК-74М',
    role: 'Автомат',
    unlockCost: 0,
    baseDamage: 38,
    headshotMult: 2.35,
    pellets: 1,
    baseRpm: 620,
    auto: true,
    baseMag: 30,
    baseReserve: 210,
    baseReloadSec: 1.35,
    spreadHip: 0.012,
    spreadAds: 0.0018,
    recoilPitch: 0.014,
    recoilYaw: 0.006,
    adsFov: 48,
    range: 145,
    kickZ: 0.085,
    kickPitch: 0.068,
    muzzleColor: 0xffc04d,
    tracerLen: 7.5,
    allowedAttachments: ['optic', 'suppressor', 'ext_mag', 'laser'],
  },
  ks23: {
    id: 'ks23',
    name: 'КС-23',
    role: 'Дробовик',
    unlockCost: 260,
    baseDamage: 28,
    headshotMult: 1.75,
    pellets: 8,
    baseRpm: 92,
    auto: false,
    baseMag: 6,
    baseReserve: 48,
    baseReloadSec: 1.65,
    spreadHip: 0.062,
    spreadAds: 0.036,
    recoilPitch: 0.055,
    recoilYaw: 0.016,
    adsFov: 58,
    range: 46,
    kickZ: 0.155,
    kickPitch: 0.17,
    muzzleColor: 0xff8a2b,
    tracerLen: 4.5,
    allowedAttachments: ['optic', 'ext_mag', 'laser'],
  },
  rpk: {
    id: 'rpk',
    name: 'РПК-16',
    role: 'Пулемёт',
    unlockCost: 520,
    baseDamage: 42,
    headshotMult: 2.2,
    pellets: 1,
    baseRpm: 720,
    auto: true,
    baseMag: 60,
    baseReserve: 300,
    baseReloadSec: 1.95,
    spreadHip: 0.017,
    spreadAds: 0.003,
    recoilPitch: 0.012,
    recoilYaw: 0.008,
    adsFov: 50,
    range: 145,
    kickZ: 0.075,
    kickPitch: 0.055,
    muzzleColor: 0xffa633,
    tracerLen: 8.5,
    allowedAttachments: ['optic', 'suppressor', 'ext_mag', 'laser'],
  },
  svd: {
    id: 'svd',
    name: 'СВД-М',
    role: 'Снайперская винтовка',
    unlockCost: 340,
    baseDamage: 155,
    headshotMult: 3.2,
    pellets: 1,
    baseRpm: 56,
    auto: false,
    baseMag: 10,
    baseReserve: 60,
    baseReloadSec: 1.85,
    spreadHip: 0.04,
    spreadAds: 0.0002,
    recoilPitch: 0.048,
    recoilYaw: 0.006,
    adsFov: 18,
    range: 280,
    kickZ: 0.135,
    kickPitch: 0.14,
    muzzleColor: 0xfff3b0,
    tracerLen: 14.0,
    allowedAttachments: ['suppressor', 'ext_mag', 'laser'],
  },
};

export const WEAPON_ORDER: WeaponId[] = ['ak74m', 'pm_sil', 'ks23', 'rpk', 'svd'];

export const ATTACHMENT_META: Record<AttachmentId, { name: string; effect: string; cost: number }> = {
  optic: { name: 'Коллиматор', effect: 'Точность в прицеле +35%', cost: 110 },
  suppressor: { name: 'Глушитель', effect: 'Тихий выстрел, отдача -28%', cost: 140 },
  ext_mag: { name: 'Ув. магазин', effect: 'Патронов +40%', cost: 160 },
  laser: { name: 'Лазер ЛЦУ', effect: 'Разброс от бедра -32%', cost: 125 },
};

export const SHELTER_UPGRADES = {
  barricade: {
    name: 'Баррикада',
    maxLevel: 4,
    costs: [0, 140, 260, 420],
    hpByLevel: [240, 420, 660, 980],
    desc: [
      'Низкие блоки и колья. Хороший обзор.',
      'Фланги из мешков. Центр открыт.',
      'Стальной борт и ежи на земле.',
      'Колючка у земли. Максимум прочности.',
    ],
  },
  turret: {
    name: 'Ближние турели',
    maxLevel: 3,
    costs: [170, 290, 440],
    rangeByLevel: [0, 12.5, 14.0, 15.5],
    desc: [
      'Нет турелей.',
      '1 турель. Бьёт только вблизи (12.5 м).',
      '2 турели. Страхуют у баррикады (14 м).',
      '2 усиленные турели. Радиус 15.5 м.',
    ],
  },
  supply: {
    name: 'Склад',
    maxLevel: 3,
    costs: [140, 250, 390],
    desc: [
      'База: 2 гранаты, 1 аптечка.',
      '+1 граната, +25 макс. здоровья.',
      '+2 гранаты, +2 аптечки, +50 макс. здоровья.',
      '+3 гранаты, +3 аптечки, +75 макс. здоровья.',
    ],
  },
  mines: {
    name: 'Минное поле',
    maxLevel: 3,
    costs: [130, 230, 360],
    desc: [
      'Нет мин.',
      '3 мины на дороге.',
      '5 усиленных мин.',
      '7 тяжёлых мин.',
    ],
  },
  spotlight: {
    name: 'Прожекторы',
    maxLevel: 2,
    costs: [120, 240],
    desc: [
      'Обычный свет.',
      'Фара слева, лучше видно лес.',
      'Два прожектора, светлый сектор.',
    ],
  },
};

export interface AllyClassDef {
  id: 'rifleman' | 'shotgunner' | 'sniper';
  name: string;
  role: string;
  cost: number;
  damage: number;
  fireRate: number;
  burst: number;
  range: number;
  desc: string;
}

export const ALLY_CLASSES: AllyClassDef[] = [
  {
    id: 'rifleman',
    name: 'Гром',
    role: 'АК-74М',
    cost: 220,
    damage: 24,
    fireRate: 0.18,
    burst: 3,
    range: 30,
    desc: 'Короткие очереди по 3 патрона. Хорошо прикрывает фланги.',
  },
  {
    id: 'shotgunner',
    name: 'Медведь',
    role: 'КС-23',
    cost: 300,
    damage: 88,
    fireRate: 1.2,
    burst: 1,
    range: 17,
    desc: 'Тяжёлая броня и дробовик. Разбирает тех, кто подошёл близко.',
  },
  {
    id: 'sniper',
    name: 'Сокол',
    role: 'СВД-М',
    cost: 380,
    damage: 135,
    fireRate: 2.35,
    burst: 1,
    range: 42,
    desc: 'Редкие точные выстрелы по громилам и подрывникам.',
  },
];

export const DEFAULT_HUD_LAYOUT = {
  fire: { right: 18, bottom: 52, scale: 1.0 },
  ads: { right: 18, bottom: 150, scale: 1.0 },
  reload: { right: 74, bottom: 150, scale: 1.0 },
  grenade: { right: 130, bottom: 150, scale: 1.0 },
  jump: { right: 112, bottom: 96, scale: 1.0 },
  crouch: { right: 112, bottom: 50, scale: 1.0 },
};

export function loadHudLayout(): typeof DEFAULT_HUD_LAYOUT {
  try {
    const raw = localStorage.getItem('shelter_hud_layout_v1');
    if (!raw) return { ...DEFAULT_HUD_LAYOUT };
    const p = JSON.parse(raw) as Partial<typeof DEFAULT_HUD_LAYOUT>;
    return {
      fire: { ...DEFAULT_HUD_LAYOUT.fire, ...(p.fire || {}) },
      ads: { ...DEFAULT_HUD_LAYOUT.ads, ...(p.ads || {}) },
      reload: { ...DEFAULT_HUD_LAYOUT.reload, ...(p.reload || {}) },
      grenade: { ...DEFAULT_HUD_LAYOUT.grenade, ...(p.grenade || {}) },
      jump: { ...DEFAULT_HUD_LAYOUT.jump, ...(p.jump || {}) },
      crouch: { ...DEFAULT_HUD_LAYOUT.crouch, ...(p.crouch || {}) },
    };
  } catch {
    return { ...DEFAULT_HUD_LAYOUT };
  }
}

export function persistHudLayout(layout: typeof DEFAULT_HUD_LAYOUT): void {
  try {
    localStorage.setItem('shelter_hud_layout_v1', JSON.stringify(layout));
  } catch {
    // ignore
  }
}

export type SniperBiome = 'terminal' | 'office' | 'range' | 'depot' | 'hospital' | 'dam' | 'port' | 'citadel';
export type SniperMood = 'day' | 'dusk' | 'fog' | 'overcast' | 'night';

export interface RaidDef {
  id: LocationId;
  name: string;
  subtitle: string;
  kind: 'defense' | 'raid' | 'sniper' | 'assault';
  goalKills: number;
  rewardScrap: number;
  storyChapter: number;
  sniperIndex?: number;
  act?: number;
  biome?: SniperBiome;
  mood?: SniperMood;
  windX?: number; // m/s crosswind
  gravityFactor?: number;
  perchHeight?: number;
  targetDist?: number;
  guardCount?: number;
  heavyCount?: number;
  vipName?: string;
  alliesCount?: number;
  assaultIndex?: number;
  briefing: string;
}

const SNIPER_ACT_TITLES = [
  'Акт 1. Периметр',
  'Акт 2. Город',
  'Акт 3. Промзона',
  'Акт 4. Переправы',
  'Акт 5. Совет «Вектора»',
];

const SNIPER_SEEDS: {
  title: string;
  vip: string;
  biome: SniperBiome;
  mood: SniperMood;
  brief: string;
  vips?: number;
}[] = [
  // ACT 1: Perimeter (1-6)
  { title: 'Блокпост Юг', vip: 'Командир поста', biome: 'terminal', mood: 'day', brief: 'Держит проезд к городу. Сними его тихо с вышки, пока он не зашёл за ангар.' },
  { title: 'Склад топлива', vip: 'Старший смены', biome: 'depot', mood: 'day', brief: 'Проверяет цистерны. Следи за боковым ветром и бей в момент остановки.' },
  { title: 'КПП Лесной', vip: 'Инспектор охраны', biome: 'terminal', mood: 'overcast', brief: 'Ходит вдоль бетонного ограждения с рацией. Не зацепи охрану, иначе поднимется тревога.' },
  { title: 'Радиоузел', vip: 'Офицер связи', biome: 'range', mood: 'dusk', brief: 'На закате плохо видно силуэт. Жди, пока выйдет под прожектор.' },
  { title: 'Перегон', vip: 'Курьер «Вектора»', biome: 'depot', mood: 'fog', brief: 'Туман режет обзор. Лови дистанцию по дальномеру и делай поправку вверх.' },
  { title: 'Южный терминал', vip: 'Начальник охраны', biome: 'terminal', mood: 'night', brief: 'Финал первого акта. Усиленный пост под прожекторами, выстрел нужен чистый.' },

  // ACT 2: Ruined City (7-12)
  { title: 'Больничный двор', vip: 'Главврач отдела', biome: 'hospital', mood: 'overcast', brief: 'Вывозит пробы со двора клиники. Охрана на входах, окна короткие.' },
  { title: 'Офисный блок', vip: 'Финдиректор', biome: 'office', mood: 'dusk', brief: 'Оплачивает наёмников в секторе. Идёт от фургона к фасаду, жди паузу.' },
  { title: 'Перекрёсток', vip: 'Связник и старший', biome: 'office', mood: 'day', brief: 'Встреча во дворе между руинами. Убери обоих до конца переговоров.', vips: 2 },
  { title: 'Крыша архива', vip: 'Куратор записей', biome: 'hospital', mood: 'fog', brief: 'В тумане легко промахнуться из-за ветра. Задержи дыхание перед спуском.' },
  { title: 'Гаражный двор', vip: 'Логист конвоя', biome: 'depot', mood: 'night', brief: 'Ночная погрузка боеприпасов. Сильный боковой ветер, цель не стоит на месте.' },
  { title: 'Центральный двор', vip: 'Региональный куратор', biome: 'office', mood: 'dusk', brief: 'Закрывает городской узел «Вектора». Два тяжёлых бойца прикрывают спину.', vips: 1 },

  // ACT 3: Industrial Zone (13-18)
  { title: 'Полигон А', vip: 'Инженер испытаний', biome: 'range', mood: 'day', brief: 'Проверяет бронепластины на открытой площадке. Нужен точный выстрел в голову.' },
  { title: 'Ж/Д узел', vip: 'Диспетчер грузов', biome: 'depot', mood: 'overcast', brief: 'Движется вдоль эстакады. Бери упреждение по ходу движения.' },
  { title: 'Сектор контейнеров', vip: 'Двое командиров', biome: 'port', mood: 'fog', brief: 'Краны и контейнеры закрывают сектор. Поймай момент, когда оба на линии.', vips: 2 },
  { title: 'Пост насосной', vip: 'Глава техслужбы', biome: 'dam', mood: 'dusk', brief: 'Плотина шумит, но выстрел без глушителя всё равно выдаст позицию.' },
  { title: 'Холодный док', vip: 'Контрактник-офицер', biome: 'port', mood: 'night', brief: 'Резкий ветер с воды. Бери заметную поправку по сетке прицела.' },
  { title: 'Полигон Б', vip: 'Замдиректора по науке', biome: 'range', mood: 'overcast', brief: 'Две важные цели у испытательных стендов. Действуй аккуратно.', vips: 2 },

  // ACT 4: Bridges & Dams (19-24)
  { title: 'Восточный док', vip: 'Капитан охраны', biome: 'port', mood: 'day', brief: 'Контролирует баржи с реагентами. Большая дистанция, следи за падением пули.' },
  { title: 'Шлюз плотины', vip: 'Инспектор плотины', biome: 'dam', mood: 'fog', brief: 'Высокий перепад высоты. Помни про гравитацию на 90+ метрах.' },
  { title: 'Корпус «Дельта»', vip: 'Ведущий биолог', biome: 'hospital', mood: 'night', brief: 'Ночная смена. Двое охранников постоянно меняются местами.' },
  { title: 'Товарная станция', vip: 'Брокер и охрана', biome: 'depot', mood: 'dusk', brief: 'Передача ключей доступа. Сними обоих, пока не уехали.', vips: 2 },
  { title: 'Южный мол', vip: 'Начальник порта', biome: 'port', mood: 'overcast', brief: 'Сильный порывистый ветер. Стабилизируй прицел дыханием.' },
  { title: 'Плотина-2', vip: 'Командир спецгруппы', biome: 'dam', mood: 'night', brief: 'Опасная охрана быстро вычисляет вышку. Бей с первого выстрела.' },

  // ACT 5: Executive Council (25-30)
  { title: 'Резиденция', vip: 'Глава безопасности', biome: 'office', mood: 'dusk', brief: 'Отвечает за личную охрану руководства. Вышел на обход периметра.' },
  { title: 'База снабжения', vip: 'Два интенданта', biome: 'terminal', mood: 'fog', brief: 'Руководят эвакуацией корпорации. Нужно убрать обе цели.', vips: 2 },
  { title: 'Сектор «Зенит»', vip: 'Операционный директор', biome: 'citadel', mood: 'overcast', brief: 'Огромный двор цитадели. Дистанция свыше 100 метров, сильный ветер.' },
  { title: 'Внешнее кольцо', vip: 'Куратор наёмников', biome: 'range', mood: 'night', brief: 'Последний рубеж перед главным советом. Ночь, туман, максимум контроля.' },
  { title: 'Стены цитадели', vip: 'Два члена совета', biome: 'citadel', mood: 'dusk', brief: 'Оба в чёрных костюмах под защитой тяжёлых бойцов.', vips: 2 },
  { title: 'Цитадель. Финал', vip: 'Глава корпорации', biome: 'citadel', mood: 'night', brief: 'Последний контракт. Главный человек «Вектора» во дворе. Один точный выстрел.', vips: 1 },
];

export const SNIPER_MISSIONS: RaidDef[] = SNIPER_SEEDS.map((s, idx) => {
  const act = Math.floor(idx / 6) + 1;
  const dist = Math.round(48 + idx * 2.1);
  const windDir = idx % 2 === 0 ? 1 : -1;
  const windStrength = idx < 3 ? 0.6 + idx * 0.4 : Math.min(7.8, 1.4 + idx * 0.21);
  const windX = Math.round(windDir * windStrength * 10) / 10;
  return {
    id: `sniper_${idx + 1}` as LocationId,
    name: `${idx + 1}. ${s.title}`,
    subtitle: `Цель: ${s.vip}`,
    kind: 'sniper',
    goalKills: s.vips ?? 1,
    rewardScrap: 180 + idx * 22,
    storyChapter: Math.min(3, Math.floor(idx / 8)),
    sniperIndex: idx,
    act,
    biome: s.biome,
    mood: s.mood,
    windX,
    gravityFactor: 1.0 + idx * 0.015,
    perchHeight: 6.8 + (idx % 4) * 0.9,
    targetDist: dist,
    guardCount: Math.min(9, 2 + Math.floor(idx / 3.8)),
    heavyCount: Math.min(4, idx >= 5 ? 1 + Math.floor((idx - 5) / 7) : 0),
    vipName: s.vip,
    briefing: s.brief,
  };
});

export { SNIPER_ACT_TITLES };

export const ASSAULT_CHAPTER_MISSIONS: RaidDef[] = [
  {
    id: 'assault_factory',
    name: 'Глава 1. Цех №4',
    subtitle: 'Заводской корпус · Отряд 2 бойца',
    kind: 'assault',
    goalKills: 16,
    rewardScrap: 300,
    storyChapter: 0,
    assaultIndex: 0,
    alliesCount: 2,
    briefing: 'Завод захвачен охраной корпорации. Зайдите через главные ворота и зачистите четыре пролёта.',
  },
  {
    id: 'assault_metro',
    name: 'Глава 2. Станция «Северная»',
    subtitle: 'Подземное метро · Отряд 2 бойца',
    kind: 'assault',
    goalKills: 18,
    rewardScrap: 360,
    storyChapter: 1,
    assaultIndex: 1,
    alliesCount: 2,
    briefing: 'Старый переход ведёт к бункеру. Бой идёт вдоль перрона и вагонов при аварийном свете.',
  },
  {
    id: 'assault_bunker',
    name: 'Глава 3. Бункер-12',
    subtitle: 'Подземный бункер · Отряд 2 бойца',
    kind: 'assault',
    goalKills: 20,
    rewardScrap: 420,
    storyChapter: 1,
    assaultIndex: 2,
    alliesCount: 2,
    briefing: 'Узкие бетонные коридоры, гермодвери и тяжёлая охрана. Держись рядом с напарниками.',
  },
  {
    id: 'assault_lab',
    name: 'Глава 4. Биолаборатория',
    subtitle: 'Подземный комплекс · Отряд 2 бойца',
    kind: 'assault',
    goalKills: 22,
    rewardScrap: 490,
    storyChapter: 2,
    assaultIndex: 3,
    alliesCount: 2,
    briefing: 'Здесь началось заражение. Капсулы и стеклянные перегородки дают укрытие, но враги бьют с флангов.',
  },
  {
    id: 'assault_archive',
    name: 'Глава 5. Архив «Вектора»',
    subtitle: 'Серверный блок · Отряд 2 бойца',
    kind: 'assault',
    goalKills: 24,
    rewardScrap: 560,
    storyChapter: 2,
    assaultIndex: 4,
    alliesCount: 2,
    briefing: 'Две линии серверных залов и центральный двор. Нужно прорваться к ядру данных.',
  },
  {
    id: 'assault_hq',
    name: 'Глава 6. Подземный штаб',
    subtitle: 'Финал штурма · Отряд 2 бойца',
    kind: 'assault',
    goalKills: 28,
    rewardScrap: 680,
    storyChapter: 3,
    assaultIndex: 5,
    alliesCount: 2,
    briefing: 'Последний оплот корпорации под землёй. Тяжёлые бойцы держат каждый зал до конца.',
  },
];

export const ZOMBIE_RAIDS: RaidDef[] = [
  {
    id: 'gas_station',
    name: 'Рейд: АЗС',
    subtitle: 'Зачистка заражённых',
    kind: 'raid',
    goalKills: 16,
    rewardScrap: 240,
    storyChapter: 1,
    briefing: 'Старая заправка у развилки. Сбей 16 заражённых и забери лом.',
  },
  {
    id: 'bridge',
    name: 'Рейд: Мост',
    subtitle: 'Брошенный конвой',
    kind: 'raid',
    goalKills: 24,
    rewardScrap: 390,
    storyChapter: 2,
    briefing: 'Узкий мост через лес, забит броневиками и заражёнными. Пробей проход.',
  },
];

export const LOCATIONS: RaidDef[] = [
  {
    id: 'shelter',
    name: 'Шелтер',
    subtitle: 'Оборона бункера',
    kind: 'defense',
    goalKills: 0,
    rewardScrap: 0,
    storyChapter: 0,
    briefing: 'Заражённые идут из леса по дороге. Держи баррикаду, прокачивай ближние турели и копи лом.',
  },
  ...SNIPER_MISSIONS,
  ...ASSAULT_CHAPTER_MISSIONS,
  ...ZOMBIE_RAIDS,
];

export const ASSAULT_MISSIONS = [...ASSAULT_CHAPTER_MISSIONS, ...ZOMBIE_RAIDS];

export const STORY_DISPATCHES = [
  'После вспышки «Вектор» закрыл периметр и бросил город. Выходим на их руководство по цепочке: от охраны на постах до совета директоров.',
  'Улики с блокпостов вывели в городские дворы. Там сидят те, кто оплачивал наёмников и вывозил пробы.',
  'Промзона и портовые склады обеспечивают корпорацию оружием и реагентами. Зачищаем весь узел.',
  'Впереди цитадель и подземный штаб. Пора закрыть эту историю.',
];

export function computeWeaponStats(id: WeaponId, state: WeaponSaveState) {
  const cfg = WEAPON_CONFIGS[id];
  const hasOptic = id === 'svd' ? true : Boolean(state.attachments.optic && state.equippedAttachments.optic);
  const hasSup = Boolean(state.attachments.suppressor && state.equippedAttachments.suppressor);
  const hasExt = Boolean(state.attachments.ext_mag && state.equippedAttachments.ext_mag);
  const hasLaser = Boolean(state.attachments.laser && state.equippedAttachments.laser);

  const damage = Math.round(cfg.baseDamage * (1 + (state.dmgLevel - 1) * 0.22));
  const rpm = Math.round(cfg.baseRpm * (1 + (state.rateLevel - 1) * 0.1));
  const reloadSec = Math.max(0.55, cfg.baseReloadSec * (1 - (state.reloadLevel - 1) * 0.11));
  const magSize = Math.round(cfg.baseMag * (hasExt ? 1.4 : 1));
  const spreadHip = cfg.spreadHip * (hasLaser ? 0.68 : 1);
  const spreadAds = cfg.spreadAds * (hasOptic && id !== 'svd' ? 0.6 : 1);
  const recoilPitch = cfg.recoilPitch * (hasSup ? 0.72 : 1);
  const recoilYaw = cfg.recoilYaw * (hasSup ? 0.72 : 1);

  return {
    damage,
    headshotMult: cfg.headshotMult,
    pellets: cfg.pellets,
    rpm,
    auto: cfg.auto,
    magSize,
    reserve: cfg.baseReserve + (hasExt ? cfg.baseMag : 0),
    reloadSec,
    spreadHip,
    spreadAds,
    recoilPitch,
    recoilYaw,
    adsFov: id === 'svd' ? cfg.adsFov : hasOptic ? cfg.adsFov - 6 : cfg.adsFov,
    range: cfg.range,
    kickZ: cfg.kickZ * (hasSup ? 0.78 : 1),
    kickPitch: cfg.kickPitch * (hasSup ? 0.76 : 1),
    hasOptic,
    hasSup,
    hasExt,
    hasLaser,
  };
}

function defaultWeaponState(unlocked: boolean): WeaponSaveState {
  return {
    unlocked,
    dmgLevel: 1,
    rateLevel: 1,
    reloadLevel: 1,
    attachments: { optic: false, suppressor: false, ext_mag: false, laser: false },
    equippedAttachments: { optic: false, suppressor: false, ext_mag: false, laser: false },
  };
}

export function createDefaultSave(): PlayerSave {
  return {
    scrap: 140,
    wave: 1,
    bestWave: 1,
    totalKills: 0,
    storyStage: 0,
    sniperStage: 0,
    assaultStage: 0,
    completedRaids: [],
    shelter: {
      barricadeLevel: 1,
      turretLevel: 0,
      supplyLevel: 0,
      minesLevel: 0,
      spotlightLevel: 0,
      unlockedAllies: [],
      selectedAlly: 'none',
    },
    weapons: {
      pm_sil: defaultWeaponState(true),
      ak74m: defaultWeaponState(true),
      ks23: defaultWeaponState(false),
      rpk: defaultWeaponState(false),
      svd: defaultWeaponState(false),
    },
    selectedWeapon: 'ak74m',
  };
}

export function loadPlayerSave(): PlayerSave {
  try {
    const raw = localStorage.getItem('shelter_save_v1');
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const def = createDefaultSave();
    return {
      scrap: typeof parsed.scrap === 'number' && Number.isFinite(parsed.scrap) ? Math.max(0, Math.floor(parsed.scrap)) : def.scrap,
      wave: typeof parsed.wave === 'number' && parsed.wave >= 1 ? Math.floor(parsed.wave) : 1,
      bestWave: typeof parsed.bestWave === 'number' && parsed.bestWave >= 1 ? Math.floor(parsed.bestWave) : 1,
      totalKills: typeof parsed.totalKills === 'number' ? Math.max(0, Math.floor(parsed.totalKills)) : 0,
      storyStage: typeof parsed.storyStage === 'number' ? Math.max(0, Math.min(3, Math.floor(parsed.storyStage))) : 0,
      sniperStage: typeof parsed.sniperStage === 'number' ? Math.max(0, Math.min(30, Math.floor(parsed.sniperStage))) : 0,
      assaultStage: typeof parsed.assaultStage === 'number' ? Math.max(0, Math.min(6, Math.floor(parsed.assaultStage))) : 0,
      completedRaids: Array.isArray(parsed.completedRaids) ? parsed.completedRaids : [],
      shelter: {
        barricadeLevel: typeof parsed.shelter?.barricadeLevel === 'number' ? Math.max(1, Math.min(4, parsed.shelter.barricadeLevel)) : 1,
        turretLevel: typeof parsed.shelter?.turretLevel === 'number' ? Math.max(0, Math.min(3, parsed.shelter.turretLevel)) : 0,
        supplyLevel: typeof parsed.shelter?.supplyLevel === 'number' ? Math.max(0, Math.min(3, parsed.shelter.supplyLevel)) : 0,
        minesLevel: typeof parsed.shelter?.minesLevel === 'number' ? Math.max(0, Math.min(3, parsed.shelter.minesLevel)) : 0,
        spotlightLevel: typeof parsed.shelter?.spotlightLevel === 'number' ? Math.max(0, Math.min(2, parsed.shelter.spotlightLevel)) : 0,
        unlockedAllies: Array.isArray(parsed.shelter?.unlockedAllies) ? parsed.shelter!.unlockedAllies : [],
        selectedAlly:
          parsed.shelter?.selectedAlly === 'rifleman' ||
          parsed.shelter?.selectedAlly === 'shotgunner' ||
          parsed.shelter?.selectedAlly === 'sniper' ||
          parsed.shelter?.selectedAlly === 'none'
            ? parsed.shelter.selectedAlly
            : 'none',
      },
      weapons: {
        pm_sil: { ...def.weapons.pm_sil, ...(parsed.weapons?.pm_sil || {}) },
        ak74m: { ...def.weapons.ak74m, ...(parsed.weapons?.ak74m || {}) },
        ks23: { ...def.weapons.ks23, ...(parsed.weapons?.ks23 || {}) },
        rpk: { ...def.weapons.rpk, ...(parsed.weapons?.rpk || {}) },
        svd: { ...def.weapons.svd, ...(parsed.weapons?.svd || {}) },
      },
      selectedWeapon: parsed.selectedWeapon && parsed.selectedWeapon in WEAPON_CONFIGS ? parsed.selectedWeapon : 'ak74m',
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistPlayerSave(save: PlayerSave): void {
  try {
    localStorage.setItem('shelter_save_v1', JSON.stringify(save));
  } catch {
    // ignore storage errors
  }
}

function parseCrosshair(raw: unknown): CrosshairSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CROSSHAIR };
  const c = raw as Partial<CrosshairSettings>;
  const style = c.style === 'cross' || c.style === 'dot' || c.style === 'circle' || c.style === 'tshape' ? c.style : DEFAULT_CROSSHAIR.style;
  return {
    style,
    color: typeof c.color === 'string' && c.color.startsWith('#') ? c.color : DEFAULT_CROSSHAIR.color,
    size: typeof c.size === 'number' ? Math.max(4, Math.min(20, c.size)) : DEFAULT_CROSSHAIR.size,
    gap: typeof c.gap === 'number' ? Math.max(0, Math.min(18, c.gap)) : DEFAULT_CROSSHAIR.gap,
    thickness: typeof c.thickness === 'number' ? Math.max(1, Math.min(4, c.thickness)) : DEFAULT_CROSSHAIR.thickness,
    centerDot: typeof c.centerDot === 'boolean' ? c.centerDot : DEFAULT_CROSSHAIR.centerDot,
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem('shelter_settings_v1');
    if (!raw) return { ...DEFAULT_SETTINGS, crosshair: { ...DEFAULT_CROSSHAIR } };
    const p = JSON.parse(raw) as Partial<GameSettings>;
    return {
      fpsTarget: p.fpsTarget === 60 || p.fpsTarget === 90 || p.fpsTarget === 120 || p.fpsTarget === 'auto' ? p.fpsTarget : 'auto',
      quality: p.quality === 'low' || p.quality === 'balanced' || p.quality === 'crisp' ? p.quality : 'balanced',
      sensitivity: typeof p.sensitivity === 'number' && Number.isFinite(p.sensitivity) ? Math.max(0.3, Math.min(2.6, p.sensitivity)) : 1.0,
      soundEnabled: typeof p.soundEnabled === 'boolean' ? p.soundEnabled : true,
      touchEnabled: typeof p.touchEnabled === 'boolean' ? p.touchEnabled : false,
      floatingJoystick: typeof p.floatingJoystick === 'boolean' ? p.floatingJoystick : false,
      showFps: typeof p.showFps === 'boolean' ? p.showFps : true,
      crosshair: parseCrosshair(p.crosshair),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, crosshair: { ...DEFAULT_CROSSHAIR } };
  }
}

export function persistSettings(s: GameSettings): void {
  try {
    localStorage.setItem('shelter_settings_v1', JSON.stringify(s));
  } catch {
    // ignore
  }
}
