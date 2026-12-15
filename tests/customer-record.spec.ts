import { expect, test, type Page } from "@playwright/test"

import { undersizedTargets } from "./support/touch-targets"
import { backLink, detailOf, hydrated } from "./support/detail"

const cards = (page: Page) => page.getByRole("list", { name: "Customers" }).getByRole("listitem")
const hero = (page: Page) => page.locator("[data-slot='record-hero']")
const tabs = (page: Page) => page.getByRole("tablist")
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))

/** Opens the first customer that has a photo, from the list, in page presentation. */
async function openFromList(page: Page) {
  await page.goto("/customers")
  await expect(cards(page).first()).toBeVisible()
  const link = cards(page).first().getByRole("link")
  await hydrated(link)
  await link.click()
  await expect(page).toHaveURL(/\/customers\/.+/)
  await expect(detailOf(page)).toBeVisible()
  // The record streams in after the frame.
  await expect(hero(page).getByRole("heading", { level: 1 })).toBeVisible()
  await expect(tabs(page)).toBeVisible()
  // The Detalhe assembles itself for a moment (things slide in): measure it once it has settled.
  await expect(detailOf(page)).not.toHaveAttribute("data-entering", "")
}

test.describe("Ficha de registo at 1280px", () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test("opens from the list as a page, with the name once, as the h1 of the hero", async ({ page }) => {
    await openFromList(page)
    const name = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
    await expect(hero(page).getByRole("heading", { level: 1 })).toHaveText(name)
    await expect(page.getByRole("heading", { name })).toHaveCount(1)
    await expect(backLink(page, "Customers")).toBeVisible()
    await expect(page.locator("#main")).toHaveAttribute("hidden", "")
  })

  test("the hero has a 248px photo (or initials), status signals, contact, a note and at most 3 secondary actions", async ({
    page,
  }) => {
    await openFromList(page)
    const image = hero(page).locator("[data-slot='routed-dialog-highlight']")
    const box = (await image.boundingBox())!
    expect(box.width).toBeCloseTo(248, 0)
    expect(box.height).toBeCloseTo(248, 0)
    await expect(hero(page).getByRole("link", { name: /@/ })).toHaveAttribute("href", /^mailto:/)
    await expect(hero(page).locator("[data-slot='record-hero-note']")).not.toBeEmpty()
    const actions = hero(page).locator("[data-slot='record-hero-actions']").getByRole("button")
    expect(await actions.count()).toBeLessThanOrEqual(3)
    expect(await actions.count()).toBeGreaterThan(0)
    const nameSize = await hero(page)
      .getByRole("heading", { level: 1 })
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(nameSize).toBe(44)
  })

  test("a customer without photo shows the initials and 'Add photo'", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    const noPhoto = cards(page).filter({ has: page.locator("[data-slot='card-image'][data-initials]") })
    await noPhoto.first().getByRole("link").click()
    await expect(detailOf(page)).toBeVisible()
    await expect(tabs(page)).toBeVisible()
    await expect(hero(page).locator("[data-slot='routed-dialog-highlight'][data-initials]")).toBeVisible()
    await expect(hero(page).getByRole("button", { name: "Add photo" })).toBeVisible()
  })

  test("summary tiles are 4 in a row, each with a main value and its context", async ({ page }) => {
    await openFromList(page)
    const tiles = page.locator("[data-slot='record-summary-tile']")
    await expect(tiles).toHaveCount(4)
    const tops = await tiles.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
    await expect(tiles.first().locator("[data-slot='record-summary-value']")).not.toBeEmpty()
    await expect(tiles.first().locator("[data-slot='record-summary-context']")).not.toBeEmpty()
    await expect(tiles.first().locator("[data-slot='record-summary-value']")).toHaveClass(/tabular-nums/)
  })

  test("Now and Next sit side by side, before the tabs, and only exist when there is something", async ({ page }) => {
    await openFromList(page)
    const now = page.locator("[data-slot='record-now']")
    const next = page.locator("[data-slot='record-next']")
    // At least one of them exists for the first customer; a customer with neither renders neither.
    expect((await now.count()) + (await next.count())).toBeGreaterThan(0)
    if ((await now.count()) && (await next.count())) {
      const a = (await now.boundingBox())!
      const b = (await next.boundingBox())!
      expect(Math.abs(a.y - b.y)).toBeLessThan(2)
    }
    const tabsBox = (await tabs(page).boundingBox())!
    const first = (await page.locator("[data-slot='record-now'], [data-slot='record-next']").first().boundingBox())!
    expect(first.y + first.height).toBeLessThanOrEqual(tabsBox.y + 1)
  })

  test("the first tab is the Timeline: a log grouped by month, one line per event", async ({ page }) => {
    await openFromList(page)
    const tab = tabs(page).getByRole("tab").first()
    await expect(tab).toHaveText("Timeline")
    await expect(tab).toHaveAttribute("aria-selected", "true")
    const panel = page.getByRole("tabpanel")
    await expect(panel.getByRole("heading", { level: 3 }).first()).toContainText(/20\d\d/)
    const row = panel.locator("[data-slot='timeline-row']").first()
    await expect(row.locator("time")).toBeVisible()
    await expect(row.getByRole("link")).toHaveCount(1)
    const width = await panel.locator("[data-slot='timeline']").evaluate((el) => el.getBoundingClientRect().width)
    expect(width).toBeLessThanOrEqual(1120)
    // Details live in the subject tabs, not in the log: no images in the Timeline.
    await expect(panel.locator("img")).toHaveCount(0)
  })

  test("there is a tab per subject, in one row", async ({ page }) => {
    await openFromList(page)
    const names = await tabs(page).getByRole("tab").allInnerTexts()
    expect(names.length).toBeGreaterThanOrEqual(4)
    expect(names[0]).toBe("Timeline")
    const tops = await tabs(page).getByRole("tab").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(1)
  })

  test("tabs stick under the shell header while scrolling, and switching tab keeps the scroll", async ({ page }) => {
    await openFromList(page)
    await page.mouse.wheel(0, 1100)
    await expect.poll(() => scrollY(page)).toBeGreaterThan(900)
    const header = (await page.locator("header").first().boundingBox())!
    await expect
      .poll(async () => Math.abs((await tabs(page).boundingBox())!.y - (header.y + header.height)))
      .toBeLessThanOrEqual(1)
    const before = await scrollY(page)
    await tabs(page).getByRole("tab").nth(1).click()
    await expect(tabs(page).getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true")
    await page.waitForTimeout(200)
    expect(Math.abs((await scrollY(page)) - before)).toBeLessThan(3)
    const stuck = (await tabs(page).boundingBox())!
    expect(Math.abs(stuck.y - (header.y + header.height))).toBeLessThanOrEqual(1)
  })

  test("the footer keeps the everyday actions", async ({ page }) => {
    await openFromList(page)
    const footer = page.locator("[data-slot='routed-dialog-footer']")
    await expect(footer.getByRole("button", { name: "Edit" })).toBeVisible()
  })

  test("a subject tab links to the order, and the ← comes back to the customer", async ({ page }) => {
    await openFromList(page)
    const name = await hero(page).getByRole("heading", { level: 1 }).innerText()
    await tabs(page).getByRole("tab", { name: "Orders" }).click()
    await page.getByRole("tabpanel").getByRole("link").first().click()
    await expect(page).toHaveURL(/\/orders\/ORD-/)
    await expect(backLink(page, name)).toBeVisible()
  })

  test("F5 opens the full page with the same record", async ({ page }) => {
    await openFromList(page)
    const name = await hero(page).getByRole("heading", { level: 1 }).innerText()
    const url = page.url()
    await page.reload()
    await expect(page).toHaveURL(url)
    await expect(detailOf(page)).toHaveCount(0)
    await expect(page.locator("[data-slot='routed-page']")).toBeVisible()
    await expect(hero(page).getByRole("heading", { level: 1, name })).toBeVisible()
    await expect(tabs(page).getByRole("tab").first()).toHaveText("Timeline")
    await expect(page.getByRole("link", { name: "Back to Customers" })).toBeVisible()
  })
})

