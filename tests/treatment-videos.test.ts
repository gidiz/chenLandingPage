import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { ModuleKind, transpileModule } from "typescript"
import { clinicVideoTable, type ClinicVideoRow } from "../composables/useClinicVideos"

type TestNuxtApp = {
  isHydrating: boolean
  payload: { data: Record<string, ClinicVideoRow[]> }
}

type AsyncDataOptions = {
  default: () => ClinicVideoRow[]
  getCachedData: (key: string, nuxtApp: TestNuxtApp) => ClinicVideoRow[] | undefined
}

type VideoOptions = { categorySlug?: string; serviceSlug?: string }

const makeVideo = (title: string): ClinicVideoRow => ({
  url: "https://www.youtube.com/watch?v=hzniQVbtebk",
  title,
  desc: "",
  shortDesc: "",
  categoriesBySlug: [],
  categoriesInHebrow: [],
})

const loadVideos = async (
  options: VideoOptions,
  setup: {
    isHydrating: boolean
    payload?: ClinicVideoRow[]
    fetchVideos?: () => Promise<{ videos: ClinicVideoRow[] }>
  },
) => {
  const requests: string[] = []
  let settled: Promise<void> = Promise.resolve()

  // Mirrors Nuxt: any non-null initial value during hydration counts as success and skips the fetch.
  const useAsyncData = (
    key: string,
    handler: () => Promise<ClinicVideoRow[]>,
    asyncOptions: AsyncDataOptions,
  ) => {
    const nuxtApp: TestNuxtApp = {
      isHydrating: setup.isHydrating,
      payload: { data: setup.payload ? { [key]: setup.payload } : {} },
    }
    const data = { value: asyncOptions.getCachedData(key, nuxtApp) ?? asyncOptions.default() }
    if (!setup.isHydrating) {
      settled = handler().then((videos) => {
        data.value = videos
      })
    }
    return { data }
  }

  const source = await readFile(new URL("../composables/useTreatmentVideos.ts", import.meta.url), "utf8")
  const module: {
    exports: { useTreatmentVideos?: (options: VideoOptions) => { videos: { value: ClinicVideoRow[] } } }
  } = { exports: {} }
  new Function("require", "module", "exports", "useAsyncData", "$fetch",
    transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS } }).outputText)(
    (name: string) => name === "consola"
      ? { createConsola: () => ({ warn: () => undefined }) }
      : { clinicVideoTable },
    module,
    module.exports,
    useAsyncData,
    (url: string) => {
      requests.push(url)
      return setup.fetchVideos?.() ?? Promise.resolve({ videos: [] })
    },
  )
  assert.ok(module.exports.useTreatmentVideos)

  const { videos } = module.exports.useTreatmentVideos(options)
  return { initial: videos.value, videos, requests, settle: () => settled }
}

test("hydration keeps the videos rendered by the server for categories and services", async () => {
  const payload = [makeVideo("From server")]

  for (const options of [
    { categorySlug: "botox" },
    { categorySlug: "skin-quality" },
    { categorySlug: "botox", serviceSlug: "botox-upper-face" },
  ]) {
    const { initial, requests } = await loadVideos(options, { isHydrating: true, payload })
    assert.deepEqual(initial, payload)
    assert.deepEqual(requests, [])
  }
})

test("client navigation ignores cached videos and shows only freshly fetched ones", async () => {
  const fresh = [makeVideo("Fresh")]
  const { initial, videos, requests, settle } = await loadVideos({ categorySlug: "technology" }, {
    isHydrating: false,
    payload: [makeVideo("Stale")],
    fetchVideos: () => Promise.resolve({ videos: fresh }),
  })

  assert.deepEqual(initial, [])
  await settle()
  assert.deepEqual(videos.value, fresh)
  assert.deepEqual(requests, ["/api/videos?categorySlug=technology"])
})

test("static videos are used only when the request fails", async () => {
  const { videos, settle } = await loadVideos({ categorySlug: "technology" }, {
    isHydrating: false,
    fetchVideos: () => Promise.reject(new Error("offline")),
  })

  await settle()
  assert.ok(videos.value.length > 0)
  assert.ok(videos.value.every((video) => video.categoriesBySlug.includes("technology")))
})
