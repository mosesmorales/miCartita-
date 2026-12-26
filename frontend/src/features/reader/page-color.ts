import { onScopeDispose, watchEffect } from 'vue'

/**
 * Paints the page and the bars of the phone with the color of the desk while this page is open.
 * Without a color, the page keeps the one it had.
 */
export function usePageColor(color: () => string | undefined) {
  const root = document.documentElement
  const bars = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  const usual = bars?.content

  function paint(value: string | undefined) {
    root.style.backgroundColor = value ?? ''
    if (bars) bars.content = value ?? usual!
  }

  watchEffect(() => paint(color()))
  onScopeDispose(() => paint(undefined))
}
