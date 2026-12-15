import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

// The pairs the blocks build (state text on a tint, muted text on a card…) only exist in
// the rendered page, so the theme-token check (scripts/check-contrast.py) cannot see them.
const pages = [
  { name: "Overview", path: "/" },
  { name: "Orders", path: "/orders" },
  { name: "New order", path: "/orders/new" },
  { name: "Customers", path: "/customers" },
  { name: "Settings", path: "/settings" },
  { name: "Fixtures", path: "/fixtures" },
]

/** Opens the first record of a list as a full page, so its Detail is the whole document. */
async function firstRecordOf(page: Page, list: string) {
  await page.goto(list)
  const href = await page.locator(`main a[href^='${list}/']:not([href$='/new'])`).first().getAttribute("href")
  return href!.split("?")[0]
}

async function contrastViolations(page: Page) {
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze()
  return violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(" ")}: ${n.any[0]?.message ?? v.help}`))
}

for (const scheme of ["light", "dark"] as const) {
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 1280, height: 800 },
  ]) {
    test.describe(`${scheme} at ${viewport.width}px`, () => {
      test.use({ colorScheme: scheme, viewport })

      for (const { name, path } of pages) {
        test(`${name}: text has AA contrast`, async ({ page }) => {
          await page.goto(path)
          expect(await contrastViolations(page)).toEqual([])
        })
      }

      test("Order Detail: text has AA contrast", async ({ page }) => {
        await page.goto(await firstRecordOf(page, "/orders"))
        expect(await contrastViolations(page)).toEqual([])
      })

      test("Customer record: text has AA contrast", async ({ page }) => {
        await page.goto(await firstRecordOf(page, "/customers"))
        expect(await contrastViolations(page)).toEqual([])
      })
    })
  }
}
