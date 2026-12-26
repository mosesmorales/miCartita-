import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** Whoever asks their device for less motion sees every scene already finished. */
export function prefersCalm(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true
}

/** Calls back each time that one of the elements crosses the line where people are reading. */
export function useReadingLine(
  elements: () => Element[],
  line: () => string,
  onReach: (index: number) => void,
) {
  let observer: IntersectionObserver | undefined
  onMounted(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const all = elements()
    observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) onReach(all.indexOf(target))
        }
      },
      { rootMargin: line() },
    )
    for (const element of all) observer.observe(element)
  })
  onBeforeUnmount(() => observer?.disconnect())
}

/** True from the first time that the element comes into view. */
export function useArrival(element: Readonly<Ref<Element | null>>, margin = '0px'): Ref<boolean> {
  const arrived = ref(false)
  let observer: IntersectionObserver | undefined
  onMounted(() => {
    if (typeof IntersectionObserver === 'undefined' || !element.value) {
      arrived.value = true
      return
    }
    observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        arrived.value = true
        observer?.disconnect()
      },
      { rootMargin: margin },
    )
    observer.observe(element.value)
  })
  onBeforeUnmount(() => observer?.disconnect())
  return arrived
}
