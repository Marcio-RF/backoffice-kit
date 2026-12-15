import type { Page } from "@playwright/test"

/** The Detalhe a Dialog roteado shows in page presentation (the default): the frame, not a `dialog` role. */
export const detailOf = (page: Page) => page.locator("[data-slot='routed-dialog'][data-presentation='page']")

/** The single ← of a page, named after where it goes: "Back to Orders". */
export const backLink = (page: Page, to?: string | RegExp) =>
  detailOf(page).getByRole("link", { name: to ? (typeof to === "string" ? `Back to ${to}` : to) : /^Back/ })
