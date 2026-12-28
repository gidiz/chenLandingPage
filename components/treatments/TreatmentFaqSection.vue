<template>
  <CardGridSection
    v-if="questions.length"
    :title="`שאלות נפוצות סביב ${shortTitle}`"
    :cards="questionCards"
    section-class="page-section page-section--soft treatment-faq-section"
    container-class="faq-preview"
    grid-class="faq-preview__items treatment-faq-section__items"
    animated
  />
</template>

<script setup lang="ts">
import type { TreatmentQuestion } from '~/composables/treatment-catalog'

const props = defineProps<{
  shortTitle: string
  questions: TreatmentQuestion[]
}>()

const questionCards = computed(() =>
  props.questions.map((question) => ({
    key: question.title,
    title: question.title,
    description: question.answer,
  })),
)
</script>
