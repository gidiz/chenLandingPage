<template>
  <section :class="sectionClass" v-reveal="animated">
    <div class="container" :class="containerClass">
      <h2 v-if="title" class="section-title">{{ title }}</h2>
      <div :class="[gridClass, { 'reveal--stagger': animated }]" v-reveal="animated">
        <component
          :is="card.to ? NuxtLink : 'article'"
          v-for="card in cards"
          :key="card.key"
          :to="card.to"
          :class="[
            'page-card',
            cardClass,
            { 'page-card--link': card.to, 'page-card--accent': card.accent },
          ]"
        >
          <component :is="headingLevel === 2 ? 'h2' : 'h3'">{{ card.title }}</component>
          <p>{{ card.description }}</p>
        </component>
      </div>
      <slot name="after" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

type CardGridItem = {
  key: string
  title: string
  description: string
  to?: string
  accent?: boolean
}

withDefaults(defineProps<{
  cards: readonly CardGridItem[]
  title?: string
  sectionClass?: string
  containerClass?: string
  gridClass?: string
  cardClass?: string
  headingLevel?: 2 | 3
  animated?: boolean
}>(), {
  title: '',
  sectionClass: 'page-section page-section--soft',
  containerClass: '',
  gridClass: 'page-cards-grid',
  cardClass: '',
  headingLevel: 3,
  animated: false,
})
</script>

<style scoped>
.treatments-section {
  background: var(--gradient-soft-vertical);
  padding: var(--space-section) 1.5rem;
  direction: rtl;
  text-align: right;
}

.treatments-section .container {
  max-width: 1000px;
}

.treatment-category-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
  margin-bottom: 2rem;
}

.treatment-category-card h3 {
  margin-top: 0;
  overflow-wrap: anywhere;
}

.treatment-category-card {
  min-width: 0;
}

.treatment-category-card p {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.treatment-category-card:focus-visible p,
.treatment-category-card:hover p {
  display: block;
  overflow: visible;
  -webkit-line-clamp: unset;
}

.treatment-faq-section__items {
  align-items: stretch;
}

@media (min-width: 640px) {
  .treatment-category-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 960px) {
  .treatment-category-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 359px) {
  .treatment-category-card p {
    display: block;
    overflow: visible;
    -webkit-line-clamp: unset;
  }
}
</style>
