import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { ModuleKind, transpileModule } from "typescript"

type TestElement = {
  classList: {
    add: (...names: string[]) => void
    remove: (...names: string[]) => void
  }
}

type TestBinding = {
  value?: boolean
  oldValue?: boolean
}

type RevealDirective = {
  getSSRProps: () => object
  mounted: (element: TestElement, binding: TestBinding) => void
  updated: (element: TestElement, binding: TestBinding) => void
  unmounted: (element: TestElement) => void
}

type TestApp = {
  vueApp: {
    directive: (name: string, registered: RevealDirective) => void
  }
}

type RevealPlugin = (app: TestApp) => void

const createFixture = async (options: { reducedMotion?: boolean; supportsObserver?: boolean } = {}) => {
  const observers: TestObserver[] = []

  class TestObserver {
    observed = false
    unobserved = false
    disconnected = false

    constructor(private readonly callback: (entries: { isIntersecting: boolean }[]) => void) {
      observers.push(this)
    }

    observe(): void {
      this.observed = true
    }

    unobserve(): void {
      this.unobserved = true
    }

    disconnect(): void {
      this.disconnected = true
    }

    emit(isIntersecting: boolean): void {
      this.callback([{ isIntersecting }])
    }
  }

  const windowStub: {
    matchMedia: () => { matches: boolean }
    IntersectionObserver?: typeof TestObserver
  } = {
    matchMedia: () => ({ matches: options.reducedMotion ?? false }),
  }
  if (options.supportsObserver !== false) {
    windowStub.IntersectionObserver = TestObserver
  }

  let directive: RevealDirective | undefined
  const app: TestApp = {
    vueApp: {
      directive: (name: string, registered: RevealDirective): void => {
        assert.equal(name, "reveal")
        directive = registered
      },
    },
  }
  const source = await readFile(new URL("../plugins/reveal.ts", import.meta.url), "utf8")
  const javascript = transpileModule(source, {
    compilerOptions: { module: ModuleKind.CommonJS },
  }).outputText
  const module: { exports: { default?: RevealPlugin } } = { exports: {} }

  new Function("module", "exports", "defineNuxtPlugin", "window", "IntersectionObserver", javascript)(
    module,
    module.exports,
    (plugin: RevealPlugin) => plugin,
    windowStub,
    TestObserver,
  )
  assert.ok(module.exports.default)
  module.exports.default(app)
  assert.ok(directive)

  const makeElement = () => {
    const classes = new Set<string>()
    const element: TestElement = {
      classList: {
        add: (...names) => names.forEach((name) => classes.add(name)),
        remove: (...names) => names.forEach((name) => classes.delete(name)),
      },
    }
    return { element, classes }
  }

  return { directive, observers, makeElement }
}

test("reveal keeps its original default intersection behavior", async () => {
  const { directive, observers, makeElement } = await createFixture()
  const { element, classes } = makeElement()

  assert.deepEqual(directive.getSSRProps(), {})
  directive.mounted(element, {})
  assert.deepEqual([...classes], ["reveal"])
  assert.equal(observers.length, 1)
  assert.equal(observers[0]?.observed, true)
  observers[0]?.emit(false)
  assert.equal(classes.has("is-visible"), false)
  observers[0]?.emit(true)
  assert.equal(classes.has("is-visible"), true)
  assert.equal(observers[0]?.unobserved, true)
  directive.unmounted(element)
  assert.equal(observers[0]?.disconnected, true)
})

test("reveal can be disabled and re-enabled without stale observers", async () => {
  const { directive, observers, makeElement } = await createFixture()
  const { element, classes } = makeElement()

  directive.mounted(element, { value: false })
  assert.deepEqual([...classes], [])
  assert.equal(observers.length, 0)
  directive.updated(element, { value: true, oldValue: false })
  assert.deepEqual([...classes], ["reveal"])
  assert.equal(observers.length, 1)
  observers[0]?.emit(true)
  assert.equal(classes.has("is-visible"), true)
  directive.updated(element, { value: false, oldValue: true })
  assert.deepEqual([...classes], [])
  assert.equal(observers[0]?.disconnected, true)
  observers[0]?.emit(true)
  assert.deepEqual([...classes], [])
  directive.updated(element, { value: true, oldValue: false })
  assert.equal(observers.length, 2)
  directive.unmounted(element)
  assert.equal(observers[1]?.disconnected, true)
})

test("reveal immediately shows content for reduced motion or unsupported observers", async () => {
  for (const options of [{ reducedMotion: true }, { supportsObserver: false }]) {
    const { directive, observers, makeElement } = await createFixture(options)
    const { element, classes } = makeElement()

    directive.mounted(element, {})
    assert.deepEqual([...classes], ["reveal", "is-visible"])
    assert.equal(observers.length, 0)
  }
})
