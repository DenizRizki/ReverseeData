<script setup>
import { useRoute } from 'vue-router';

const route = useRoute();
</script>

<template>
  <div class="app">
    <aside class="sidebar">
      <RouterLink to="/" class="brand" aria-label="ReverseeData home">
        <span class="brand__mark" aria-hidden="true"><span>R</span></span>
        <span class="brand__name">
          ReverseeData
          <small>Reverse: 1999 Database</small>
        </span>
      </RouterLink>

      <nav class="side-nav" aria-label="Main">
        <RouterLink
          to="/"
          :class="{ 'is-active': route.path === '/' || route.path.startsWith('/arcanist/') }"
        >
          <span class="side-nav__label">Arcanists</span>
          <span class="side-nav__hint">Roster &amp; profiles</span>
        </RouterLink>
        <RouterLink to="/materials">
          <span class="side-nav__label">Materials</span>
          <span class="side-nav__hint">Drops &amp; usage</span>
        </RouterLink>
        <RouterLink to="/stages">
          <span class="side-nav__label">Stages</span>
          <span class="side-nav__hint">Drops &amp; stamina</span>
        </RouterLink>
        <RouterLink to="/about">
          <span class="side-nav__label">About</span>
          <span class="side-nav__hint">The archive</span>
        </RouterLink>
      </nav>

      <p class="sidebar__foot">Unofficial fan project.<br />Reverse: 1999 &copy; Bluepoch.</p>
    </aside>

    <div class="app__main">
      <main>
        <RouterView />
      </main>

      <footer class="site-footer">
        <div class="shell site-footer__inner">
          <span>Data sourced from the Reverse: 1999 Wiki, with assets from Kornblume.</span>
          <span>Reverse: 1999 &copy; Bluepoch.</span>
        </div>
      </footer>
    </div>
  </div>
</template>
