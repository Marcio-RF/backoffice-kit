import { expect, test, type Page } from "@playwright/test"

import { undersizedTargets } from "./support/touch-targets"
import { backLink, detailOf, openRow } from "./support/detail"

const loadedOf = async (page: Page) => {
  const text = await page.getByRole("status").innerText()
  const [, loaded] = text.match(/([\d,]+) of [\d,]+ orders/)!
  return Number(loaded.replace(/,/g, ""))
}
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))
const rows = (page: Page) => page.getByRole("table", { name: "Orders" }).getByRole("row")

/** Loads at least three pages and scrolls to the middle of what was loaded. */
async function scrollDeep(page: Page) {
  await page.goto("/orders")
  await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 3000)
      return loadedOf(page)
    })
    .toBeGreaterThanOrEqual(150)
  // Stand in the middle of what was loaded: at the very end the list keeps asking for the next page.
  await page.evaluate(() => window.scrollTo(0, Math.round(document.documentElement.scrollHeight / 2)))
  // Let the pages in flight land, then stand still: nothing busy, and the count unchanged between two looks.
  let last = -1
  await expect
    .poll(
      async () => {
        // Busy: the first page or a refresh (aria-busy), or one more page on its way (skeleton rows).
        const busy = (await page.locator("table[aria-busy], table [data-slot='skeleton']").count()) > 0
        const now = await loadedOf(page)
        const settled = !busy && now === last
        last = now
        return settled
      },
      { intervals: [300] },
    )
    .toBe(true)
  const loaded = await loadedOf(page)
  return { loaded, y: await scrollY(page) }
}

test.describe("Detalhe in page presentation at 1280px", () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test("opening a record keeps the sidebar and the header, and hides the list without unmounting it", async ({
    page,
  }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await openRow(rows(page).nth(3))
    await expect(page).toHaveURL(/\/orders\/ORD-\d+$/)
    await expect(detailOf(page)).toBeVisible()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByRole("link", { name: "Customers" }).first()).toBeVisible()
    await expect(page.getByRole("navigation", { name: "breadcrumb" })).toBeVisible()
    await expect(page.getByRole("button", { name: /Search/ })).toBeVisible()
    const list = page.locator("#main")
    await expect(list).toHaveAttribute("hidden", "")
    await expect(list).toHaveAttribute("inert", "")
    await expect(list.locator("table")).toHaveCount(1)
    await expect(list.locator("table")).toBeHidden()
    // The header is still on screen above the page.
    const header = await page.locator("header").first().boundingBox()
    const frame = await detailOf(page).boundingBox()
    expect(frame!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1)
  })

  test("focus goes to the title (an h1), and back to the record on close", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    const href = (await rows(page).nth(3).getByRole("link").first().getAttribute("href"))!
    await openRow(rows(page).nth(3))
    await expect(detailOf(page).getByRole("heading", { level: 1 })).toBeFocused()
    await backLink(page, "Orders").click()
    await expect(detailOf(page)).toBeHidden()
    await expect(page.locator(`#main a[href="${href}"]`).first()).toBeFocused()
  })

  test("there is no ×, no Esc and no outside click: only the ← and the browser close it", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await openRow(rows(page).nth(3))
    await expect(detailOf(page)).toBeVisible()
    await expect(detailOf(page).getByRole("button", { name: "Close" })).toHaveCount(0)
    await expect(detailOf(page).getByRole("link", { name: /^Back/ })).toHaveCount(1)
    await page.keyboard.press("Escape")
    await page.mouse.click(1100, 400)
    await expect(detailOf(page)).toBeVisible()
    await expect(page).toHaveURL(/\/orders\/ORD-\d+$/)
  })

  for (const how of ["the ← link", "the browser's back"] as const) {
    test(`after 3 pages and a scroll, opening and going back with ${how} restores records and scrollY`, async ({
      page,
    }) => {
      const before = await scrollDeep(page)
      expect(before.y).toBeGreaterThan(1000)
      const row = rows(page).nth(8)
      // A DOM click: Playwright's own click would scroll the row first, and that is not what is tested.
      const opensAt = await scrollY(page)
      await row.evaluate((el) => (el as HTMLElement).click())
      await expect(detailOf(page)).toBeVisible()
      expect(await scrollY(page)).toBeLessThan(5)
      // Nothing is fetched while it is open.
      const requests: string[] = []
      page.on("request", (r) => {
        if (r.url().includes("/api/") || r.url().includes("cursor")) requests.push(r.url())
      })
      await page.waitForTimeout(800)
      if (how === "the ← link") await backLink(page, "Orders").click()
      else await page.goBack()
      await expect(detailOf(page)).toBeHidden()
      await expect(page).toHaveURL(/\/orders$/)
      expect(await loadedOf(page)).toBe(before.loaded)
      await expect.poll(async () => Math.abs((await scrollY(page)) - opensAt)).toBeLessThan(3)
      expect(requests).toEqual([])
    })
  }

  test("Order → Customer: the ← returns to the first record where it was; the breadcrumb goes to the list", async ({
    page,
  }) => {
    // Short window, so the Detail itself scrolls.
    await page.setViewportSize({ width: 1280, height: 200 })
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await openRow(rows(page).nth(3))
    await expect(detailOf(page)).toBeVisible()
    const orderTitle = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
    const orderUrl = page.url()
    await page.evaluate(() => window.scrollTo(0, 60))
    await expect.poll(() => scrollY(page)).toBeGreaterThan(20)
    // A DOM click: Playwright's own click would scroll the link first.
    const link = detailOf(page).getByRole("link", { name: orderTitle })
    const at = await scrollY(page)

    await link.evaluate((el) => (el as HTMLElement).click())
    await expect(page).toHaveURL(/\/customers\//)
    await expect(detailOf(page)).toBeVisible()
    await expect(detailOf(page).locator("[data-slot='record-hero']")).toBeVisible()
    await expect.poll(() => scrollY(page)).toBeLessThan(5)
    // One frame only, and its ← is named after where it goes: the record it came from.
    await expect(page.locator("[data-slot='routed-dialog']")).toHaveCount(1)
    await expect(backLink(page)).toHaveCount(1)
    await expect(backLink(page, orderTitle)).toBeVisible()

    await backLink(page, orderTitle).click()
    await expect(page).toHaveURL(orderUrl)
    await expect(detailOf(page).getByRole("heading", { level: 1 })).toHaveText(orderTitle)
    await expect.poll(async () => Math.abs((await scrollY(page)) - at)).toBeLessThan(3)
    // The ← of the first step goes to the list.
    await expect(backLink(page, "Orders")).toBeVisible()

    // The breadcrumb goes straight to the list.
    await page.getByRole("navigation", { name: "breadcrumb" }).getByRole("link", { name: "Orders" }).click()
    await expect(page).toHaveURL(/\/orders$/)
    await expect(detailOf(page)).toBeHidden()
    await expect(page.locator("#main")).not.toHaveAttribute("hidden", "")
    await expect(page.locator("#main")).not.toHaveAttribute("inert", "")
  })

  test("the browser's back inside the page goes one step back, as the ← does", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await openRow(rows(page).nth(3))
    const orderTitle = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
    const orderUrl = page.url()
    await detailOf(page).getByRole("link", { name: orderTitle }).click()
    await expect(page).toHaveURL(/\/customers\//)
    await page.goBack()
    await expect(page).toHaveURL(orderUrl)
    await expect(detailOf(page).getByRole("heading", { level: 1 })).toHaveText(orderTitle)
    await expect(backLink(page, "Orders")).toBeVisible()
  })

  test("F5 on the record opens the full page with the same content", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await openRow(rows(page).nth(3))
    const title = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
    const url = page.url()
    await page.reload()
    await expect(page).toHaveURL(url)
    await expect(detailOf(page)).toHaveCount(0)
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
    await expect(page.getByRole("button", { name: "Copy order ID" })).toBeVisible()
    await page.getByRole("link", { name: "Back to Orders" }).click()
    await expect(page).toHaveURL(/\/orders$/)
  })

  test("opening and going back 5 times in a few frames leaves no errors and no stray transition names", async ({
    page,
  }) => {
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`))
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console: ${m.text()}`)
    })
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.evaluate(() => {
      ;(window as unknown as { rejections: string[] }).rejections = []
      window.addEventListener("unhandledrejection", (e) =>
        (window as unknown as { rejections: string[] }).rejections.push(String(e.reason)),
      )
    })
    for (let i = 0; i < 5; i++) {
      await rows(page).nth(3 + i).click()
      await expect(page).toHaveURL(/\/orders\/ORD-\d+$/)
      await page.goBack()
    }
    await expect(page).toHaveURL(/\/orders$/)
    await expect(detailOf(page)).toBeHidden()
    await page.waitForTimeout(600)
    expect(errors).toEqual([])
    expect(await page.evaluate(() => (window as unknown as { rejections: string[] }).rejections)).toEqual([])
    expect(await page.locator("#main").getAttribute("hidden")).toBeNull()
    expect(await page.locator("[style*='view-transition-name']").count()).toBe(0)
  })

  test("the footer actions stay at the bottom of the work area", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await openRow(rows(page).nth(3))
    const footer = page.locator("[data-slot='routed-dialog-footer']")
    await expect(footer.getByRole("button", { name: "Copy order ID" })).toBeVisible()
    const { bottom, innerHeight } = await footer.evaluate((el) => ({
      bottom: el.getBoundingClientRect().bottom,
      innerHeight: window.innerHeight,
    }))
    // The inset has an 8px margin around the work area.
    expect(Math.abs(bottom - innerHeight)).toBeLessThanOrEqual(9)
  })
})

