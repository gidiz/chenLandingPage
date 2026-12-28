<template>
  <div>
    <PageHero
      eyebrow="שאלות נפוצות"
      title="תשובות ברורות לפני שמתחילים טיפול"
      subtitle="ריכזנו כאן את השאלות שעולות הכי הרבה בפגישות הייעוץ: על טיפולים אסתטיים, הזעת יתר, זמני החלמה ותיאום ציפיות."
    />

    <CardGridSection
      :cards="faqCards"
      section-class="page-section"
      grid-class="faq-preview__items"
      :heading-level="2"
    />
  </div>
</template>

<script setup lang="ts">
const faqItems = [
  {
    question: "איך יודעים איזה טיפול מתאים לי?",
    answer:
      "מתחילים באבחון מסודר של מבנה הפנים, איכות העור, אזור הטיפול והמטרה שלך. רק אחר כך בוחרים טיפול.",
  },
  {
    question: "האם כל טיפול דורש זמן החלמה?",
    answer:
      "לא. יש טיפולים עם חזרה מהירה לשגרה ויש כאלה שדורשים מספר ימי התאוששות קלים. לכן חשוב לקבל התאמה אישית מראש.",
  },
  {
    question: "אפשר לשלב כמה טיפולים יחד?",
    answer:
      "במקרים רבים כן, אבל השילוב צריך להיקבע לפי מצב רפואי, מטרה וסדר טיפולים נכון.",
  },
  {
    question: "האם התוצאה תמיד מיידית?",
    answer:
      "תלוי בטיפול. יש טיפולים עם תוצאה מהירה ויש כאלה שהתוצאה נבנית בהדרגה לאורך שבועות.",
  },
];
const faqCards = faqItems.map((item) => ({
  key: item.question,
  title: item.question,
  description: item.answer,
}))

const seoDescription =
  "תשובות לשאלות נפוצות על טיפולים אסתטיים והזעת יתר בקליניקה של ד\"ר חן פרדו בכפר סבא: התאמה אישית, תהליך הטיפול, זמני החלמה ותוצאות."

useSeoMeta({
  title: "שאלות נפוצות על טיפולים אסתטיים והזעת יתר | ד\"ר חן פרדו",
  description: seoDescription,
  ogTitle: "שאלות נפוצות על טיפולים אסתטיים והזעת יתר | ד\"ר חן פרדו",
  ogDescription: seoDescription,
  ogImage: "https://drchenpardo.co.il/og-image.jpg",
  ogUrl: "https://drchenpardo.co.il/faq",
  ogType: "website",
  twitterCard: "summary_large_image",
  twitterTitle: "שאלות נפוצות על טיפולים אסתטיים והזעת יתר | ד\"ר חן פרדו",
  twitterDescription: seoDescription,
})

useHead({
  script: [
    {
      type: 'application/ld+json',
      key: 'faq-schema',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      }),
    },
  ],
})
</script>