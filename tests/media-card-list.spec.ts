import { expect, test } from "@playwright/test"

const cards = (page: import("@playwright/test").Page) =>
  page.getByRole("list", { name: "Customers" }).getByRole("listitem")

/** Distinct `top` values among the first cards = rows; the number sharing the first top = cards per row. */
async function cardsInFirstRow(page: import("@playwright/test").Page) {
  const boxes = await cards(page).evaluateAll((els) => els.slice(0, 12).map((el) => el.getBoundingClientRect().top))
  return boxes.filter((top) => Math.abs(top - boxes[0]) < 2).length
}

test.describe("Customers at 1440px is a grid of cards with image", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("shows 5 cards per row and no table", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    expect(await cardsInFirstRow(page)).toBe(5)
    await expect(page.getByRole("table")).toHaveCount(0)
  })

  test("a card has image or initials, name, subtitle and facts", async ({ page }) => {
    await page.goto("/customers")
    const card = cards(page).first()
    await expect(card.locator("[data-slot='card-image']")).toBeVisible()
    await expect(card.locator("[data-slot='card-title']")).not.toBeEmpty()
    await expect(card.locator("[data-slot='card-subtitle']")).toContainText("@")
    const facts = card.locator("[data-slot='card-fact']")
    expect(await facts.count()).toBeLessThanOrEqual(3)
    expect(await facts.count()).toBeGreaterThan(0)
    await expect(facts.first().locator("dd")).toHaveClass(/tabular-nums/)
    expect(await card.locator("[data-slot='card-signal']").count()).toBeLessThanOrEqual(2)
  })

  test("the image is 5:4 and covers", async ({ page }) => {
    await page.goto("/customers")
    const image = cards(page).first().locator("[data-slot='card-image']")
    const box = (await image.boundingBox())!
    expect(box.width / box.height).toBeCloseTo(1.25, 1)
  })

  test("some customers have a photo and some initials", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    await expect(page.locator("[data-slot='card-image'] img").first()).toBeVisible()
    await expect(page.locator("[data-slot='card-image'][data-initials]").first()).toBeVisible()
  })

  test("facts line up at the bottom of neighbouring cards with 0, 1 or 2 signals", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    const rows = await cards(page).evaluateAll((els) =>
      els.slice(0, 15).map((el) => ({
        top: Math.round(el.getBoundingClientRect().top),
        signals: el.querySelectorAll("[data-slot='card-signal']").length,
        lastFactBottom: Math.round(
          [...el.querySelectorAll("[data-slot='card-fact']")].at(-1)!.getBoundingClientRect().bottom,
        ),
        factTops: [...el.querySelectorAll("[data-slot='card-fact']")].map((f) => Math.round(f.getBoundingClientRect().top)),
      })),
    )
    const first = rows.filter((r) => Math.abs(r.top - rows[0].top) < 2)
    expect(new Set(first.map((r) => r.signals)).size).toBeGreaterThan(1)
    expect(new Set(first.map((r) => r.lastFactBottom)).size).toBe(1)
  })

  test("the whole card opens the record through a stretched link on the name", async ({ page }) => {
    await page.goto("/customers")
    const card = cards(page).first()
    await expect(card.getByRole("link")).toHaveCount(1)
    const name = await card.locator("[data-slot='card-title']").innerText()
    const box = (await card.boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 8)
    await expect(page).toHaveURL(/\/customers\/.+/)
    await expect(page.getByRole("heading", { name: name.split("\n")[0] })).toBeVisible()
  })

  test("the actions menu opens without opening the record", async ({ page }) => {
    await page.goto("/customers")
    const card = cards(page).first()
    const trigger = card.getByRole("button", { name: /^Actions for/ })
    const button = (await trigger.boundingBox())!
    const image = (await card.locator("[data-slot='card-image']").boundingBox())!
    expect(button.y).toBeGreaterThanOrEqual(image.y)
    expect(button.y + button.height).toBeLessThanOrEqual(image.y + image.height)
    await expect(card.getByRole("link").getByRole("button")).toHaveCount(0)
    await trigger.click()
    await expect(page.getByRole("menuitem", { name: "View details" })).toBeVisible()
    await expect(page).toHaveURL(/\/customers$/)
  })

  test("hover zooms the image and lifts the card", async ({ page }) => {
    await page.goto("/customers")
    const card = cards(page).first()
    await card.hover()
    await expect
      .poll(() => card.locator("[data-slot='card-image'] > *").first().evaluate((el) => getComputedStyle(el).scale))
      .toBe("1.05")
    await expect.poll(() => card.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none")
    await expect.poll(() => card.evaluate((el) => getComputedStyle(el).translate)).not.toBe("none")
  })

  test("with reduced motion nothing moves on hover", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/customers")
    const card = cards(page).first()
    await card.hover()
    await page.waitForTimeout(400)
    expect(await card.locator("[data-slot='card-image'] > *").first().evaluate((el) => getComputedStyle(el).scale)).toBe("none")
    expect(await card.evaluate((el) => getComputedStyle(el).boxShadow)).toBe("none")
  })

  test("scrolling loads more customers", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    const status = page.getByRole("status").first()
    const loadedOf = async () => Number((await status.innerText()).match(/^([\d,]+) of/)![1].replace(",", ""))
    const before = await loadedOf()
    await page.mouse.wheel(0, 20000)
    await expect.poll(loadedOf).toBeGreaterThan(before)
  })
})

test.describe("Customers at 375px", () => {
  test("cards are horizontal with a 112px image, one column", async ({ page }) => {
    await page.goto("/customers")
    const card = cards(page).first()
    await expect(card).toBeVisible()
    const image = (await card.locator("[data-slot='card-image']").boundingBox())!
    const title = (await card.locator("[data-slot='card-title']").boundingBox())!
    expect(image.width).toBeCloseTo(112, 0)
    expect(title.x).toBeGreaterThan(image.x + image.width - 1)
    expect(await cardsInFirstRow(page)).toBe(1)
  })

  test("three cards fit on a screen", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).nth(2)).toBeVisible()
    await page.getByRole("region", { name: "Customers" }).evaluate((el) => {
      const top = el.querySelector("ul, [role='list']")!.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top)
    })
    const fit = await cards(page).evaluateAll((els) =>
      els.slice(0, 4).map((el) => el.getBoundingClientRect().bottom <= window.innerHeight),
    )
    expect(fit.slice(0, 3)).toEqual([true, true, true])
  })

  test("the actions menu opens without opening the record", async ({ page }) => {
    await page.goto("/customers")
    await cards(page).first().getByRole("button", { name: /^Actions for/ }).click()
    await expect(page.getByRole("menuitem", { name: "View details" })).toBeVisible()
    await expect(page).toHaveURL(/\/customers$/)
  })
})
