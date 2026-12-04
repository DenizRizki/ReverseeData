<script setup>
import { computed } from 'vue';
import { materialArt, materialBorder } from '../items';

const props = defineProps({
  name: { type: String, required: true },
});

const art = computed(() => materialArt(props.name));
const border = computed(() => materialBorder(props.name));
</script>

<template>
  <span class="material-icon" aria-hidden="true">
    <template v-if="art">
      <img v-if="border" class="material-icon__border" :src="border" alt="" loading="lazy" />
      <img class="material-icon__art" :src="art" alt="" loading="lazy" />
    </template>
    <span v-else class="material-icon__fallback">{{ name.charAt(0) }}</span>
  </span>
</template>
