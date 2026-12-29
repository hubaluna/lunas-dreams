import type {
  DieValue,
  FloraKind,
  HallDef,
  HallKind,
  KnowledgeDef,
  PhaseGoalDef,
  Tile,
  ZoneType,
} from './types';

export interface ZoneMeta {
  type: ZoneType;
  name: string;
  shortName: string;
  fill: string;
  fillDark: string;
  border: string;
  glow: string;
  text: string;
  shortRule: string;
  fullRule: string;
}

export const ZONE_LIST: ZoneType[] = [
  'observatory',
  'greenhouse',
  'pool',
  'hall',
  'workshop',
  'knowledge',
];

export const ZONES: Record<ZoneType, ZoneMeta> = {
  observatory: {
    type: 'observatory',
    name: 'Обсерваторія',
    shortName: 'Обсерв.',
    fill: '#B58E43',
    fillDark: '#3A2E16',
    border: '#E2C178',
    glow: 'rgba(226, 193, 120, 0.45)',
    text: '#F7E7BE',
    shortRule: 'Бонусна дія 1–6 + Луна +1',
    fullRule:
      'Миттєво дає вільну бонусну дію будь-якого номіналу (1–6) та підкликає Луну на +1 крок у твій бік.',
  },
  greenhouse: {
    type: 'greenhouse',
    name: 'Оранжерея',
    shortName: 'Оранж.',
    fill: '#1F5E4B',
    fillDark: '#0F2A22',
    border: '#47A888',
    glow: 'rgba(71, 168, 136, 0.42)',
    text: '#B8ECDA',
    shortRule: 'Комбо однакових видів у регіоні',
    fullRule:
      'Містить 2, 3 або 4 екземпляри одного виду (Орхідея, Сова, Метелик, Олень). Дає очки за себе + усі екземпляри цього ж виду у межах того самого зеленого регіону.',
  },
  pool: {
    type: 'pool',
    name: 'Озеро Снів',
    shortName: 'Озеро',
    fill: '#1D4B6B',
    fillDark: '#0D2333',
    border: '#4F97C7',
    glow: 'rgba(79, 151, 199, 0.42)',
    text: '#BDDEF4',
    shortRule: 'Забери Есенції + Ініціатива +1',
    fullRule:
      'Забирає всі Зоряні Есенції з обраного сектору (1–6) та рухає тебе на +1 крок на Треку Ініціативи (при обгоні суперника — Луна +1).',
  },
  hall: {
    type: 'hall',
    name: 'Скляний Зал',
    shortName: 'Зал',
    fill: '#64707D',
    fillDark: '#1E252D',
    border: '#B4C0CC',
    glow: 'rgba(180, 192, 204, 0.42)',
    text: '#E4EAF0',
    shortRule: 'Миттєвий комбо-ефект (без дублів)',
    fullRule:
      '8 унікальних типів миттєвих ефектів. У межах одного срібного регіону не можна ставити два однакові типи Залів (якщо немає K01).',
  },
  workshop: {
    type: 'workshop',
    name: 'Майстерня',
    shortName: 'Майст.',
    fill: '#583B69',
    fillDark: '#23162B',
    border: '#A379BC',
    glow: 'rgba(163, 121, 188, 0.42)',
    text: '#DFC9EE',
    shortRule: '+1 Монета наприкінці кожної фази',
    fullRule:
      'Пасивний дохід: наприкінці кожної фази приносить +1 Місячну монету (та додатково +1 Зоряний пил, якщо маєш K02).',
  },
  knowledge: {
    type: 'knowledge',
    name: 'Кабінет Знань',
    shortName: 'Знання',
    fill: '#6D2332',
    fillDark: '#2B0E14',
    border: '#C45A6F',
    glow: 'rgba(196, 90, 111, 0.42)',
    text: '#F3C5CE',
    shortRule: 'Постійне правило або фінальна ціль',
    fullRule:
      '26 унікальних плиток: 14 дають постійні переваги до кінця партії, а 12 приносять великі фінальні очки.',
  },
};

export const FLORA_META: Record<FloraKind, { name: string; color: string }> = {
  orchid: { name: 'Орхідея', color: '#D498C6' },
  owl: { name: 'Біла Сова', color: '#EFE7D8' },
  butterfly: { name: 'Метелик', color: '#78C7E8' },
  stag: { name: 'Олень', color: '#D9BC7A' },
};

