<template>
  <CardGridSection
    id="treatments"
    title="השירותים שלנו"
    :cards="categoryCards"
    section-class="treatments-section"
    grid-class="treatment-category-grid"
    card-class="treatment-category-card"
    animated
  >
    <template #after>
      <div class="cta">
        <NuxtLink
          to="/treatments"
          class="cta-button"
          @click="trackClick('cta_click', 'treatments_catalog_button')"
        >
          לכל תחומי הטיפול
        </NuxtLink>
      </div>
    </template>
  </CardGridSection>
</template>

<script setup lang="ts">
const categoryCards = useTreatmentCategoryCards()
const nuxtApp = useNuxtApp() as {
  $analytics: {
    trackEvent: (eventName: string, payload: Record<string, unknown>) => void
  }
}

const trackClick = (eventName: string, clickLocation: string): void => {
  nuxtApp.$analytics.trackEvent(eventName, {
    click_location: clickLocation,
    page_path: window.location.pathname,
  })
}
</script>

<style scoped>
.cta {
  text-align: center;
  margin-top: 2rem;
}
</style>
