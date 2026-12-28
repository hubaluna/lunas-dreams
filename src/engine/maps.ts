import { generateRadius3Coords, getNeighbors, hexKey } from './hexMath';
import type { BoardMapDefinition, DieValue, MapHexTemplate, ZoneType } from './types';

const ZONE_CODE: Record<string, ZoneType> = {
  O: 'observatory',
  G: 'greenhouse',
  P: 'pool',
  H: 'hall',
  W: 'workshop',
  K: 'knowledge',
};

/**
 * Compact token format: "ZGn" (optional trailing "*" for starting Observatory).
 *   Z = zone code (O/G/P/H/W/K)
 *   G = region group label (same Z + same G = same region)
 *   n = die value (1..6)
 */
function buildMapFromRows(
  meta: Omit<BoardMapDefinition, 'hexes'>,
  rows: string[],
): BoardMapDefinition {
  const coords = generateRadius3Coords();
  const tokens = rows.flatMap((row) => row.trim().split(/\s+/));

  if (tokens.length !== 37) {
    throw new Error(`Map ${meta.id} must have 37 tokens, got ${tokens.length}`);
  }

  const hexes: MapHexTemplate[] = coords.map((coord, idx) => {
    const raw = tokens[idx];
    const isStart = raw.endsWith('*');
    const tok = isStart ? raw.slice(0, -1) : raw;
    const zoneLetter = tok[0];
    const groupKey = tok.slice(1, -1);
    const dieVal = Number(tok[tok.length - 1]) as DieValue;
    const zone = ZONE_CODE[zoneLetter];

    if (!zone || !groupKey || !(dieVal >= 1 && dieVal <= 6)) {
      throw new Error(`Invalid token "${raw}" in map ${meta.id} at index ${idx}`);
    }

    return {
      id: hexKey(coord.q, coord.r),
      q: coord.q,
      r: coord.r,
      zone,
      dieValue: dieVal,
      regionId: `${meta.id}_${zoneLetter}${groupKey}`,
      ...(isStart ? { isStart: true } : {}),
    };
  });

  // Validate contiguous regions
  const byId = new Map<string, MapHexTemplate>();
  for (const h of hexes) byId.set(h.id, h);
  const regions = new Map<string, MapHexTemplate[]>();
  for (const h of hexes) {
    if (!regions.has(h.regionId)) regions.set(h.regionId, []);
    regions.get(h.regionId)!.push(h);
  }
  for (const [rId, group] of regions.entries()) {
    const set = new Set(group.map((h) => h.id));
    const visited = new Set<string>([group[0].id]);
    const queue = [group[0]];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const nb of getNeighbors(curr.q, curr.r)) {
        const nid = hexKey(nb.q, nb.r);
        if (set.has(nid) && !visited.has(nid)) {
          visited.add(nid);
          queue.push(byId.get(nid)!);
        }
      }
    }
    if (visited.size !== group.length) {
      throw new Error(`Region ${rId} in map ${meta.id} is not contiguous`);
    }
  }

  return { ...meta, hexes };
}

