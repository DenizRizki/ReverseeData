import items from './data/items.json';

// Material art comes from the Kornblume asset set (public/data/items.json).
const byName = new Map(items.map((item) => [item.Name, item]));

// Current wiki names for items the Kornblume set stores under older names.
export const ALIASES = {
  'Trembling Teeth': 'Trembling Tooth',
};

// Items newer than the Kornblume set; icons fetched from the wiki.
export const EXTRA = {
  'Emerald Slate': { slug: 'emerald-slate', rarity: 5 },
  'Fox Tail': { slug: 'fox-tail', rarity: 3 },
  'Goldbell Spirit Bottle': { slug: 'goldbell-spirit-bottle', rarity: 5 },
  'Golden Grass Incense': { slug: 'golden-grass-incense', rarity: 4 },
  'Jeweled Egg': { slug: 'jeweled-egg', rarity: 4 },
  'Luminite Ore': { slug: 'luminite-ore', rarity: 3 },
  'Red Lacquer Slab': { slug: 'red-lacquer-slab', rarity: 4 },
  'Rheingold': { slug: 'rheingold', rarity: 6 },
  'Rhizobox Rabbit': { slug: 'rhizobox-rabbit', rarity: 5 },
  'Walking Terror': { slug: 'walking-terror', rarity: 6 },
};

function lookup(name) {
  const item = byName.get(ALIASES[name] || name);
  return item ? { id: item.Id, rarity: item.Rarity } : EXTRA[name] || null;
}

export function materialArt(name) {
  const item = lookup(name);
  if (!item) return null;
  return item.id
    ? `/images/items/icon/${item.id}.webp`
    : `/images/items/icon/wiki/${item.slug}.webp`;
}

export function materialBorder(name) {
  const item = lookup(name);
  return item ? `/images/items/border/${item.rarity}.webp` : null;
}
