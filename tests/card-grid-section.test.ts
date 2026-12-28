import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { compileScript, parse } from "@vue/compiler-sfc"
import { renderToString } from "@vue/server-renderer"
import { ModuleKind, ScriptTarget, transpileModule } from "typescript"
import { computed, createSSRApp, defineComponent, h, ref, type Component, type ComputedRef, type VNode } from "vue"

const requireModule = createRequire(import.meta.url)

const NuxtLinkStub = defineComponent({
  props: {
    to: { type: String, required: true },
  },
  setup(props, { attrs, slots }) {
    return () => h("a", { ...attrs, href: props.to }, slots.default?.())
  },
})

const EmptyStub = defineComponent(() => () => null)

const transpile = (source: string): string =>
  transpileModule(source, {
    compilerOptions: {
      module: ModuleKind.CommonJS,
      target: ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText

const loadComponent = async (
  path: string,
  globals: Record<string, unknown> = {},
): Promise<Component> => {
  const filename = fileURLToPath(new URL(path, import.meta.url))
  const source = await readFile(filename, "utf8")
  const { descriptor, errors } = parse(source, { filename })
  assert.deepEqual(errors, [])
  const script = compileScript(descriptor, { id: "card-grid-test", inlineTemplate: true })
  const module: { exports: { default?: Component } } = { exports: {} }
  const dependencies = (name: string): unknown => {
    if (name === "#components") return { NuxtLink: NuxtLinkStub }
    if (name.endsWith(".vue")) return { __esModule: true, default: EmptyStub }
    return requireModule(name)
  }
  const entries = Object.entries(globals)

  new Function("require", "module", "exports", ...entries.map(([key]) => key), transpile(script.content))(
    dependencies,
    module,
    module.exports,
    ...entries.map(([, value]) => value),
  )

  assert.ok(module.exports.default, `Expected a component in ${path}`)
  return module.exports.default
}

type CategoryCard = {
  key: string
  title: string
  description: string
  to: string
}

const loadCategoryCardsComposable = async (
  useCatalog: () => object,
): Promise<() => ComputedRef<CategoryCard[]>> => {
  const source = await readFile(new URL("../composables/useTreatmentCategoryCards.ts", import.meta.url), "utf8")
  const module: { exports: { useTreatmentCategoryCards?: () => ComputedRef<CategoryCard[]> } } = { exports: {} }

  new Function("require", "module", "exports", "useTreatmentCatalog", transpile(source))(
    requireModule,
    module,
    module.exports,
    useCatalog,
  )

  assert.ok(module.exports.useTreatmentCategoryCards)
  return module.exports.useTreatmentCategoryCards
}

const render = async (
  component: Component,
  cardGrid: Component,
  props: Record<string, unknown> = {},
  slots: Record<string, () => VNode> = {},
): Promise<{ html: string; revealBindings: unknown[] }> => {
  const revealBindings: unknown[] = []
  const root = defineComponent({
    setup: () => () => h(component, props, slots),
  })
  const app = createSSRApp(root)
  app.component("CardGridSection", cardGrid)
  app.component("NuxtLink", NuxtLinkStub)
  app.component("PageHero", EmptyStub)
  app.directive("reveal", {
    getSSRProps(binding) {
      revealBindings.push(binding.value)
      return {}
    },
  })

  return { html: await renderToString(app), revealBindings }
}

const cardsIn = (html: string) =>
  Array.from(html.matchAll(/<(a|article)\b([^>]*)>([\s\S]*?)<\/\1>/g))
    .map((match) => {
      const [, tag, attributes = "", content = ""] = match
      const className = attributes.match(/\bclass="([^"]*)"/)?.[1] ?? ""
      const heading = content.match(/<(h[23])\b[^>]*>([\s\S]*?)<\/\1>/)
      return {
        tag,
        className,
        href: attributes.match(/\bhref="([^"]*)"/)?.[1] ?? null,
        to: attributes.match(/\bto="([^"]*)"/)?.[1] ?? null,
        heading: heading?.[1] ?? null,
        title: heading?.[2] ?? null,
        description: content.match(/<p\b[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? null,
        accent: className.split(/\s+/).includes("page-card--accent"),
      }
    })
    .filter((card) => card.className.split(/\s+/).includes("page-card"))

const makeCatalog = () => {
  const category = {
    slug: "category",
    title: "Category",
    shortTitle: "category",
    description: "Category description",
    eyebrow: "Treatments",
    intro: "Category introduction",
    seoTitle: "Category SEO",
    seoDescription: "Category SEO description",
    services: [
      {
        slug: "first",
        title: "First treatment",
        shortTitle: "first treatment",
        shortDescription: "First summary",
        description: "First description",
        suitability: "Suitability",
        process: "Process",
        expectations: "Expectations",
        ctaLabel: "Book",
        seoTitle: "First SEO",
        seoDescription: "First SEO description",
        questions: [{ title: "First question", answer: "First answer" }],
      },
      {
        slug: "second",
        title: "Second treatment",
        shortTitle: "second treatment",
        shortDescription: "Second summary",
        description: "Second description",
        suitability: "Suitability",
        process: "Process",
        expectations: "Expectations",
        ctaLabel: "Book",
        seoTitle: "Second SEO",
        seoDescription: "Second SEO description",
        questions: [],
      },
    ],
  }
  const categories = ref([category])
  const catalog = {
    treatmentCategories: categories,
    getCategoryBySlug: (slug: string) =>
      categories.value.find((item) => item.slug === slug) ?? null,
    getServiceBySlugs: (categorySlug: string, serviceSlug: string) => {
      const match = categories.value.find((item) => item.slug === categorySlug)
      const service = match?.services.find((item) => item.slug === serviceSlug)
      return match && service ? { category: match, service } : null
    },
  }

  return { category, categories, catalog }
}

const makeGlobals = async (catalog: ReturnType<typeof makeCatalog>["catalog"]) => ({
  computed,
  useTreatmentCatalog: () => catalog,
  useTreatmentCategoryCards: await loadCategoryCardsComposable(() => catalog),
  useNuxtApp: () => ({ $analytics: { trackEvent: () => undefined } }),
  useSeoMeta: () => undefined,
  useHead: () => undefined,
  useRoute: () => ({ path: "/category/first" }),
  createError: ({ statusMessage }: { statusMessage: string }) => new Error(statusMessage),
})

test("shared section renders linked and informational cards, accents, headings, and its CTA slot", async () => {
  const cardGrid = await loadComponent("../components/CardGridSection.vue")
  const { html, revealBindings } = await render(cardGrid, cardGrid, {
    id: "services",
    title: "Services",
    sectionClass: "treatments-section",
    gridClass: "treatment-category-grid",
    cardClass: "treatment-category-card",
    headingLevel: 2,
    animated: true,
    cards: [
      { key: "link", title: "Link", description: "Link description", to: "/link" },
      { key: "info", title: "Question", description: "Answer" },
      { key: "back", title: "Back", description: "Category page", to: "/category", accent: true },
    ],
  }, {
    after: () => h("a", { href: "/all", class: "cta-button" }, "All services"),
  })
  const cards = cardsIn(html)

  assert.match(html, /<section[^>]*id="services"/)
  assert.match(html, /<h2 class="section-title">Services<\/h2>/)
  assert.match(html, /reveal--stagger/)
  assert.match(html, /href="\/all"[^>]*class="cta-button"/)
  assert.deepEqual(revealBindings, [true, true])
  assert.deepEqual(cards.map(({ tag, href, to, heading, title, description, accent }) => ({
    tag, href, to, heading, title, description, accent,
  })), [
    { tag: "a", href: "/link", to: null, heading: "h2", title: "Link", description: "Link description", accent: false },
    { tag: "article", href: null, to: null, heading: "h2", title: "Question", description: "Answer", accent: false },
    { tag: "a", href: "/category", to: null, heading: "h2", title: "Back", description: "Category page", accent: true },
  ])
})

test("home and catalog use the same reactive category cards and retain the catalog CTA", async () => {
  const { category, categories, catalog } = makeCatalog()
  const globals = await makeGlobals(catalog)
  const cards = globals.useTreatmentCategoryCards()
  assert.deepEqual(cards.value, [{
    key: "category",
    title: "Category",
    description: "Category description",
    to: "/category",
  }])
  categories.value = [{ ...category, slug: "updated", title: "Updated" }]
  assert.equal(cards.value[0]?.to, "/updated")
  assert.equal(cards.value[0]?.title, "Updated")
  categories.value = [category]

  const [cardGrid, home, catalogPage] = await Promise.all([
    loadComponent("../components/CardGridSection.vue"),
    loadComponent("../components/TreatmentsSection.vue", globals),
    loadComponent("../pages/treatments/index.vue", globals),
  ])
  const [homeResult, catalogResult] = await Promise.all([
    render(home, cardGrid),
    render(catalogPage, cardGrid),
  ])
  const expected = [{ href: "/category", title: "Category", description: "Category description" }]

  assert.deepEqual(cardsIn(homeResult.html).map(({ href, title, description }) => ({ href, title, description })), expected)
  assert.deepEqual(cardsIn(catalogResult.html).map(({ href, title, description }) => ({ href, title, description })), expected)
  assert.match(homeResult.html, /<section[^>]*id="treatments"/)
  assert.match(homeResult.html, /<a(?=[^>]*\bhref="\/treatments")(?=[^>]*\bclass="cta-button")[^>]*>/)
  assert.deepEqual(homeResult.revealBindings, [true, true])
  assert.deepEqual(catalogResult.revealBindings, [false, false])
})

test("category and related-treatment sections preserve destinations, exclusions, and the back card", async () => {
  const { catalog } = makeCatalog()
  const globals = await makeGlobals(catalog)
  const [cardGrid, categoryPage, servicePage] = await Promise.all([
    loadComponent("../components/CardGridSection.vue"),
    loadComponent("../components/treatments/TreatmentCategoryPage.vue", globals),
    loadComponent("../components/treatments/TreatmentServicePage.vue", globals),
  ])
  const [categoryResult, serviceResult] = await Promise.all([
    render(categoryPage, cardGrid, { categorySlug: "category" }),
    render(servicePage, cardGrid, { categorySlug: "category", serviceSlug: "first" }),
  ])
  const links = (html: string) =>
    cardsIn(html).filter((card) => card.tag === "a")
      .map(({ href, title, description, accent }) => ({ href, title, description, accent }))

  assert.deepEqual(links(categoryResult.html), [
    { href: "/category/first", title: "First treatment", description: "First summary", accent: false },
    { href: "/category/second", title: "Second treatment", description: "Second summary", accent: false },
  ])
  assert.deepEqual(links(serviceResult.html), [
    { href: "/category/second", title: "Second treatment", description: "Second summary", accent: false },
    {
      href: "/category",
      title: "חזרה לעמוד הקטגוריה",
      description: "לעמוד המרכזי של Category עם כל הטיפולים וההסבר הרחב על תחום הטיפול.",
      accent: true,
    },
  ])
})

test("FAQ sections preserve article headings and omit an empty treatment FAQ", async () => {
  const { catalog } = makeCatalog()
  const globals = await makeGlobals(catalog)
  const [cardGrid, treatmentFaq, faqPage] = await Promise.all([
    loadComponent("../components/CardGridSection.vue"),
    loadComponent("../components/treatments/TreatmentFaqSection.vue", globals),
    loadComponent("../pages/faq.vue", globals),
  ])
  const [populated, empty, page] = await Promise.all([
    render(treatmentFaq, cardGrid, {
      shortTitle: "treatment",
      questions: [{ title: "Question", answer: "Answer" }],
    }),
    render(treatmentFaq, cardGrid, { shortTitle: "treatment", questions: [] }),
    render(faqPage, cardGrid),
  ])

  assert.match(populated.html, /שאלות נפוצות סביב treatment/)
  assert.deepEqual(cardsIn(populated.html).map(({ tag, heading, title, description }) => ({
    tag, heading, title, description,
  })), [{ tag: "article", heading: "h3", title: "Question", description: "Answer" }])
  assert.doesNotMatch(empty.html, /<section\b/)
  assert.equal(cardsIn(page.html).length, 4)
  assert.ok(cardsIn(page.html).every((card) => card.tag === "article" && card.heading === "h2"))
})