export const BOARD_MAPS: BoardMapDefinition[] = [
  // 1. Рівновага Оріона — класичний баланс, старт у центрі (0,0)
  buildMapFromRows(
    {
      id: 'orion',
      name: 'Рівновага Оріона',
      subtitle: 'Класичний баланс',
      tacticNote: 'Старт у центрі та рівний доступ до всіх 6 зон. Найкраща карта для знайомства.',
      difficulty: 1,
    },
    [
      'Pa1 Pa2 Ob1 Ka3',
      'Pa5 Pa4 Wa2 Ka6 Ka1',
      'Ha3 Ha6 Ha1 Wa4 Ga2 Ga5',
      'Wb5 Kb2 Kb4 Oc3* Ga4 Ga1 Od6',
      'Pb3 Pb1 Hb2 Hb5 Hb6 Kc2',
      'Pb4 Hc4 Hc1 Wc6 Oe2',
      'Gd3 Gd6 Kd5 Kd1',
    ],
  ),

  // 2. Подвійний Місяць — гігантська Оранжерея (6 гексів) і 2 кластери Залів
  buildMapFromRows(
    {
      id: 'twin-moon',
      name: 'Подвійний Місяць',
      subtitle: 'Велика Оранжерея (6)',
      tacticNote: 'Сад на 6 гексів (21 очко!) і два віддалені крила Скляних Залів.',
      difficulty: 2,
    },
    [
      'Ha1 Ha3 Ob2 Pa4',
      'Ha5 Ha2 Wa6 Pa1 Pa3',
      'Kb4 Kb2 Ga2 Ga6 Ga3 Kc1',
      'Oa5* Wb3 Ga1 Ga4 Ga5 Kc6 Od4',
      'Hc3 Hc5 Pf2 Pf6 Wc1 Kd5',
      'Hc2 Hd4 Pf1 Kf3 Kd2',
      'Hd6 Hd1 Wd5 Kf5',
    ],
  ),

  // 3. Спіраль Астролябії — дрібні регіони по 1–3 гекси навколо центру
  buildMapFromRows(
    {
      id: 'astrolabe-spiral',
      name: 'Спіраль Астролябії',
      subtitle: 'Швидкі закриття',
      tacticNote: 'Численні малі регіони навколо центру — ідеально для ранніх бонусів Фаз I–II.',
      difficulty: 2,
    },
    [
      'Ga2 Ga5 Wb4 Kb1',
      'Pa6 Ga3 Wb2 Kb6 Ob5',
      'Pa1 Ha4 Kd2 Pc3 Pc6 He1',
      'Hc2 Wa1 Kd5 Oc4* Pf2 He3 Ke6',
      'Hc6 Gd4 Ge1 Pf4 Wc5 Wc3',
      'Kg3 Gd2 Ge5 Od1 Kf2',
      'Kg6 Kg1 Oe4 Kf5',
    ],
  ),

  // 4. Кришталевий Архіпелаг — велике Озеро Снів (5) і багато Скляних Залів
  buildMapFromRows(
    {
      id: 'crystal-archipelago',
      name: 'Кришталевий Архіпелаг',
      subtitle: 'Ініціатива та Есенції',
      tacticNote: 'Озеро на 5 гексів і широкі Скляні Зали для домінування на Треку Ініціативи.',
      difficulty: 2,
    },
    [
      'Wa2 Oa4* Ha1 Ha6',
      'Wa5 Pa3 Pa1 Ha5 Ha2',
      'Kb6 Pa4 Pa6 Pa2 Hb3 Kc1',
      'Kb3 Gd5 Gd2 Hb4 Hb6 Wb5 Of6',
      'Ob1 Gd1 Gd4 Hc2 Hc5 Kg6',
      'Pe3 Pe5 Hc4 Kd2 Kd3',
      'Pe2 Kf1 Kf4 Wd6',
    ],
  ),

  // 5. Бібліотека Затьмарення — багато Кабінетів Знань і 4 Майстерні
  buildMapFromRows(
    {
      id: 'eclipse-library',
      name: 'Бібліотека Затьмарення',
      subtitle: 'Економічний двигун',
      tacticNote: 'Рясні Кабінети Знань і Майстерні дають потужний пасивний дохід монет і правил.',
      difficulty: 3,
    },
    [
      'Pa3 Pa5 Wb6 Ka2',
      'Ha1 Ha4 Wb1 Ka4 Ka5',
      'Ha2 Kb3 Kb6 Oc5 Ga1 Ga3',
      'Wc4 Kb1 Kd2 Kd4 Ga4 Oa6* Wd1',
      'Hc6 Hc3 Kd5 Pe2 Pe5 Ke3',
      'Hc2 Od3 Pe1 Kf6 Kg4',
      'Gb5 Gb2 Kh1 Kh4',
    ],
  ),

  // 6. Велика Оранжерея — два величезні смарагдові сади (5 і 4 гекси)
  buildMapFromRows(
    {
      id: 'grand-conservatory',
      name: 'Велика Оранжерея',
      subtitle: 'Сади комбо',
      tacticNote: 'Два розкішні сади (5 і 4 гекси) створені для вибухових комбо флори та фауни.',
      difficulty: 2,
    },
    [
      'Kb2 Kb5 Pa4 Wa1',
      'Ga1 Ga3 Ga6 Pa2 Wa5',
      'Ga4 Ga2 Hb3 Hb6 Od4 Oc1',
      'Hc5 Wb2 Hb1 Kc4 Kc1 Pc3 Wc6',
      'Hc2 Hc6 Ob4* Ge1 Ge5 Pc6',
      'Pd5 Kd1 Ge2 Ge4 Wd6',
      'Pd2 Kd6 Of3 He4',
    ],
  ),

  // 7. Розлом Сузірʼїв — старт на краю та вузький перешийок через центр
  buildMapFromRows(
    {
      id: 'constellation-rift',
      name: 'Розлом Сузірʼїв',
      subtitle: 'Маршрут суміжності',
      tacticNote: 'Старт на краю та перешийок через центр вимагають точного планування ходу.',
      difficulty: 3,
    },
    [
      'Ha2 Ha5 Ha1 Ob4',
      'Kb3 Hb6 Hb4 Pa6 Pa3',
      'Kb1 Wb5 Kc2 Kc5 Pd1 Wc4',
      'Oa1* Ga3 Gd4 Oc3 Pe2 Pe5 Wd5',
      'Ga2 Ga6 Gd2 Hc4 Hc1 Kf2',
      'Pb5 Pb2 Hc3 Kf4 Kf6',
      'Pb4 Wa6 Kg1 Od3',
    ],
  ),

  // 8. Корона Луни — кільцевий периметр і золотий центр
  buildMapFromRows(
    {
      id: 'luna-crown',
      name: 'Корона Луни',
      subtitle: 'Кільцева стратегія',
      tacticNote: 'Кільце периметра оточує ядро з Обсерваторій, Знань та Скляних Залів.',
      difficulty: 3,
    },
    [
      'Pa2 Oa5* Ha1 Ga4',
      'Pa6 Wb3 Ha4 Ha6 Ga1',
      'Kb5 Wb1 Ob2 Kc3 Kc6 Wa2',
      'Kb3 Pd4 Hd5 Hd1 Oe6 Wc5 Wc2',
      'Gb1 Pd2 Pc6 Pc3 Hc4 Kd5',
      'Gb4 Gb6 He3 Ke2 Od1',
      'Wd6 Kf1 Pe5 We3',
    ],
  ),
];

export function getMapById(mapId: string): BoardMapDefinition {
  return BOARD_MAPS.find((m) => m.id === mapId) ?? BOARD_MAPS[0];
}
