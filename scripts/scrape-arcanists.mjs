// Scrapes playable arcanists from the Reverse: 1999 Fandom wiki.
// Run with: bun run scrape
import { access, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const API = 'https://reverse1999.fandom.com/api.php';
const UA = 'ReverseData/0.1 (fan project)';
const OUT = join(import.meta.dir, '..', 'src', 'data', 'arcanists.json');
const PUBLIC_DIR = join(import.meta.dir, '..', 'public');
const IMG_DIR = join(PUBLIC_DIR, 'images', 'arcanists');
const SKIN_DIR = join(IMG_DIR, 'skins');
const INSIGHT_DIR = join(IMG_DIR, 'insight');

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

// Finds the first {{name ...}} template and returns its body (without braces).
function extractTemplate(text, name) {
  const start = text.indexOf(`{{${name}`);
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < text.length; ) {
    if (text.startsWith('{{', i)) { depth++; i += 2; }
    else if (text.startsWith('}}', i)) {
      depth--; i += 2;
      if (depth === 0) return { body: text.slice(start + 2, i - 2), end: i };
    } else i++;
  }
  return null;
}

// Finds every {{name ...}} template in a page.
function extractTemplates(text, name) {
  const found = [];
  let from = 0;
  while (from < text.length) {
    const start = text.indexOf(`{{${name}`, from);
    if (start === -1) break;
    let depth = 0;
    let i = start;
    for (; i < text.length; ) {
      if (text.startsWith('{{', i)) { depth++; i += 2; }
      else if (text.startsWith('}}', i)) {
        depth--; i += 2;
        if (depth === 0) break;
      } else i++;
    }
    found.push({ body: text.slice(start + 2, i - 2), start, end: i });
    from = i;
  }
  return found;
}

// Splits a template body on top-level pipes (ignores pipes inside {{...}} and [[...]]).
function splitTop(body) {
  const parts = [];
  let depth = 0;
  let buf = '';
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === '{{' || two === '[[') { depth++; buf += two; i++; continue; }
    if (two === '}}' || two === ']]') { depth--; buf += two; i++; continue; }
    if (body[i] === '|' && depth === 0) { parts.push(buf); buf = ''; continue; }
    buf += body[i];
  }
  parts.push(buf);
  return parts;
}

function templateParams(body) {
  const params = {};
  for (const part of splitTop(body).slice(1)) {
    let depth = 0;
    for (let i = 0; i < part.length; i++) {
      const two = part.slice(i, i + 2);
      if ((two === '{{' || two === '[[') && depth >= 0) { depth++; i++; continue; }
      if ((two === '}}' || two === ']]') && depth > 0) { depth--; i++; continue; }
      if (part[i] === '=' && depth === 0) {
        params[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
        break;
      }
    }
  }
  return params;
}

function expandTemplates(value, title) {
  let text = value;
  for (let guard = 0; guard < 10; guard++) {
    const next = text.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
      const parts = inner.split('|').map((p) => p.trim());
      const name = parts[0].toLowerCase();
      if (name === 'pagename') return title;
      if (name === 'color') return parts[2] ?? '';
      if (name === 'furigana') return parts[1] ?? '';
      return parts.length > 1 ? parts[parts.length - 1] : '';
    });
    if (next === text) break;
    text = next;
  }
  return text;
}

