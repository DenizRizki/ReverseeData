<script setup>
import { computed, ref } from 'vue';
import { afflatusColor } from '../afflatus';

const props = defineProps({
  arcanist: { type: Object, required: true },
});

const accent = computed(() => afflatusColor(props.arcanist.attribute));
const imageFailed = ref(false);

// Portraits whose subject sits lower (or higher) than the standard crop.
const FOCUS_Y = {
  sentinel: '30%',
  ulu: '60%',
  cristallo: '18%',
  'mesmer-jr': '20%',
  'balloon-party': '25%',
};
const imageStyle = computed(() => {
  const focus = FOCUS_Y[props.arcanist.id];
  return focus ? { objectPosition: `center ${focus}` } : undefined;
});
const initials = computed(() =>
  props.arcanist.title
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase(),
);
</script>

<template>
  <RouterLink class="card" :style="{ '--accent': accent }" :to="`/arcanist/${arcanist.id}`">
    <div class="card__art">
      <img
        v-if="arcanist.image && !imageFailed"
        :src="arcanist.image"
        :alt="arcanist.title"
        :style="imageStyle"
        loading="lazy"
        @error="imageFailed = true"
      />
      <div v-else class="card__fallback" aria-hidden="true">{{ initials }}</div>
      <span v-if="arcanist.rarity" class="card__rarity" :aria-label="`${arcanist.rarity} star`">
        {{ '★'.repeat(arcanist.rarity) }}
      </span>
    </div>

    <div class="card__body">
      <h3 class="card__title">{{ arcanist.title }}</h3>
      <p class="card__meta">
        <span class="card__dot" aria-hidden="true"></span>
        <span>{{ arcanist.attribute }}</span>
        <span v-if="arcanist.damage">· {{ arcanist.damage }}</span>
      </p>
    </div>
  </RouterLink>
</template>
