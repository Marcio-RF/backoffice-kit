import { expect, type Locator, type Page } from "@playwright/test"

/** The Detalhe a Dialog roteado shows in page presentation (the default): the frame, not a `dialog` role. */
export const detailOf = (page: Page) => page.locator("[data-slot='routed-dialog'][data-presentation='page']")

/** The single ← of a page, named after where it goes: "Back to Orders". */
export const backLink = (page: Page, to?: string | RegExp) =>
  detailOf(page).getByRole("link", { name: to ? (typeof to === "string" ? `Back to ${to}` : to) : /^Back/ })

/**
 * Waits until React has hydrated the element. The server renders the page before the client takes over,
 * and a click or a `fill` before that goes nowhere; React marks every DOM node it owns with a `__reactProps$` key.
 */
export async function hydrated(target: Locator) {
  await expect
    .poll(() => target.first().evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps$"))))
    .toBe(true)
}

/** Opens a list row (or card) once the page is interactive, then waits for the URL to change. */
export async function openRow(row: Locator) {
  const page = row.page()
  const from = page.url()
  await hydrated(row)
  await row.click()
  await expect(page).not.toHaveURL(from)
}