export const ESSENCE_NAMES: Record<DieValue, { name: string; color: string }> = {
  1: { name: 'Бурштин', color: '#E0A458' },
  2: { name: 'Смарагд', color: '#58BA93' },
  3: { name: 'Сапфір', color: '#5CA7DC' },
  4: { name: 'Аметист', color: '#AE7ED0' },
  5: { name: 'Гранат', color: '#CF6277' },
  6: { name: 'Перлина', color: '#DCE3EB' },
};

export const HALL_DEFS: Record<HallKind, HallDef> = {
  chest: {
    kind: 'chest',
    name: 'Скриня',
    shortText: '+4 Зоряного пилу',
    description: 'Миттєво отримуєш 4 одиниці Зоряного пилу для зміни значень кубиків.',
  },
  treasury: {
    kind: 'treasury',
    name: 'Скарбниця',
    shortText: '+2 Місячні монети',
    description: 'Миттєво отримуєш 2 Місячні монети для покупок на Затьмареному ринку.',
  },
  atelier: {
    kind: 'atelier',
    name: 'Ательє',
    shortText: 'Безкоштовний продаж',
    description: 'Миттєво продай усі Есенції одного будь-якого виду (1–6) без витрати кубика.',
  },
  portal: {
    kind: 'portal',
    name: 'Портал',
    shortText: 'Постав Скляний Зал',
    description: 'Миттєво безкоштовно побудуй будь-який Скляний Зал зі свого Резерву.',
  },
  dome: {
    kind: 'dome',
    name: 'Купол',
    shortText: 'Постав Обсерв./Майст./Знання',
    description:
      'Миттєво безкоштовно побудуй Обсерваторію, Майстерню або Кабінет Знань зі свого Резерву.',
  },
  terrace: {
    kind: 'terrace',
    name: 'Тераса',
    shortText: 'Постав Озеро/Оранжерею',
    description: 'Миттєво безкоштовно побудуй Озеро Снів або Оранжерею зі свого Резерву.',
  },
  lunaTower: {
    kind: 'lunaTower',
    name: 'Вежа Луни',
    shortText: 'Постав будь-яку плитку',
    description: 'Миттєво безкоштовно побудуй будь-яку плитку зі свого Резерву.',
  },
  lighthouse: {
    kind: 'lighthouse',
    name: 'Маяк',
    shortText: '+4 очки та Луна +1',
    description: 'Миттєво приносить +4 переможні очки та підкликає Луну на +1 крок у твій бік.',
  },
};

export const HALL_KINDS: HallKind[] = [
  'chest',
  'treasury',
  'atelier',
  'portal',
  'dome',
  'terrace',
  'lunaTower',
  'lighthouse',
];

