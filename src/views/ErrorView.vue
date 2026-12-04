<script setup>
defineProps({
  eyebrow: { type: String, default: '404' },
  title: { type: String, default: 'This page is lost in the storm.' },
  message: {
    type: String,
    default:
      "Vertin searched the archive but couldn't find this page. It may have been renamed, moved, or never existed.",
  },
});
</script>

<template>
  <section class="shell error-page">
    <img class="error-page__gif" src="/images/error.gif" alt="" width="150" height="150" />
    <p class="eyebrow">{{ eyebrow }}</p>
    <h1>{{ title }}</h1>
    <p class="error-page__text">{{ message }}</p>
    <RouterLink to="/" class="button">Back to the archive</RouterLink>
  </section>
</template>
