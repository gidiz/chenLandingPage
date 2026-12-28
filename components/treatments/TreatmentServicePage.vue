<template>
  <div>
    <section class="page-section page-section--soft" aria-label="מידע רפואי כללי">
      <div class="container">
        <p class="page-card treatment-disclaimer">
          המידע באתר הוא כללי ואינו מחליף ייעוץ, בדיקה או אבחון רפואי אישי.
          ההתאמה לטיפול נקבעת רק לאחר הערכה רפואית.
        </p>
      </div>
    </section>

    <TreatmentPageShell
      :eyebrow="category.title"
      :title="service.title"
      :short-title="service.shortTitle"
      :subtitle="service.description"
      :suitability="service.suitability"
      :process="service.process"
      :expectations="service.expectations"
      :cta-label="service.ctaLabel"
      :questions="service.questions"
    />

    <section v-if="category.slug === 'hyperhidrosis'" class="page-section" v-reveal>
      <div class="container page-card">
        <p>
          המידע באתר הוא כללי ואינו מחליף ייעוץ, בדיקה או אבחון רפואי אישי.
          התאמת הטיפול והסיכונים נבחנים בנפרד לכל אזור ולכל אדם. אין הבטחה
          להפסקת הזעה מלאה או לתוצאה קבועה.
        </p>
      </div>
    </section>

    <TreatmentVideoSection :category-slug="category.slug" :service-slug="service.slug" />

    <CardGridSection
      :title="`עוד טיפולים ב${category.shortTitle}`"
      :cards="relatedServiceCards"
      animated
    />
  </div>
</template>

<script setup lang="ts">
import TreatmentPageShell from './TreatmentPageShell.vue'
import TreatmentVideoSection from './TreatmentVideoSection.vue'

const props = defineProps<{
  categorySlug: string;
  serviceSlug: string;
}>();

const { getServiceBySlugs } = useTreatmentCatalog()
const result = getServiceBySlugs(props.categorySlug, props.serviceSlug)

if (!result) {
  throw createError({
    statusCode: 404,
    statusMessage: "Treatment service not found",
  })
}

const { category, service } = result
const relatedServices = category.services.filter(
  (relatedService) => relatedService.slug !== service.slug,
)
const relatedServiceCards = computed(() => [
  ...relatedServices.map((relatedService) => ({
    key: `/${category.slug}/${relatedService.slug}`,
    title: relatedService.title,
    description: relatedService.shortDescription,
    to: `/${category.slug}/${relatedService.slug}`,
  })),
  {
    key: `/${category.slug}`,
    title: 'חזרה לעמוד הקטגוריה',
    description: `לעמוד המרכזי של ${category.title} עם כל הטיפולים וההסבר הרחב על תחום הטיפול.`,
    to: `/${category.slug}`,
    accent: true,
  },
])

const route = useRoute()
const canonicalUrl = `https://drchenpardo.co.il${route.path}`

useSeoMeta({
  title: service.seoTitle,
  description: service.seoDescription,
  ogTitle: service.seoTitle,
  ogDescription: service.seoDescription,
  ogImage: 'https://drchenpardo.co.il/og-image.jpg',
  ogUrl: canonicalUrl,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: service.seoTitle,
  twitterDescription: service.seoDescription,
})

useHead({
  script: [
    {
      type: 'application/ld+json',
      key: 'service-schema',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        name: service.seoTitle,
        description: service.seoDescription,
        url: canonicalUrl,
        provider: {
          '@type': 'MedicalBusiness',
          '@id': 'https://drchenpardo.co.il/#business',
          name: 'ד"ר חן פרדו',
          url: 'https://drchenpardo.co.il',
        },
      }).replace(/</g, '\\u003c'),
    },
    ...(service.questions.length
      ? [
          {
            type: 'application/ld+json',
            key: 'service-faq-schema',
            innerHTML: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              '@id': `${canonicalUrl}#faq`,
              mainEntity: service.questions.map((question) => ({
                '@type': 'Question',
                name: question.title,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: question.answer,
                },
              })),
            }).replace(/</g, '\\u003c'),
          },
        ]
      : []),
  ],
})
</script>
