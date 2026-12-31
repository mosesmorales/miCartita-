import type { Page } from '@playwright/test'

/**
 * A field that someone can write in. The sheet of the account pages is inert until it starts to come
 * out of its envelope. `fill` does not wait for that, and what it writes before is lost.
 */
export function writableField(page: Page, name: string) {
  return page.getByRole('textbox', { name, exact: true }).and(page.locator(':not([inert] *)'))
}
