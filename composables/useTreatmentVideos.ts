import { createConsola } from 'consola'
import type { Ref } from 'vue'

import { clinicVideoTable, type ClinicVideoRow } from './useClinicVideos'

const videoLogger = createConsola({ defaults: { tag: 'chen-treatment-videos' } })

type VideosByTreatmentResponse = {
  source: 'db' | 'static'
  videos: ClinicVideoRow[]
}

export type TreatmentVideoOptions = {
  categorySlug?: string
  serviceSlug?: string
}

export type TreatmentVideosResult = {
  videos: Ref<ClinicVideoRow[]>
}

// Used only when /api/videos fails. The static table predates the current categories and
// service links, so categories such as botox and hyaluronic-acid, and all services, get no videos.
const getStaticFallbackVideos = (
  categorySlug?: string,
  serviceSlug?: string,
): ClinicVideoRow[] => {
  if (serviceSlug) {
    return []
  }

  if (categorySlug) {
    return clinicVideoTable.filter((video) =>
      video.categoriesBySlug.includes(categorySlug),
    )
  }

  return clinicVideoTable
}

export const useTreatmentVideos = (
  opts: TreatmentVideoOptions,
): TreatmentVideosResult => {
  const { categorySlug, serviceSlug } = opts

  const params = new URLSearchParams()
  if (serviceSlug) {
    params.set('serviceSlug', serviceSlug)
  }
  if (categorySlug) {
    params.set('categorySlug', categorySlug)
  }

  const { data: videos } = useAsyncData<ClinicVideoRow[]>(
    `treatment-videos:${categorySlug ?? ''}:${serviceSlug ?? ''}`,
    () =>
      $fetch<VideosByTreatmentResponse>(`/api/videos?${params.toString()}`)
        .then((p) => p?.videos ?? [])
        .catch(() => {
          videoLogger.warn('treatment_videos_fallback_static', {
            categorySlug,
            serviceSlug,
          })
          return getStaticFallbackVideos(categorySlug, serviceSlug)
        }),
    {
      default: () => [],
      // Hydrate from the server payload, but re-fetch on navigation so DB changes are picked up.
      getCachedData: (key, nuxtApp) =>
        nuxtApp.isHydrating ? nuxtApp.payload.data[key] : undefined,
    },
  )

  return { videos }
}