export const KNOWLEDGE_DEFS: Record<string, KnowledgeDef> = {
  K01: {
    id: 'K01',
    name: 'Дзеркало Симетрії',
    kind: 'passive',
    microBadge: 'Дублі Залів',
    shortText: 'Дублі Залів дозволені',
    description: 'Можна будувати однакові типи Скляних Залів у межах одного срібного регіону.',
  },
  K02: {
    id: 'K02',
    name: 'Алхімія Пилу',
    kind: 'passive',
    microBadge: '+1✦ Майст.',
    shortText: 'Майстерні: +1 пил у фазу',
    description: 'Наприкінці кожної фази кожна твоя Майстерня додатково дає +1 Зоряний пил.',
  },
  K03: {
    id: 'K03',
    name: 'Золота Вага',
    kind: 'passive',
    microBadge: '+2● Продаж',
    shortText: 'Продаж: +2 монети',
    description: 'Кожен продаж Есенцій приносить +2 Місячні монети замість +1.',
  },
  K04: {
    id: 'K04',
    name: 'Зоряний Обмін',
    kind: 'passive',
    microBadge: '+1✦ Продаж',
    shortText: 'Продаж: +1 пил',
    description: 'Кожен продаж Есенцій додатково приносить +1 Зоряний пил.',
  },
  K05: {
    id: 'K05',
    name: 'Подвійний Приплив',
    kind: 'passive',
    microBadge: '2× Сектори',
    shortText: 'Озеро бере 2 сектори',
    description:
      'Побудувавши Озеро Снів, забираєш Есенції одразу з двох сусідніх секторів (по колу 1–6).',
  },
  K06: {
    id: 'K06',
    name: 'Ключ Затьмарення',
    kind: 'passive',
    microBadge: 'Покуп. всюди',
    shortText: 'Покупка будь-де (2 монети)',
    description:
      'Раз на хід за 2 монети можеш купити плитку не лише з Затьмареного ринку, а з будь-якого сектору 1–6.',
  },
  K07: {
    id: 'K07',
    name: 'Роса Оранжереї',
    kind: 'passive',
    microBadge: '+1 Флора',
    shortText: '+1 флора при підрахунку',
    description:
      'Кожна твоя побудована Оранжерея рахується так, ніби має +1 додатковий екземпляр свого виду.',
  },
  K08: {
    id: 'K08',
    name: 'Лінза Хроноса',
    kind: 'passive',
    microBadge: '±2 за 1✦',
    shortText: '1 пил = ±2 до кубика',
    description: 'Кожна витрачена одиниця Зоряного пилу може змінити кубик на ±1 або ±2 (по колу).',
  },
  K09: {
    id: 'K09',
    name: 'Креслення Залів',
    kind: 'passive',
    microBadge: '±1 Зали',
    shortText: '±1 на Скляні Зали',
    description: 'При будівництві Скляного Залу маєш безкоштовну корекцію кубика ±1.',
  },
  K10: {
    id: 'K10',
    name: 'Атлас Вод і Садів',
    kind: 'passive',
    microBadge: '±1 Сад/Оз.',
    shortText: '±1 на Озеро / Оранжерею',
    description: 'При будівництві Озера Снів або Оранжереї маєш безкоштовну корекцію кубика ±1.',
  },
  K11: {
    id: 'K11',
    name: 'Печатка Сводів',
    kind: 'passive',
    microBadge: '±1 Вежі',
    shortText: '±1 на Обс./Майст./Знання',
    description:
      'При будівництві Обсерваторії, Майстерні або Кабінету Знань маєш безкоштовне ±1.',
  },
  K12: {
    id: 'K12',
    name: 'Око Астролябії',
    kind: 'passive',
    microBadge: '±1 Ринок',
    shortText: '±1 при взятті з ринку',
    description: 'Коли береш плитку зі звичайного сектору ринку, маєш безкоштовну корекцію ±1.',
  },
  K13: {
    id: 'K13',
    name: 'Дар Селени',
    kind: 'passive',
    microBadge: 'Пил +1●',
    shortText: 'Збір пилу: +1 монета',
    description: 'Дія «+2 Зоряного пилу» додатково приносить +1 Місячну монету.',
  },
  K14: {
    id: 'K14',
    name: 'Потік Зірок',
    kind: 'passive',
    microBadge: '+4✦ Пил',
    shortText: 'Збір пилу: +4 замість +2',
    description: 'Дія «Зібрати Зоряний пил» приносить +4 пилу замість +2.',
  },
  K15: {
    id: 'K15',
    name: 'Колекція Есенцій',
    kind: 'endgame',
    microBadge: '+3/Вид',
    shortText: '+3 за вид проданих',
    description: 'У фіналі: +3 очки за кожен унікальний вид (1–6) проданих тобою Есенцій.',
  },
  K16: {
    id: 'K16',
    name: 'Кодекс Скринь',
    kind: 'endgame',
    microBadge: '+4 Скриня',
    shortText: '+4 за кожну Скриню',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Скриня».',
  },
  K17: {
    id: 'K17',
    name: 'Кодекс Скарбниць',
    kind: 'endgame',
    microBadge: '+4 Скарб.',
    shortText: '+4 за кожну Скарбницю',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Скарбниця».',
  },
  K18: {
    id: 'K18',
    name: 'Кодекс Ательє',
    kind: 'endgame',
    microBadge: '+4 Ательє',
    shortText: '+4 за кожне Ательє',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Ательє».',
  },
  K19: {
    id: 'K19',
    name: 'Кодекс Порталів',
    kind: 'endgame',
    microBadge: '+4 Портал',
    shortText: '+4 за кожен Портал',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Портал».',
  },
  K20: {
    id: 'K20',
    name: 'Кодекс Куполів',
    kind: 'endgame',
    microBadge: '+4 Купол',
    shortText: '+4 за кожен Купол',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Купол».',
  },
  K21: {
    id: 'K21',
    name: 'Кодекс Терас',
    kind: 'endgame',
    microBadge: '+4 Тераса',
    shortText: '+4 за кожну Терасу',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Тераса».',
  },
  K22: {
    id: 'K22',
    name: 'Кодекс Веж Луни',
    kind: 'endgame',
    microBadge: '+4 Вежа',
    shortText: '+4 за кожну Вежу Луни',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Вежа Луни».',
  },
  K23: {
    id: 'K23',
    name: 'Кодекс Маяків',
    kind: 'endgame',
    microBadge: '+4 Маяк',
    shortText: '+4 за кожен Маяк',
    description: 'У фіналі: +4 очки за кожен побудований Скляний Зал «Маяк».',
  },
  K24: {
    id: 'K24',
    name: 'Трактат Обсерваторій',
    kind: 'endgame',
    microBadge: '+4 Обсерв.',
    shortText: '+4 за кожну Обсерв.',
    description: 'У фіналі: +4 очки за кожну побудовану Обсерваторію (включно зі стартовою).',
  },
  K25: {
    id: 'K25',
    name: 'Трактат Майстерень',
    kind: 'endgame',
    microBadge: '+4 Майст.',
    shortText: '+4 за кожну Майстерню',
    description: 'У фіналі: +4 очки за кожну побудовану Майстерню.',
  },
  K26: {
    id: 'K26',
    name: 'Трактат Сузірʼїв',
    kind: 'endgame',
    microBadge: '+2 Регіон',
    shortText: '+2 за закритий регіон',
    description: 'У фіналі: +2 очки за кожен повністю закритий регіон на твоїй карті.',
  },
};

