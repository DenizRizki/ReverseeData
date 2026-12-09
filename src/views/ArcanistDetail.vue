<script setup>
import { computed, ref, watch } from 'vue';
import arcanists from '../data/arcanists.json';
import { afflatusColor } from '../afflatus';
import MaterialIcon from '../components/MaterialIcon.vue';
import ErrorView from './ErrorView.vue';
import { levelTargets, resonanceTargets } from '../upgrades';

const props = defineProps({
  id: { type: String, required: true },
});

const TABS = ['Overview', 'Stats', 'Upgrades', 'Resonance', 'Skills', 'Voice'];
const ROMAN = ['I', 'II', 'III'];
const VOICE_LABELS = { en: 'English', zh: 'Chinese', ja: 'Japanese', ko: 'Korean' };
const STAT_LABELS = {
  atk: 'ATK',
  hp: 'HP',
  rdef: 'Reality DEF',
  mdef: 'Mental DEF',
  tech: 'Technique',
  crate: 'Crit Rate',
  cdmg: 'Crit DMG',
};

const arcanist = computed(() => arcanists.find((a) => a.id === props.id));
const accent = computed(() => (arcanist.value ? afflatusColor(arcanist.value.attribute) : '#9ea3b2'));

const voices = computed(() =>
  arcanist.value ? Object.entries(arcanist.value.cv || {}).filter(([, name]) => name) : [],
);
const tabs = computed(() => TABS.filter((name) => name !== 'Voice' || voices.value.length));

const tab = ref('Overview');
// Open on the Insight II splash when it exists; the portrait is the fallback.
const initialArt = () =>
  arcanist.value?.insightImage && !arcanist.value?.insightSameAsPortrait ? 1 : 0;
const art = ref(initialArt());

watch(
  () => props.id,
  () => {
    tab.value = 'Overview';
    art.value = initialArt();
  },
);

