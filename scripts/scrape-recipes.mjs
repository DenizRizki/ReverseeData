// Scrapes Wilderness crafting recipes from the Reverse: 1999 Fandom wiki.
// Run with: bun run scrape:recipes
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const API = 'https://reverse1999.fandom.com/api.php';
const UA = 'ReverseData/0.1 (fan project)';
const OUT = join(import.meta.dir, '..', 'src', 'data', 'recipes.json');

// The wiki stores some items under different capitalisation than our item set.
const NAMES = {
  'GoldBell Spirit Bottle': 'Goldbell Spirit Bottle',
};

// WSL DNS can throw EAI_AGAIN intermittently, so retry transient failures.
async function fetchRetry(url, options, tries = 6) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, options);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
      return res;
    } catch (err) {
      if (attempt >= tries) throw err;
      await new Promise((r) => setTimeout(r, Math.min(attempt * 1000, 5000)));
    }
  }
}

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  const res = await fetchRetry(url, { headers: { 'User-Agent': UA } });
  return res.json();
}

async function categoryMembers(category) {
  const titles = [];
  let cont;
  do {
    const data = await api({
      action: 'query',
      list: 'categorymembers',
      cmtitle: category,
      cmnamespace: '0',
      cmlimit: '500',
      ...(cont ? { cmcontinue: cont } : {}),
    });
    titles.push(...data.query.categorymembers.map((m) => m.title));
    cont = data.continue?.cmcontinue;
  } while (cont);
  return titles;
}

async function wikitexts(titles) {
  const pages = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const data = await api({
      action: 'query',
      prop: 'revisions',
      rvslots: 'main',
      rvprop: 'content',
      titles: batch.join('|'),
    });
    for (const page of data.query.pages) {
      pages[page.title] = page.revisions?.[0]?.slots?.main?.content ?? '';
    }
  }
  return pages;
}

// Recipes live in the item infobox as:
//   Craft in the [[Wilderness]]: [[File:Bogeyman.png|...]][[Bogeyman]] (x1) ...
function parseRecipe(title, wikitext) {
  const marker = wikitext.indexOf('Craft in the [[Wilderness]]');
  if (marker === -1) return null;

  const line = wikitext.slice(marker).split('</td>')[0].split('\n')[0];
  const ingredients = [];
  const pattern = /\[\[([^\]|]+?)(?:\|[^\]]*)?\]\]\s*\(x\s*(\d+)\)/g;
  let match;
  while ((match = pattern.exec(line))) {
    const name = NAMES[match[1].trim()] ?? match[1].trim();
    ingredients.push({ name, count: Number(match[2]) });
  }
  if (!ingredients.length) return null;

  const rarity = Number(wikitext.match(/\|\s*Rarity\s*=\s*(\d+)/)?.[1]) || null;
  return { rarity, ingredients };
}

const titles = await categoryMembers('Category:Material');
const pages = await wikitexts(titles);

const recipes = {};
for (const [title, wikitext] of Object.entries(pages)) {
  const recipe = parseRecipe(title, wikitext);
  if (recipe) recipes[title] = recipe;
}

const sorted = Object.fromEntries(Object.keys(recipes).sort().map((key) => [key, recipes[key]]));
await writeFile(OUT, `${JSON.stringify(sorted, null, 2)}\n`);

console.log(`Wrote ${Object.keys(sorted).length} recipes from ${titles.length} material pages.`);
