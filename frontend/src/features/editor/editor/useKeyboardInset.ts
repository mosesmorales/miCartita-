import { onBeforeUnmount, onMounted, shallowRef, type CSSProperties, type Ref } from 'vue'

/** Smaller differences are the browser's own bars, not a keyboard. */
const MIN_KEYBOARD = 120

/**
 * The keyboard of a phone covers the page instead of shrinking it. This keeps
 * the editor inside what is left, so the letter stays in sight while writing.
 */
export function useKeyboardInset(): Readonly<Ref<CSSProperties | undefined>> {
  const style = shallowRef<CSSProperties>()

  function update() {
    const view = window.visualViewport
    if (!view) return
    const covered = window.innerHeight - view.height * view.scale
    style.value =
      covered > MIN_KEYBOARD
        ? { height: `calc(100% - ${covered}px)`, translate: `0 ${view.offsetTop}px` }
        : undefined
  }

  onMounted(() => {
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)
  })
  onBeforeUnmount(() => {
    window.visualViewport?.removeEventListener('resize', update)
    window.visualViewport?.removeEventListener('scroll', update)
  })
  return style
}
