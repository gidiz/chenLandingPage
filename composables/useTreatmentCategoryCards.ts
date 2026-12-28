import { computed, type ComputedRef } from 'vue'

type TreatmentCategoryCard = {
  key: string
  title: string
  description: string
  to: string
}

export const useTreatmentCategoryCards = (): ComputedRef<TreatmentCategoryCard[]> => {
  const { treatmentCategories } = useTreatmentCatalog()

  return computed(() =>
    treatmentCategories.value.map((category) => ({
      key: category.slug,
      title: category.title,
      description: category.description,
      to: `/${category.slug}`,
    })),
  )
}