test.describe("Detalhe in page presentation at 375px", () => {
  test("the shell keeps its header with the menu and the search; the page takes the rest", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.getByRole("list", { name: "Orders" }).getByRole("link").nth(2).click()
    await expect(detailOf(page)).toBeVisible()
    await expect(page.getByRole("button", { name: "Toggle Sidebar" })).toBeVisible()
    await expect(page.getByRole("button", { name: /Search/ })).toBeVisible()
    const header = await page.locator("header").first().boundingBox()
    const frame = await detailOf(page).boundingBox()
    expect(frame!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1)
    expect(frame!.width).toBeCloseTo(375, 0)
    // The action bar is pinned to the bottom edge.
    const bottom = await page
      .locator("[data-slot='routed-dialog-footer']")
      .evaluate((el) => el.getBoundingClientRect().bottom)
    expect(Math.abs(bottom - 812)).toBeLessThanOrEqual(1)
  })

  test("check:mobile: 44px targets and no sideways scroll", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.getByRole("list", { name: "Orders" }).getByRole("link").nth(2).click()
    await expect(detailOf(page)).toBeVisible()
    expect(await undersizedTargets(page)).toEqual([])
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
  })

  test("the browser's back (the Android gesture) closes it and the list is where it was", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.mouse.wheel(0, 900)
    await expect.poll(() => scrollY(page)).toBeGreaterThan(500)
    const before = await scrollY(page)
    await page.getByRole("list", { name: "Orders" }).getByRole("link").nth(12).click()
    await expect(detailOf(page)).toBeVisible()
    await page.goBack()
    await expect(detailOf(page)).toBeHidden()
    await expect(page).toHaveURL(/\/orders$/)
    await expect.poll(async () => Math.abs((await scrollY(page)) - before)).toBeLessThan(3)
  })
})
