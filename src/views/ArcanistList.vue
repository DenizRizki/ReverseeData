<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import arcanists from '../data/arcanists.json';
import ArcanistCard from '../components/ArcanistCard.vue';
import { afflatusColor } from '../afflatus';

const ATTRIBUTE_ORDER = ['Beast', 'Plant', 'Mineral', 'Star', 'Spirit', 'Intellect'];

const query = ref('');
const attribute = ref('All');
const rarity = ref('All');
const damage = ref('All');
const rarityMenu = ref(null);

const attributes = computed(() =>
  ATTRIBUTE_ORDER.filter((name) => arcanists.some((a) => a.attribute === name)),
);
const rarities = computed(() =>
  [...new Set(arcanists.map((a) => a.rarity).filter(Boolean))].sort((a, b) => b - a),
);
const damages = computed(() => [...new Set(arcanists.map((a) => a.damage).filter(Boolean))].sort());

const hasFilters = computed(
  () => query.value.trim() || attribute.value !== 'All' || rarity.value !== 'All' || damage.value !== 'All',
);

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return arcanists.filter((a) => {
    if (attribute.value !== 'All' && a.attribute !== attribute.value) return false;
    if (rarity.value !== 'All' && a.rarity !== Number(rarity.value)) return false;
    if (damage.value !== 'All' && a.damage !== damage.value) return false;
    if (!needle) return true;

    return [a.title, a.names?.zh, a.names?.ja, a.names?.ko, a.origin, a.medium, ...a.tags]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
});

function chooseRarity(value) {
  rarity.value = value;
  if (rarityMenu.value) rarityMenu.value.open = false;
}

function onDocumentClick(event) {
  if (rarityMenu.value && !rarityMenu.value.contains(event.target)) {
    rarityMenu.value.open = false;
  }
}

onMounted(() => document.addEventListener('click', onDocumentClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick));

function reset() {
  query.value = '';
  attribute.value = 'All';
  rarity.value = 'All';
  damage.value = 'All';
  if (rarityMenu.value) rarityMenu.value.open = false;
}
</script>

<template>
  <div class="browse-bar">
    <div class="shell">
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
              placeholder="Search name, tag or origin…"
              aria-label="Search arcanists"
            />
          </label>

          <div class="selects">
            <details ref="rarityMenu" class="dropdown">
              <summary class="dropdown__button">
                <span class="dropdown__label">Rarity</span>
                <span class="dropdown__value" :class="{ 'is-all': rarity === 'All' }">
                  {{ rarity === 'All' ? 'All' : '★'.repeat(Number(rarity)) }}
                </span>
                <svg class="dropdown__caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div class="dropdown__menu">
                <button
                  class="dropdown__item"
                  :class="{ 'is-active': rarity === 'All' }"
                  @click="chooseRarity('All')"
                >
                  All rarities
                </button>
                <button
                  v-for="r in rarities"
                  :key="r"
                  class="dropdown__item"
                  :class="{ 'is-active': rarity === String(r) }"
                  @click="chooseRarity(String(r))"
                >
                  <span class="dropdown__stars">{{ '★'.repeat(r) }}</span>
                </button>
              </div>
            </details>

            <label class="select">
              <span>Damage</span>
              <select v-model="damage" aria-label="Filter by damage type">
                <option value="All">All</option>
                <option v-for="d in damages" :key="d" :value="d">{{ d }}</option>
              </select>
            </label>
          </div>
        </div>

        <div class="filters" role="group" aria-label="Filter by afflatus">
          <button class="chip" :class="{ 'chip--active': attribute === 'All' }" @click="attribute = 'All'">
            All
          </button>
          <button
            v-for="name in attributes"
            :key="name"
            class="chip"
            :class="{ 'chip--active': attribute === name }"
            @click="attribute = name"
          >
            <span class="chip__dot" :style="{ '--dot': afflatusColor(name) }" aria-hidden="true"></span>
            {{ name }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <section class="shell">
    <div class="results-bar">
      <p><strong>{{ filtered.length }}</strong> of {{ arcanists.length }} arcanists</p>
      <button v-if="hasFilters" class="clear" @click="reset">Clear filters</button>
    </div>

    <div v-if="filtered.length" class="grid">
      <ArcanistCard v-for="arcanist in filtered" :key="arcanist.id" :arcanist="arcanist" />
    </div>

    <div v-else class="empty">
      <h2>No arcanists found</h2>
      <p>Nothing matches that combination. Try a different name or clear the filters.</p>
      <button class="button" @click="reset">Reset filters</button>
    </div>
  </section>
</template>