export const KNOWLEDGE_HALL_MAP: Record<string, HallKind> = {
  K16: 'chest',
  K17: 'treasury',
  K18: 'atelier',
  K19: 'portal',
  K20: 'dome',
  K21: 'terrace',
  K22: 'lunaTower',
  K23: 'lighthouse',
};

export const PHASE_GOAL_DEFS: PhaseGoalDef[] = [
  { id: 'mostBuiltThisPhase', name: 'Будівничий Фази', shortText: 'Найбільше побудовано у цій фазі' },
  { id: 'mostBuiltTotal', name: 'Величний Маєток', shortText: 'Найбільше гексів на карті' },
  { id: 'mostClosedRegions', name: 'Володар Сузірʼїв', shortText: 'Найбільше закритих регіонів' },
  { id: 'mostDistinctZones', name: 'Гармонія Сфер', shortText: 'Найбільше різних типів зон' },
  { id: 'mostSoldEssences', name: 'Зоряний Торговець', shortText: 'Найбільше проданих Есенцій' },
  { id: 'mostSoldThisPhase', name: 'Купець Фази', shortText: 'Продано Есенцій у цій фазі' },
  { id: 'mostGlassHalls', name: 'Скляна Столиця', shortText: 'Найбільше Скляних Залів' },
  { id: 'mostFloraSpecimens', name: 'Таємний Сад', shortText: 'Найбільше флори в Оранжереях' },
  {
    id: 'mostObservatoriesWorkshops',
    name: 'Союз Астрономів',
    shortText: 'Обсерваторій + Майстерень',
  },
  { id: 'longestChain', name: 'Золота Нитка', shortText: 'Найдовший звʼязний ланцюг гексів' },
  { id: 'mostKnowledge', name: 'Хранитель Томів', shortText: 'Найбільше Кабінетів Знань' },
  { id: 'mostDustAndCoins', name: 'Повний Скарб', shortText: 'Зоряний пил + Місячні монети' },
  {
    id: 'mostClosedThisPhase',
    name: 'Миттєвий Прорив',
    shortText: 'Закрито регіонів у цій фазі',
  },
  { id: 'mostPools', name: 'Дзеркала Неба', shortText: 'Найбільше Озер Снів' },
  { id: 'mostReserveReady', name: 'Планувальник', shortText: 'Заповнених слотів Резерву' },
];

export const REGION_SIZE_POINTS: Record<number, number> = {
  1: 1,
  2: 3,
  3: 6,
  4: 10,
  5: 15,
  6: 21,
  7: 28,
  8: 36,
};

export function getEarlyPhaseBonus(phase: number, phasesCount: 3 | 5): number {
  if (phasesCount === 3) {
    return ({ 1: 8, 2: 5, 3: 2 } as Record<number, number>)[phase] ?? 2;
  }
  return ({ 1: 10, 2: 8, 3: 6, 4: 4, 5: 2 } as Record<number, number>)[phase] ?? 2;
}

export function getPhaseGoalReward(phase: number, phasesCount: 3 | 5): number {
  if (phasesCount === 3) {
    return ({ 1: 5, 2: 6, 3: 8 } as Record<number, number>)[phase] ?? 5;
  }
  return 3 + phase; // I:4, II:5, III:6, IV:7, V:8
}