test.describe("Ficha de registo at 375px", () => {
  test("the photo becomes a wide strip at the top", async ({ page }) => {
    await openFromList(page)
    const image = (await hero(page).locator("[data-slot='routed-dialog-highlight']").boundingBox())!
    const frame = (await detailOf(page).boundingBox())!
    expect(image.width).toBeGreaterThan(330)
    expect(image.width / image.height).toBeCloseTo(4 / 3, 1)
    const name = (await hero(page).getByRole("heading", { level: 1 }).boundingBox())!
    expect(name.y).toBeGreaterThan(image.y + image.height - 1)
    expect(frame.width).toBeCloseTo(375, 0)
  })

  test("the tabs are a grid of 2 rows, with no sideways scroll", async ({ page }) => {
    await openFromList(page)
    const boxes = await tabs(page).getByRole("tab").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))
    const rowTops = new Set(boxes.map((b) => Math.round(b.top)))
    expect(rowTops.size).toBe(2)
    for (const b of boxes) {
      expect(b.left).toBeGreaterThanOrEqual(0)
      expect(b.right).toBeLessThanOrEqual(375)
    }
    const list = await tabs(page).evaluate((el) => el.scrollWidth <= el.clientWidth)
    expect(list).toBe(true)
  })

  test("summary tiles are one column, and Now/Next come before them", async ({ page }) => {
    await openFromList(page)
    const lefts = await page
      .locator("[data-slot='record-summary-tile']")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
    expect(new Set(lefts).size).toBe(1)
    const tile = (await page.locator("[data-slot='record-summary-tile']").first().boundingBox())!
    const attention = page.locator("[data-slot='record-now'], [data-slot='record-next']")
    if (await attention.count()) {
      const a = (await attention.first().boundingBox())!
      expect(a.y).toBeLessThan(tile.y)
    }
  })

  test("check:mobile: 44px targets and no sideways scroll", async ({ page }) => {
    await openFromList(page)
    expect(await undersizedTargets(page)).toEqual([])
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
  })
})

test.describe("Ficha de registo at 768px", () => {
  test.use({ viewport: { width: 800, height: 900 } })
  test("summary tiles are 2 per row", async ({ page }) => {
    await openFromList(page)
    const tops = await page
      .locator("[data-slot='record-summary-tile']")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
    expect(new Set(tops).size).toBe(2)
  })
})
