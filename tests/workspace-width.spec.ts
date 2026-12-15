import { expect, test, type Page } from "@playwright/test"

test.use({ viewport: { width: 1920, height: 1080 } })

/** Width of the SidebarInset: the page's own box (padding included) matches it. */
async function insetInnerWidth(page: Page) {
  return page.evaluate(() => {
    const inset = document.querySelector("[data-slot='sidebar-inset']") as HTMLElement
    return inset.clientWidth
  })
}

const width = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().width)

test.describe("Workspace width at 1920px", () => {
  test("Orders fills the SidebarInset", async ({ page }) => {
    await page.goto("/orders")
    // A 50-row page may not fill a 1080px-tall viewport, so the list can legitimately
    // auto-load the next page: wait for the list to show data, not for an exact count.
    await expect(page.getByRole("status")).toHaveText(/^\d+ of 2,000 orders$/)
    const inner = await insetInnerWidth(page)
    expect(inner).toBeGreaterThan(1500)
    expect(await width(page, "[data-slot='page-container']")).toBeCloseTo(inner, 0)
  })

  test("the Detail page fills the SidebarInset", async ({ page }) => {
    await page.goto("/orders")
    const href = await page.locator("a[href^='/orders/ORD-']").first().getAttribute("href")
    await page.goto(href!)
    await expect(page.locator("[data-slot='routed-page']")).toBeVisible()
    const inner = await insetInnerWidth(page)
    expect(await width(page, "[data-slot='routed-page']")).toBeCloseTo(inner, 0)
  })

  test("the New order form is at most 960px wide", async ({ page }) => {
    await page.goto("/orders/new")
    await expect(page.getByRole("heading", { name: "New order" })).toBeVisible()
    const form = await width(page, "[data-slot='form-layout']")
    expect(form).toBeLessThanOrEqual(960)
    expect(form).toBeGreaterThan(900)
  })

  test("the Overview KPIs fit the width without stretching", async ({ page }) => {
    await page.goto("/")
    const kpis = page.getByRole("region", { name: "Key metrics" }).locator("> *")
    const count = await kpis.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const w = await kpis.nth(i).evaluate((el) => el.getBoundingClientRect().width)
      expect(w).toBeLessThanOrEqual(420)
      expect(w).toBeGreaterThan(200)
    }
    const row = await page.getByRole("region", { name: "Key metrics" }).evaluate((el) => el.getBoundingClientRect().width)
    expect(row).toBeCloseTo((await insetInnerWidth(page)) - 48, 0)
  })
})