function clean(value, title) {
  if (!value) return '';
  let text = expandTemplates(value, title);
  text = text
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<\/?gallery[^>]*>/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  // [[File:...]] / [[Image:...]] out, then resolve normal links.
  text = text.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '');
  for (let guard = 0; guard < 5; guard++) {
    const next = text.replace(/\[\[([^\[\]]*)\]\]/g, (_, inner) => {
      const pipe = inner.indexOf('|');
      return pipe === -1 ? inner : inner.slice(pipe + 1);
    });
    if (next === text) break;
    text = next;
  }
  return text
    .replace(/'''''|'''|''/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const CYRILLIC = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's',
  т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function slugify(title) {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split('')
    .map((c) => CYRILLIC[c] ?? c)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// The wiki stores "37" as its own Chinese/Japanese name; drop noise like that.
function differentName(name, title) {
  return name && name.toLowerCase() !== title.toLowerCase() ? name : '';
}

// Some infoboxes say "Real" instead of the in-game "Reality".
function normalizeDamage(name) {
  return name === 'Real' ? 'Reality' : name;
}

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

// Release text holds CN and Global dates; the last one (Global) is what players see.
function releaseDate(release) {
  const dates = [...(release || '').matchAll(/([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,\s*(\d{4})/g)];
  const last = dates.at(-1);
  const month = last && MONTHS[last[1].toLowerCase()];
  if (!month) return '';
  return `${last[3]}-${String(month).padStart(2, '0')}-${String(last[2]).padStart(2, '0')}`;
}

function firstImage(params) {
  const raw = params.image || params.img1 || '';
  const gallery = raw.match(/<gallery[^>]*>([\s\S]*?)<\/gallery>/i);
  const source = gallery ? gallery[1] : raw;
  const line = source
    .split('\n')
    .map((l) => l.trim())
    .find((l) => /\.(png|jpe?g|webp|gif)$/i.test(l.split('|')[0]));
  if (!line) return null;
  const file = line.split('|')[0].replace(/^File:/i, '').trim();
  return /^(character|placeholder)\./i.test(file) ? null : file;
}

async function imageUrls(files, width = 600) {
  const urls = {};
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const data = await api({
      action: 'query',
      titles: batch.map((f) => `File:${f}`).join('|'),
      prop: 'imageinfo',
      iiprop: 'url',
      iiurlwidth: String(width),
    });
    for (const page of data.query.pages) {
      const file = page.title.replace(/^File:/i, '');
      const info = page.imageinfo?.[0];
      if (info) urls[file] = info.thumburl || info.url;
    }
  }
  return urls;
}

// Small worker pool so a slow image CDN cannot stall the whole scrape.
async function runPool(items, limit, worker) {
  let next = 0;
  async function run() {
    while (next < items.length) {
      const item = items[next++];
      await worker(item);
      await new Promise((r) => setTimeout(r, 120));
    }
  }
  await Promise.all(Array.from({ length: limit }, run));
}

function assetPath(dest, ext) {
  return `/${relative(PUBLIC_DIR, dest).replaceAll('\\', '/')}.${ext}`;
}

async function download(url, dest) {
  for (const ext of ['webp', 'png', 'jpg']) {
    const existing = `${dest}.${ext}`;
    try {
      await access(existing);
      return assetPath(dest, ext);
    } catch {
      // not downloaded yet
    }
  }
  const res = await fetchRetry(url, {
    headers: { 'User-Agent': UA, Referer: 'https://reverse1999.fandom.com/' },
  });
  const type = res.headers.get('content-type') || '';
  const ext = type.includes('webp') ? 'webp' : type.includes('jpeg') ? 'jpg' : 'png';
  const path = `${dest}.${ext}`;
  await writeFile(path, Buffer.from(await res.arrayBuffer()));
  return assetPath(dest, ext);
}

async function insightImage(id) {
  for (const ext of ['webp', 'png', 'jpg']) {
    try {
      await access(join(INSIGHT_DIR, `${id}.${ext}`));
      return `/images/arcanists/insight/${id}.${ext}`;
    } catch {
      // no Insight II art for this character yet
    }
  }
  return null;
}

// Local copies survive between runs; use them before the download pass.
function localImage(dest) {
  for (const ext of ['webp', 'png', 'jpg']) {
    if (existsSync(`${dest}.${ext}`)) return assetPath(dest, ext);
  }
  return null;
}

function parseSkins(title, text) {
  const skins = [];
  for (const tpl of extractTemplates(text, 'Garments')) {
    const p = templateParams(tpl.body);
    const index = Number(p.garment);
    if (!index) continue; // the "Default" entry has no garment number
    skins.push({
      index,
      name: clean(p.name, title) || `Garment ${index}`,
      description: clean(p.description, title),
      source: clean(p.source, title),
      image: null,
      imageFile: `${title} Garment${index}.png`,
    });
  }
  return skins.sort((a, b) => a.index - b.index);
}

function parsePage(title, text, garmentsText = '') {
  const info = extractTemplate(text, 'ArcanistInfo');
  if (!info) return null;
  const p = templateParams(info.body);

  const after = text.slice(info.end);
  const section = after.split(/\n==/)[0];
  const paragraphs = clean(section, title)
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30 && !/^["“].*["”]$/.test(s) && !/^\(/.test(s));
  const description = paragraphs.slice(0, 2);

  const quote = extractTemplate(text, 'Exhibition');
  const quoteText = quote ? clean(splitTop(quote.body)[1] || '', title).replace(/\s*\n\s*/g, ' ') : '';

  const tags = clean(p.tags, title)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  // ArcanistStats3 holds five growth steps per stat, comma separated.
  const statsTpl = extractTemplate(text, 'ArcanistStats3');
  const statsParams = statsTpl ? templateParams(statsTpl.body) : {};
  const stats = {};
  for (const key of ['atk', 'hp', 'rdef', 'mdef', 'tech', 'crate', 'cdmg']) {
    const values = clean(statsParams[key], title)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (values.length) stats[key] = values;
  }

  const insightTpl = extractTemplate(text, 'Insight3');
  const insightParams = insightTpl ? templateParams(insightTpl.body) : {};
  const insight = {
    title: clean(insightParams.title, title),
    descriptions: [insightParams.desc1, insightParams.desc2, insightParams.desc3]
      .map((v) => clean(v, title))
      .filter(Boolean),
  };

  // Materials3 gives the three Insight promotion steps.
  const materialsTpl = extractTemplate(text, 'Materials3');
  const materialsParams = materialsTpl ? templateParams(materialsTpl.body) : {};
  const materials = [];
  for (const n of [1, 2, 3]) {
    const names = clean(materialsParams[`item${n}`], title)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const quantities = clean(materialsParams[`total${n}`], title)
      .split(',')
      .map((s) => s.trim());
    if (!names.length) continue;
    materials.push({
      insight: n,
      items: names.map((name, i) => ({ name, quantity: Number(quantities[i]) || 1 })),
    });
  }

  // Abilities holds two incantations (three ranks each) and the ultimate.
  const abilitiesTpl = extractTemplate(text, 'Abilities');
  const abilities = abilitiesTpl ? templateParams(abilitiesTpl.body) : {};
  const skillGroups = [
    { name: abilities.name1, type: abilities.label3 || abilities.label1, keys: [1, 2, 3] },
    { name: abilities.name2, type: abilities.label6 || abilities.label4, keys: [4, 5, 6] },
    { name: abilities.name3, type: 'Ultimate', keys: [7] },
  ];
  const skills = skillGroups
    .filter((group) => group.name)
    .map((group) => ({
      name: clean(group.name, title),
      type: clean(group.type, title),
      ranks: group.keys
        .map((k) => ({
          label: clean(abilities[`label${k}`], title) || (group.keys.length === 1 ? 'Ultimate' : 'Incantation'),
          description: clean(abilities[`desc${k}`], title),
        }))
        .filter((rank) => rank.description),
    }));

  const file = firstImage(p) || `${title}.png`;
  const release = clean(p.release, title);
  return {
    id: slugify(title),
    title,
    names: {
      zh: differentName(clean(p.name_zho, title), title),
      ja: differentName(clean(p.name_jpn, title), title),
      ko: differentName(clean(p.name_kor, title), title),
    },
    rarity: Number(p.rarity) || null,
    attribute: clean(p.attribute || p.afflatus, title),
    damage: normalizeDamage(clean(p.damage, title)),
    tags: [...new Set(tags)],
    birthday: clean(p.birthday, title),
    age: clean(p.age, title),
    gender: clean(p.gender, title),
    debut: clean(p.debut, title),
    origin: clean(p.origin, title),
    proportions: clean(p.proportions, title),
    fragrance: clean(p.fragrance, title),
    medium: clean(p.medium, title),
    inspo: clean(p.inspo, title),
    release,
    releasedAt: releaseDate(release),
    cv: {
      en: clean(p.cv_eng, title),
      zh: clean(p.cv_zho, title),
      ja: clean(p.cv_jpn, title),
      ko: clean(p.cv_kor, title),
    },
    quote: quoteText,
    description,
    stats,
    insight,
    materials,
    skills,
    skins: parseSkins(title, garmentsText),
    image: null,
    imageFile: file,
    insightImage: null,
    source: `https://reverse1999.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
  };
}

const allTitles = await categoryMembers('Category:Arcanists');
// The wiki files NPCs such as Schneider under Arcanists; they are tagged unreleased.
const unreleased = new Set(await categoryMembers('Category:Unreleased Crew Members'));
const titles = allTitles.filter((title) => !unreleased.has(title));
console.log(`Found ${titles.length} playable arcanists`);

const pages = await wikitexts(titles);
const garmentTitles = titles.map((title) => `${title}/Garments`);
const garmentPages = await wikitexts(garmentTitles);
const arcanists = [];
for (const title of titles) {
  const parsed = parsePage(title, pages[title] || '', garmentPages[`${title}/Garments`] || '');
  if (parsed) arcanists.push(parsed);
  else console.warn(`  skipped (no infobox): ${title}`);
}

for (const a of arcanists) a.insightImage = await insightImage(a.id);

// Keep any portraits/skins downloaded by earlier runs in the data.
for (const a of arcanists) {
  a.image = localImage(join(IMG_DIR, a.id));
  for (const skin of a.skins) {
    skin.image = localImage(join(SKIN_DIR, `${a.id}-${skin.index}`));
  }
}

// Newest first; CN-exclusive pages without a date fall to the bottom.
arcanists.sort((a, b) => {
  if (a.releasedAt !== b.releasedAt) {
    if (!a.releasedAt) return 1;
    if (!b.releasedAt) return -1;
    return b.releasedAt.localeCompare(a.releasedAt);
  }
  return (b.rarity ?? 0) - (a.rarity ?? 0) || a.title.localeCompare(b.title);
});

const ids = new Set();
for (const a of arcanists) {
  if (!a.id || !a.title) throw new Error(`Invalid entry: ${JSON.stringify(a)}`);
  if (ids.has(a.id)) throw new Error(`Duplicate id: ${a.id}`);
  ids.add(a.id);
}

await mkdir(dirname(OUT), { recursive: true });
const writeData = () => writeFile(OUT, JSON.stringify(arcanists, null, 2) + '\n');
// Save the text data before the slow image pass, so a killed run keeps it.
await writeData();

const portraitFiles = [...new Set(arcanists.map((a) => a.imageFile).filter(Boolean))];
const skinFiles = [...new Set(arcanists.flatMap((a) => a.skins.map((s) => s.imageFile)).filter(Boolean))];
const urls = {
  ...(await imageUrls(portraitFiles, 600)),
  ...(await imageUrls(skinFiles, 800)),
};

await mkdir(IMG_DIR, { recursive: true });
await mkdir(SKIN_DIR, { recursive: true });

const pending = [];
for (const a of arcanists) {
  if (a.imageFile && urls[a.imageFile]) {
    pending.push({
      label: a.title,
      url: urls[a.imageFile],
      dest: join(IMG_DIR, a.id),
      set: (path) => { a.image = path; },
    });
  }
  for (const skin of a.skins) {
    if (urls[skin.imageFile]) {
      pending.push({
        label: `${a.title} — ${skin.name}`,
        url: urls[skin.imageFile],
        dest: join(SKIN_DIR, `${a.id}-${skin.index}`),
        set: (path) => { skin.image = path; },
      });
    }
  }
}

console.log(`Downloading ${pending.length} images...`);
let done = 0;
const failedImages = [];
await runPool(pending, 4, async (item) => {
  try {
    item.set(await download(item.url, item.dest));
  } catch (err) {
    failedImages.push(item);
    console.warn(`  image failed for ${item.label}: ${err.message}`);
  }
  done++;
  if (done % 10 === 0) console.log(`  ${done}/${pending.length}`);
});

// wiki image CDN rate-limits bursts; give failed images one slower second pass
if (failedImages.length) {
  console.log(`Retrying ${failedImages.length} images...`);
  await new Promise((r) => setTimeout(r, 6000));
  for (const item of failedImages) {
    try {
      item.set(await download(item.url, item.dest));
      console.log(`  recovered ${item.label}`);
    } catch (err) {
      item.set(item.url);
      console.warn(`  still missing ${item.label}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}

await writeData();
console.log(`Wrote ${arcanists.length} arcanists to ${OUT}`);