/** Deterministic PRNG (mulberry32) */
export function nextRandom(state: number): { value: number; nextState: number } {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function shuffleWithSeed<T>(items: T[], rngState: number): { items: T[]; rngState: number } {
  const arr = [...items];
  let s = rngState;
  for (let i = arr.length - 1; i > 0; i--) {
    const r = nextRandom(s);
    s = r.nextState;
    const j = Math.floor(r.value * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { items: arr, rngState: s };
}

export function rollDie(rngState: number): { value: DieValue; rngState: number } {
  const r = nextRandom(rngState);
  return {
    value: (Math.floor(r.value * 6) + 1) as DieValue,
    rngState: r.nextState,
  };
}

export function buildInitialTileBags(rngState: number): {
  bags: Record<ZoneType, Tile[]>;
  rngState: number;
} {
  let s = rngState;
  let counter = 1;
  const nextId = (prefix: string) => `${prefix}_${counter++}`;

  const obs: Tile[] = Array.from({ length: 16 }, () => ({
    id: nextId('obs'),
    zone: 'observatory',
  }));

  const floraKinds: FloraKind[] = ['orchid', 'owl', 'butterfly', 'stag'];
  const greenhouse: Tile[] = [];
  for (const kind of floraKinds) {
    // 7 tiles per kind: 2x2, 3x3, 2x4 = 28 tiles
    const counts: Array<2 | 3 | 4> = [2, 2, 3, 3, 3, 4, 4];
    for (const c of counts) {
      greenhouse.push({
        id: nextId('grn'),
        zone: 'greenhouse',
        floraKind: kind,
        floraCount: c,
      });
    }
  }

  const pool: Tile[] = Array.from({ length: 26 }, () => ({
    id: nextId('pol'),
    zone: 'pool',
  }));

  const hall: Tile[] = [];
  for (const kind of HALL_KINDS) {
    for (let i = 0; i < 7; i++) {
      hall.push({
        id: nextId('hal'),
        zone: 'hall',
        hallKind: kind,
      });
    }
  }

  const workshop: Tile[] = Array.from({ length: 14 }, () => ({
    id: nextId('wrk'),
    zone: 'workshop',
  }));

  const knowledge: Tile[] = Object.keys(KNOWLEDGE_DEFS).map((kId) => ({
    id: nextId('knw'),
    zone: 'knowledge',
    knowledgeId: kId,
  }));

  const zones: ZoneType[] = ['observatory', 'greenhouse', 'pool', 'hall', 'workshop', 'knowledge'];
  const raw: Record<ZoneType, Tile[]> = {
    observatory: obs,
    greenhouse,
    pool,
    hall,
    workshop,
    knowledge,
  };

  const bags = {} as Record<ZoneType, Tile[]>;
  for (const z of zones) {
    const sh = shuffleWithSeed(raw[z], s);
    bags[z] = sh.items;
    s = sh.rngState;
  }

  return { bags, rngState: s };
}

export function describeTile(tile: Tile): {
  title: string;
  subtitle: string;
  description: string;
  badge: string;
} {
  if (tile.zone === 'observatory') {
    return {
      title: 'Обсерваторія',
      subtitle: 'Золота зона',
      description: ZONES.observatory.fullRule,
      badge: 'Дія 1–6 · Луна +1',
    };
  }
  if (tile.zone === 'greenhouse') {
    const fm = tile.floraKind ? FLORA_META[tile.floraKind] : { name: 'Флора', color: '#47A888' };
    return {
      title: `Оранжерея: ${fm.name}`,
      subtitle: `${tile.floraCount ?? 2} екземпляри`,
      description: ZONES.greenhouse.fullRule,
      badge: `${tile.floraCount ?? 2}× ${fm.name}`,
    };
  }
  if (tile.zone === 'pool') {
    return {
      title: 'Озеро Снів',
      subtitle: 'Сапфірова зона',
      description: ZONES.pool.fullRule,
      badge: 'Есенції + Ініц. +1',
    };
  }
  if (tile.zone === 'workshop') {
    return {
      title: 'Майстерня',
      subtitle: 'Аметистова зона',
      description: ZONES.workshop.fullRule,
      badge: '+1 монета / фаза',
    };
  }
  if (tile.zone === 'hall' && tile.hallKind) {
    const hd = HALL_DEFS[tile.hallKind];
    return {
      title: `Зал: ${hd.name}`,
      subtitle: 'Скляний Зал (без дублів у регіоні)',
      description: hd.description,
      badge: hd.shortText,
    };
  }
  if (tile.zone === 'knowledge' && tile.knowledgeId) {
    const kd = KNOWLEDGE_DEFS[tile.knowledgeId];
    if (kd) {
      return {
        title: `${kd.id} · ${kd.name}`,
        subtitle: kd.kind === 'passive' ? 'Постійне правило' : 'Фінальні очки',
        description: kd.description,
        badge: kd.shortText,
      };
    }
  }
  return {
    title: ZONES[tile.zone].name,
    subtitle: '',
    description: ZONES[tile.zone].fullRule,
    badge: ZONES[tile.zone].shortRule,
  };
}
