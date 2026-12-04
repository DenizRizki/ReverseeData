import levelExp from './data/levelExp.json';
import kornblume from './data/kornblume.json';

// Milestones from the Stats tab of the reference UI; low-rarity arcanists stop at Insight II.
const MILESTONES = [
  { insight: 0, level: 30 },
  { insight: 1, level: 40 },
  { insight: 2, level: 50 },
  { insight: 3, level: 60 },
];

function add(map, name, quantity) {
  map.set(name, (map.get(name) || 0) + quantity);
}

function toList(map) {
  return [...map].map(([name, quantity]) => ({ name, quantity }));
}

export function levelTargets(arcanist) {
  const data = kornblume[arcanist.id];
  if (!data) return [];
  const maxInsight = arcanist.rarity >= 5 ? 3 : 2;

  return MILESTONES.filter((milestone) => milestone.insight <= maxInsight).map((milestone) => {
    const materials = new Map();
    let dust = 0;
    let sharpodonty = 0;

    for (const row of levelExp) {
      if (row.insight > milestone.insight || !row.rarity.includes(arcanist.rarity)) continue;
      dust += row.dust;
      sharpodonty += row.sharpodonty;
    }

    materials.set('Dust', dust);
    materials.set('Sharpodonty', sharpodonty);

    for (const entry of data.insight) {
      if (entry.Id > milestone.insight) continue;
      entry.Material.forEach((name, index) => add(materials, name, entry.Quantity[index]));
    }

    return { ...milestone, materials: toList(materials) };
  });
}

export function resonanceTargets(arcanist) {
  const data = kornblume[arcanist.id];
  if (!data) return [];

  const targets = arcanist.rarity >= 5 ? [5, 10, 15] : [5, 10];

  return targets.map((level) => {
    const materials = new Map();
    for (const entry of data.resonance) {
      if (entry.Id > level) continue;
      entry.Material.forEach((name, index) => add(materials, name, entry.Quantity[index]));
    }
    return { level, materials: toList(materials) };
  });
}
