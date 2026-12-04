<script setup>
import { computed, ref } from 'vue';
import stagesData from '../data/stages.json';
import MaterialIcon from '../components/MaterialIcon.vue';
import { stageBackground } from '../stages';

const CATEGORY_ORDER = ['Story', 'Hard', 'Insight', 'Resource'];

const stages = Object.values(stagesData);
const query = ref('');
const category = ref('All');

const categories = computed(() =>
  CATEGORY_ORDER.filter((name) => stages.some((stage) => stage.category === name)),
);

const hasFilters = computed(() => query.value.trim() || category.value !== 'All');

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return stages
    .filter((stage) => category.value === 'All' || stage.category === category.value)
    .filter((stage) => {
      if (!needle) return true;
      return (
        stage.name.toLowerCase().includes(needle) ||
        Object.keys(stage.drops).some((name) => name.toLowerCase().includes(needle))
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
});

function reset() {
  query.value = '';
  category.value = 'All';
}

function formatAmount(stage, count) {
  const amount = count / stage.count;
  if (!Number.isInteger(amount)) return `${(amount * 100).toFixed(1)}%`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}m`;
  if (amount >= 10_000) return `${Math.round(amount / 1000)}k`;
  return String(amount);
}

function dropRows(stage) {
  return Object.entries(stage.drops)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, amount: formatAmount(stage, count) }));
}
</script>

<template>
  <section class="hero">
    <div class="shell">
      <span class="hero__mark" aria-hidden="true">STG</span>
      <div class="hero__grid">
        <div>
          <p class="eyebrow">The Stage Archive</p>
          <h1>Where to farm.<br /><em>What it drops.</em></h1>
          <p class="hero__lede">
            Every stage, its stamina cost and its most common drops — so you can find the
            material you need without opening the game.
          </p>
        </div>
        <div class="hero__stat">
          <strong>{{ stages.length }}</strong>
          <span>stages<br />indexed</span>
        </div>
      </div>
    </div>
  </section>

  <section class="shell">
    <div class="toolbar">
      <div class="toolbar__top">
        <label class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="query"
            type="search"
            placeholder="Search stage or material…"
            aria-label="Search stages"
          />
        </label>
      </div>

      <div class="filters" role="group" aria-label="Filter by stage category">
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
    </div>

    <div class="results-bar">
      <p><strong>{{ filtered.length }}</strong> of {{ stages.length }} stages</p>
      <button v-if="hasFilters" class="clear" @click="reset">Clear filters</button>
    </div>

    <div v-if="filtered.length" class="stage-grid">
      <article v-for="stage in filtered" :key="stage.name" class="stage-card">
        <div
          class="stage-card__art"
          :style="stageBackground(stage) ? { backgroundImage: `url(${stageBackground(stage)})` } : null"
        >
          <span class="stage-card__cat" :data-cat="stage.category">{{ stage.category }}</span>
          <h2>{{ stage.name }}</h2>
        </div>

        <div class="stage-card__body">
          <p class="stage-card__cost">{{ stage.cost }} stamina</p>
          <ul class="stage-drops">
            <li v-for="drop in dropRows(stage)" :key="drop.name">
              <MaterialIcon :name="drop.name" />
              <span class="stage-drop__name">{{ drop.name }}</span>
              <span class="stage-drop__amount">{{ drop.amount }}</span>
            </li>
          </ul>
        </div>
      </article>
    </div>

    <div v-else class="empty">
      <h2>No stages found</h2>
      <p>Nothing matches that search. Try a stage number or a material name.</p>
      <button class="button" @click="reset">Reset filters</button>
    </div>
  </section>
</template>