const nativeNames = computed(() => {
  const a = arcanist.value;
  if (!a) return '';
  const seen = new Set([a.title.toLowerCase()]);
  return [a.names?.zh, a.names?.ja, a.names?.ko]
    .filter((name) => {
      const key = name?.toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(' · ');
});

// Insight I portrait, Insight II splash art, then every skin with art.
// Some garments reuse the Insight II splash (the Insight outfit itself), so
// their thumbnails would only repeat the picture — skip them.
const gallery = computed(() => {
  const a = arcanist.value;
  if (!a) return [];
  const items = [];
  const baseIsInsight = a.insightSameAsPortrait && a.insightImage;
  if (a.image && !baseIsInsight) items.push({ key: 'base', label: 'Insight I', image: a.image });
  if (a.insightImage) items.push({ key: 'insight-2', label: 'Insight II', image: a.insightImage });
  for (const skin of a.skins || []) {
    if (!skin.image || skin.duplicateOfInsight) continue;
    items.push({
      key: `skin-${skin.index}`,
      label: skin.name,
      image: skin.image,
      description: skin.description,
      source: skin.source,
    });
  }
  return items;
});

const activeArt = computed(() => gallery.value[art.value] || gallery.value[0] || null);

const details = computed(() => {
  const a = arcanist.value;
  if (!a) return [];
  return [
    ['Birthday', a.birthday],
    ['Age', a.age],
    ['Gender', a.gender],
    ['Debut', a.debut],
    ['Origin', a.origin],
    ['Medium', a.medium],
    ['Fragrance', a.fragrance],
    ['Inspiration', a.inspo],
    ['Release', a.release],
    ['Proportions', a.proportions],
  ].filter(([, value]) => value);
});

const statRows = computed(() => {
  const stats = arcanist.value?.stats;
  if (!stats) return [];
  return Object.keys(STAT_LABELS)
    .filter((key) => stats[key]?.length)
    .map((key) => {
      const values = stats[key];
      return {
        label: STAT_LABELS[key],
        base: values[0],
        max: values[values.length - 1],
        percent: key === 'crate' || key === 'cdmg',
      };
    });
});

const insight = computed(() => arcanist.value?.insight || { title: '', descriptions: [] });
const materials = computed(() => arcanist.value?.materials || []);
const skills = computed(() => arcanist.value?.skills || []);
const levelMilestones = computed(() => (arcanist.value ? levelTargets(arcanist.value) : []));
const resonanceMilestones = computed(() =>
  arcanist.value ? resonanceTargets(arcanist.value) : [],
);
</script>

<template>
  <ErrorView
    v-if="!arcanist"
    title="Arcanist not found."
    message="This arcanist isn't in the archive — it may have been renamed or removed."
  />

  <section v-else class="shell detail" :style="{ '--accent': accent }">
    <RouterLink to="/" class="back">← All arcanists</RouterLink>

    <div class="arc">
      <div class="arc__artcol" :class="{ 'arc__artcol--single': gallery.length <= 1 }">
        <figure class="arc__stage">
          <img
            v-if="activeArt"
            :src="activeArt.image"
            :alt="`${arcanist.title} — ${activeArt.label}`"
          />
          <div v-else class="arc__fallback">{{ arcanist.title }}</div>

          <figcaption v-if="activeArt" class="arc__caption">
            <span class="arc__artlabel">{{ activeArt.label }}</span>
            <span v-if="activeArt.description" class="arc__artdesc">{{ activeArt.description }}</span>
          </figcaption>
        </figure>

        <div v-if="gallery.length > 1" class="arc__thumbs" role="tablist" aria-label="Artwork">
          <button
            v-for="(item, index) in gallery"
            :key="item.key"
            class="arc__thumb"
            :class="{ 'is-active': index === art }"
            role="tab"
            :aria-selected="index === art"
            @click="art = index"
          >
            <img :src="item.image" :alt="item.label" loading="lazy" />
            <span>{{ item.label }}</span>
          </button>
        </div>

        <p v-if="activeArt?.source" class="arc__source">Source: {{ activeArt.source }}</p>
      </div>

      <div class="arc__panel">
        <header class="arc__head">
          <img v-if="arcanist.image" class="arc__icon" :src="arcanist.image" :alt="arcanist.title" />
          <div class="arc__identity">
            <p class="eyebrow">
              {{ arcanist.attribute
              }}<template v-if="arcanist.damage"> · {{ arcanist.damage }} DMG</template>
            </p>
            <h1>{{ arcanist.title }}</h1>
            <p v-if="nativeNames" class="arc__native">{{ nativeNames }}</p>
          </div>
        </header>

        <div v-if="arcanist.tags.length" class="tagrow arc__tags">
          <span v-for="tag in arcanist.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>

        <nav class="tabs" role="tablist" aria-label="Arcanist details">
          <button
            v-for="name in tabs"
            :key="name"
            class="tab"
            :class="{ 'is-active': tab === name }"
            role="tab"
            :aria-selected="tab === name"
            @click="tab = name"
          >
            {{ name }}
          </button>
        </nav>

        <div class="arc__content">
          <div v-if="tab === 'Overview'">
            <blockquote v-if="arcanist.quote" class="detail__quote">“{{ arcanist.quote }}”</blockquote>

            <div v-if="arcanist.description.length" class="detail__desc">
              <p v-for="(paragraph, index) in arcanist.description" :key="index">{{ paragraph }}</p>
            </div>

            <dl v-if="details.length" class="info-grid arc__info">
              <div v-for="[label, value] in details" :key="label" class="info-row">
                <dt>{{ label }}</dt>
                <dd>{{ value }}</dd>
              </div>
            </dl>

            <a class="wiki-link" :href="arcanist.source" target="_blank" rel="noopener noreferrer">
              View on the Reverse: 1999 Wiki <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div v-else-if="tab === 'Stats'">
            <div v-if="statRows.length" class="stat-grid">
              <div v-for="row in statRows" :key="row.label" class="stat">
                <span class="stat__label">{{ row.label }}</span>
                <span class="stat__value">
                  {{ row.base }}<span class="stat__arrow">→</span>{{ row.max
                  }}<span v-if="row.percent" class="stat__pct">%</span>
                </span>
              </div>
            </div>
            <p v-else class="arc__empty">Stats have not been added to the wiki yet.</p>

            <section v-if="levelMilestones.length" class="level-targets">
              <p class="upgrade-kicker">Level targets</p>
              <p class="level-targets__note">Total materials from Lv. 1 to each milestone.</p>
              <div class="upgrade-grid target-grid">
                <article
                  v-for="milestone in levelMilestones"
                  :key="milestone.level"
                  class="upgrade-card"
                >
                  <p class="upgrade-kicker">Insight {{ ROMAN[milestone.insight] }}</p>
                  <h3>Lv. {{ milestone.level }}</h3>
                  <ul class="material-list">
                    <li v-for="item in milestone.materials" :key="item.name">
                      <MaterialIcon :name="item.name" />
                      <span class="material-name" :title="item.name">{{ item.name }}</span>
                      <span class="material-qty">×{{ item.quantity }}</span>
                    </li>
                  </ul>
                </article>
              </div>
            </section>
          </div>

          <div v-else-if="tab === 'Upgrades'">
            <div v-if="insight.title || insight.descriptions.length" class="upgrade-passive">
              <p class="upgrade-kicker">Insight Passive</p>
              <h3>{{ insight.title || 'Insight' }}</h3>
              <ol v-if="insight.descriptions.length" class="passive-list">
                <li v-for="(description, index) in insight.descriptions" :key="index">
                  <span class="passive-rank">Insight {{ ROMAN[index] }}</span>
                  <p>{{ description }}</p>
                </li>
              </ol>
            </div>

            <div v-if="materials.length" class="upgrade-grid">
              <article v-for="group in materials" :key="group.insight" class="upgrade-card">
                <p class="upgrade-kicker">Promotion</p>
                <h3>Insight {{ ROMAN[group.insight - 1] }}</h3>
                <ul class="material-list">
                  <li v-for="item in group.items" :key="item.name">
                    <MaterialIcon :name="item.name" />
                    <span class="material-name" :title="item.name">{{ item.name }}</span>
                    <span class="material-qty">×{{ item.quantity }}</span>
                  </li>
                </ul>
              </article>
            </div>
            <p v-if="!materials.length && !insight.descriptions.length" class="arc__empty">
              Upgrade materials have not been added to the wiki yet.
            </p>
          </div>

          <div v-else-if="tab === 'Resonance'">
            <template v-if="resonanceMilestones.length">
              <p class="arc__note">Cumulative material cost from Resonance 1.</p>
              <div class="upgrade-grid target-grid">
                <article
                  v-for="milestone in resonanceMilestones"
                  :key="milestone.level"
                  class="upgrade-card"
                >
                  <p class="upgrade-kicker">Resonance</p>
                  <h3>Lv. 1 → {{ milestone.level }}</h3>
                  <ul class="material-list">
                    <li v-for="item in milestone.materials" :key="item.name">
                      <MaterialIcon :name="item.name" />
                      <span class="material-name" :title="item.name">{{ item.name }}</span>
                      <span class="material-qty">×{{ item.quantity }}</span>
                    </li>
                  </ul>
                </article>
              </div>
            </template>
            <p v-else class="arc__empty">
              Resonance data has not been added for this arcanist yet.
            </p>
          </div>

          <div v-else-if="tab === 'Skills'">
            <div v-if="skills.length" class="skills">
              <article v-for="skill in skills" :key="skill.name" class="skill">
                <header class="skill__head">
                  <h3>{{ skill.name }}</h3>
                  <span v-if="skill.type" class="tag">{{ skill.type }}</span>
                </header>
                <div v-for="(rank, index) in skill.ranks" :key="index" class="skill__rank">
                  <span class="skill__label">{{ rank.label }}</span>
                  <p>{{ rank.description }}</p>
                </div>
              </article>
            </div>
            <p v-else class="arc__empty">Skill data has not been added to the wiki yet.</p>
          </div>

          <div v-else-if="tab === 'Voice'">
            <dl class="info-grid arc__info">
              <div v-for="[language, name] in voices" :key="language" class="info-row">
                <dt>{{ VOICE_LABELS[language] || language }}</dt>
                <dd>{{ name }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
