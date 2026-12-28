export default defineNuxtPlugin((nuxtApp) => {
  const observers = new WeakMap<Element, IntersectionObserver>()

  const stopRevealing = (element: Element): void => {
    observers.get(element)?.disconnect()
    observers.delete(element)
  }

  const startRevealing = (element: Element): void => {
    element.classList.add("reveal")

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      element.classList.add("is-visible")
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && observers.get(element) === observer) {
          element.classList.add("is-visible")
          observer.unobserve(element)
        }
      },
      { threshold: 0.12 },
    )

    observers.set(element, observer)
    observer.observe(element)
  }

  nuxtApp.vueApp.directive("reveal", {
    getSSRProps() {
      return {}
    },
    mounted(element, binding) {
      if (binding.value !== false) {
        startRevealing(element)
      }
    },
    updated(element, binding) {
      const wasEnabled = binding.oldValue !== false
      const isEnabled = binding.value !== false

      if (wasEnabled === isEnabled) {
        return
      }

      if (isEnabled) {
        startRevealing(element)
      } else {
        stopRevealing(element)
        element.classList.remove("reveal", "is-visible")
      }
    },
    unmounted(element) {
      stopRevealing(element)
    },
  })
})
