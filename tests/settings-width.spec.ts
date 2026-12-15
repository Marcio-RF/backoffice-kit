import { expect, test } from "@playwright/test"

test.use({ viewport: { width: 1920, height: 1080 } })

test("the Settings form sections sit in a readable column of at most 960px", async ({ page }) => {
  await page.goto("/settings")
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible()
  const width = await page
    .locator("[data-slot='form-layout']")
    .first()
    .evaluate((el) => el.getBoundingClientRect().width)
  expect(width).toBeLessThanOrEqual(960)
  expect(width).toBeGreaterThan(900)
  // The section is inside it, not beside it.
  await expect(page.locator("[data-slot='form-layout'] section").first()).toBeVisible()
})
