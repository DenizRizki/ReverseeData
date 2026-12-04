<script setup>
import arcanists from '../data/arcanists.json';
</script>

<template>
  <section class="hero about">
    <div class="shell">
      <span class="hero__mark" aria-hidden="true">1999</span>
      <div class="hero__grid">
        <div>
          <p class="eyebrow">The Arcanist Archive</p>
          <h1>Every arcanist.<br /><em>One archive.</em></h1>
          <p class="hero__lede">
            Browse the full roster of Reverse: 1999 — filter by afflatus, rarity and damage type,
            then open a profile for their story, origins and voice cast.
          </p>
        </div>
        <div class="hero__stat">
          <strong>{{ arcanists.length }}</strong>
          <span>arcanists<br />catalogued</span>
        </div>
      </div>
    </div>
  </section>

  <section class="shell about__body">
    <p class="eyebrow">About this archive</p>
    <h2 class="section-title">Built for looking things up.</h2>
    <p class="about__lede">
      ReverseeData is an unofficial fan database for Reverse: 1999. Arcanist profiles,
      insight materials, skins and stage drops are collected from the community wiki, with
      item and stage artwork from the Kornblume project.
    </p>
    <dl class="info-grid about__facts">
      <div class="info-row">
        <dt>Arcanists</dt>
        <dd>{{ arcanists.length }} playable arcanists, sorted newest first.</dd>
      </div>
      <div class="info-row">
        <dt>Data</dt>
        <dd>Reverse: 1999 Wiki (Fandom)</dd>
      </div>
      <div class="info-row">
        <dt>Assets</dt>
        <dd>Kornblume by windbow27</dd>
      </div>
      <div class="info-row">
        <dt>Disclaimer</dt>
        <dd>Unofficial fan project. Reverse: 1999 &copy; Bluepoch.</dd>
      </div>
    </dl>
  </section>
</template>
