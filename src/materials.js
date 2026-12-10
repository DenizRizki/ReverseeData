import items from './data/items.json';
import arcanists from './data/arcanists.json';
import stagesData from './data/stages.json';
import recipesData from './data/recipes.json';
import { ALIASES, EXTRA } from './items';

// Display order from the Kornblume set; "Other" catches wiki-only additions.
export const CATEGORY_ORDER = [
  'Base Item',
  'Build Material',
  'Insight Material',
  'Resonate Material',
  'Ascension Material',
  'Reveries Material',
  'Insight Casket',
  'Other',
];

const materialsByName = new Map();

function add({ name: rawName, id, category, rarity, description }) {
  const name = ALIASES[rawName] || rawName;
  if (materialsByName.has(name)) return;
  materialsByName.set(name, {
    name,
    id,
    category,
    rarity,
    description,
    recipe: recipesData[name]?.ingredients ?? null,
    stages: [],
    users: [],
  });
}

for (const item of items) {
  add({
    name: item.Name,
    id: item.Id,
    category: item.Category,
    rarity: item.Rarity,
    description: item.Description,
  });
}

for (const [name, meta] of Object.entries(EXTRA)) {
  add({ name, category: 'Other', rarity: meta.rarity, description: '' });
}

for (const stage of Object.values(stagesData)) {
  for (const [name, count] of Object.entries(stage.drops)) {
    const material = materialsByName.get(ALIASES[name] || name);
    if (!material) continue;
    material.stages.push({
      name: stage.name,
      category: stage.category,
      cost: stage.cost,
      rate: count / stage.count,
    });
  }
}

for (const arcanist of arcanists) {
  const used = new Set();
  for (const group of arcanist.materials || []) {
    for (const item of group.items) used.add(ALIASES[item.name] || item.name);
  }
  for (const name of used) {
    const material = materialsByName.get(name);
    if (material) material.users.push({ id: arcanist.id, title: arcanist.title });
  }
}

export const materials = [...materialsByName.values()];
