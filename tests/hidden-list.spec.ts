import { expect, test, type Page } from "@playwright/test"

import { backLink, detailOf } from "./support/detail"

const loadedOf = async (page: Page) => {
  const text = await page.getByRole("status").innerText()
  const [, loaded] = text.match(/([\d,]+) of [\d,]+ orders/)!
  return Number(loaded.replace(/,/g, ""))
}
const rows = (page: Page) => page.getByRole("table", { name: "Orders" }).getByRole("row")

/** Page requests are Server Actions: POSTs carrying a `next-action` header. */
function countPageRequests(page: Page) {
  const seen: string[] = []
  page.on("request", (r) => {
    if (r.method() === "POST" && r.headers()["next-action"]) seen.push(r.url())
  })
  return seen
}

test.describe("a hidden list asks for no pages", () => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]) {
    test(`at ${viewport.width}px: 4 pages loaded, a Detalhe open for 3s, no request; back, scrolling loads again`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.goto("/orders")
      await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
      await expect
        .poll(async () => {
          await page.mouse.wheel(0, 3000)
          return loadedOf(page)
        })
        .toBeGreaterThanOrEqual(200)
      // Let the pages in flight land, then stand still.
      await page.waitForTimeout(500)
      const loaded = await loadedOf(page)

      const link =
        viewport.width < 768
          ? page.getByRole("list", { name: "Orders" }).getByRole("link").nth(2)
          : rows(page).nth(3)
      await link.evaluate((el) => (el as HTMLElement).click())
      await expect(detailOf(page)).toBeVisible()

      const requests = countPageRequests(page)
      await page.waitForTimeout(3000)
      expect(requests).toEqual([])

      await backLink(page, "Orders").click()
      await expect(detailOf(page)).toBeHidden()
      expect(await loadedOf(page)).toBe(loaded)
      await expect
        .poll(async () => {
          await page.mouse.wheel(0, 4000)
          return loadedOf(page)
        })
        .toBeGreaterThan(loaded)
    })
  }
})
