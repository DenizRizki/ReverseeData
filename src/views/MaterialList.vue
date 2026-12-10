<script setup>
import { computed, nextTick, ref } from 'vue';
import { CATEGORY_ORDER, materials } from '../materials';
import MaterialIcon from '../components/MaterialIcon.vue';

const categoryOrder = (name) => {
  const index = CATEGORY_ORDER.indexOf(name);
  return index === -1 ? CATEGORY_ORDER.length : index;
};

const sorted = [...materials].sort(
  (a, b) => categoryOrder(a.category) - categoryOrder(b.category) || b.rarity - a.rarity || a.name.localeCompare(b.name),
);

const query = ref('');
const category = ref('All');
const sort = ref('rate-desc');
const selected = ref(
  (sorted.find((material) => material.name === 'Crystal Drop' && material.stages.length) ||
    [...sorted].sort((a, b) => b.stages.length - a.stages.length)[0]).name,
);

const categories = computed(() =>
  CATEGORY_ORDER.filter((name) => materials.some((material) => material.category === name)),
);

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return sorted.filter((material) => {
    if (category.value !== 'All' && material.category !== category.value) return false;
    if (!needle) return true;
    return material.name.toLowerCase().includes(needle) || material.description.toLowerCase().includes(needle);
  });
});

const current = computed(() => materials.find((material) => material.name === selected.value));
const panel = ref(null);
const materialNames = new Set(materials.map((material) => material.name));
const recipe = computed(() => current.value?.recipe ?? []);

async function selectMaterial(name) {
  selected.value = name;
  if (!window.matchMedia('(max-width: 860px)').matches) return;
  await nextTick();
  panel.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const stageRows = computed(() => {
  if (!current.value) return [];
  const rows = [...current.value.stages];
  if (sort.value === 'rate-asc') return rows.sort((a, b) => a.rate - b.rate);
  if (sort.value === 'name') return rows.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return rows.sort((a, b) => b.rate - a.rate);
});

const maxRate = computed(() => Math.max(...stageRows.value.map((row) => row.rate), 0));

function formatRate(rate) {
  if (rate >= 1) return `${Number.isInteger(rate) ? rate : rate.toFixed(1)}×`;
  return `${(rate * 100).toFixed(2)}%`;
}

function barWidth(rate) {
  return `${Math.max(2, (rate / maxRate.value) * 100)}%`;
}
</script>

<template>
  <section class="shell mat-page">
    <header class="mat-head">
      <p class="eyebrow">The Material Archive</p>
      <h1>Every material.<br /><em>Where it drops.</em></h1>
      <p class="mat-lede">
        Pick a material to see its artwork, which arcanists use it, and the stages that drop it —
        ranked by drop rate so the best farm is always on top.
      </p>
    </header>

    <div class="mat-layout">
      <aside class="mat-index">
        <label class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input v-model="query" type="search" placeholder="Search materials…" aria-label="Search materials" />
        </label>

        <div class="filters mat-filters" role="group" aria-label="Filter by material category">
          <button class="chip" :class="{ 'chip--active': category === 'All' }" @click="category = 'All'">
            All
          </button>
          <button
            v-for="name in categories"
            :key="name"
            class="chip"
            :class="{ 'chip--active': category === name }"
            @click="category = name"
          >
            {{ name }}
          </button>
        </div>

        <div class="mat-grid">
          <button
            v-for="material in filtered"
            :key="material.name"
            class="mat-item"
            :class="{ 'is-active': material.name === selected }"
            :aria-pressed="material.name === selected"
            @click="selectMaterial(material.name)"
          >
            <MaterialIcon :name="material.name" />
            <span class="mat-item__name">{{ material.name }}</span>
          </button>
        </div>

        <p v-if="!filtered.length" class="arc__empty">No materials match that search.</p>
      </aside>

      <article v-if="current" ref="panel" class="mat-panel">
        <header class="mat-panel__head">
          <span class="mat-panel__icon"><MaterialIcon :name="current.name" /></span>
          <div>
            <p class="eyebrow">{{ current.category }}</p>
            <h2>{{ current.name }}</h2>
            <p class="mat-rarity">{{ '★'.repeat(current.rarity) }}</p>
          </div>
        </header>

        <p v-if="current.description" class="mat-desc">{{ current.description }}</p>

        <section v-if="recipe.length" class="mat-block mat-block--recipe">
          <div class="mat-block__head">
            <h3>Crafting</h3>
            <span class="mat-craft__where">Craft in the Wilderness</span>
          </div>
          <div class="mat-craft">
            <div class="mat-craft__ingredients">
              <button
                v-for="ingredient in recipe"
                :key="ingredient.name"
                type="button"
                class="mat-craft__chip"
                :class="{ 'is-link': materialNames.has(ingredient.name) }"
                :aria-label="materialNames.has(ingredient.name) ? `Open ${ingredient.name}` : ingredient.name"
                @click="materialNames.has(ingredient.name) && selectMaterial(ingredient.name)"
              >
                <MaterialIcon :name="ingredient.name" />
                <span class="mat-craft__label">{{ ingredient.name }}</span>
                <span class="mat-craft__count">×{{ ingredient.count }}</span>
              </button>
            </div>
            <span class="mat-craft__arrow" aria-hidden="true">→</span>
            <div class="mat-craft__result">
              <MaterialIcon :name="current.name" />
              <span class="mat-craft__label">{{ current.name }}</span>
            </div>
          </div>
        </section>

        <section class="mat-block">
          <div class="mat-block__head">
            <h3>Drop stages</h3>
            <label class="mat-sort">
              <span>Sort</span>
              <select v-model="sort" aria-label="Sort drop stages">
                <option value="rate-desc">Highest drop %</option>
                <option value="rate-asc">Lowest drop %</option>
                <option value="name">Stage name</option>
              </select>
            </label>
          </div>

          <ol v-if="stageRows.length" class="mat-stages">
            <li v-for="row in stageRows" :key="row.name">
              <span class="mat-stage__top">
                <span class="mat-stage__name">{{ row.name }}</span>
                <span class="mat-stage__rate">{{ formatRate(row.rate) }}</span>
              </span>
              <span class="mat-stage__meta">{{ row.category }} · {{ row.cost }} stamina</span>
              <span class="mat-stage__bar" aria-hidden="true">
                <i :style="{ width: barWidth(row.rate) }"></i>
              </span>
            </li>
          </ol>
          <p v-else class="arc__empty">No stage drops recorded for this material.</p>
        </section>

        <section v-if="current.users.length" class="mat-block">
          <h3>Used by</h3>
          <div class="tagrow">
            <RouterLink
              v-for="user in current.users"
              :key="user.id"
              :to="`/arcanist/${user.id}`"
              class="tag"
            >
              {{ user.title }}
            </RouterLink>
          </div>
        </section>
      </article>
    </div>
  </section>
</template>
