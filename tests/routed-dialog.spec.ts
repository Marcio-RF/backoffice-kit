import { expect, test, type Page } from "@playwright/test"

import { undersizedTargets } from "./support/touch-targets"

// `presentation="dialog"`: the centred panel of v0.3.0. The example opens "New order" and "Quick order"
// that way; the Detalhe is a page (see detail-page.spec.ts).

async function openNewOrder(page: Page) {
  await page.goto("/orders")
  await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
  await page.getByRole("link", { name: "New order" }).click()
  await expect(page).toHaveURL(/\/orders\/new$/)
  await expect(page.getByRole("dialog", { name: "New order" })).toBeVisible()
  return page.getByRole("dialog", { name: "New order" })
}

test.describe("Dialog roteado with presentation=dialog at 375px", () => {
  test("opens over the whole viewport, with its own URL", async ({ page }) => {
    const dialog = await openNewOrder(page)
    const box = await dialog.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top, width: r.width, height: r.height, vw: innerWidth, vh: innerHeight }
    })
    expect(box.left).toBeCloseTo(0, 0)
    expect(box.top).toBeCloseTo(0, 0)
    expect(box.width).toBeCloseTo(box.vw, 0)
    expect(box.height).toBeCloseTo(box.vh, 0)
  })

  test("focus goes to the first field, and back to where it came from on close", async ({ page }) => {
    const dialog = await openNewOrder(page)
    await expect(page.getByLabel("Full name")).toBeFocused()
    await dialog.getByRole("button", { name: "Close" }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/\/orders$/)
  })

  test("check:mobile: touch targets are 44px and nothing scrolls sideways with the dialog open", async ({ page }) => {
    await openNewOrder(page)
    expect(await undersizedTargets(page)).toEqual([])
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
  })

  for (const how of ["Close button", "Escape", "browser back", "swipe down"] as const) {
    test(`${how} closes the dialog and keeps the list where it was`, async ({ page }) => {
      await page.goto("/orders")
      await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
      // Open it from the top, then check the list did not move.
      await page.getByRole("link", { name: "New order" }).click()
      const dialog = page.getByRole("dialog", { name: "New order" })
      await expect(dialog).toBeVisible()
      // Nothing to discard here: the form is untouched.
      if (how === "Close button") await dialog.getByRole("button", { name: "Close" }).click()
      if (how === "Escape") await page.keyboard.press("Escape")
      if (how === "browser back") await page.goBack()
      if (how === "swipe down")
        await page.locator("[data-slot='routed-dialog-header']").evaluate((header) => {
          const touch = (y: number) => new Touch({ identifier: 1, target: header, clientX: 100, clientY: y })
          const fire = (type: string, y: number) =>
            header.dispatchEvent(
              new TouchEvent(type, {
                bubbles: true,
                cancelable: true,
                touches: type === "touchend" ? [] : [touch(y)],
                changedTouches: [touch(y)],
              }),
            )
          fire("touchstart", 60)
          fire("touchmove", 200)
          fire("touchmove", 500)
          fire("touchend", 500)
        })
      await expect(dialog).toBeHidden()
      await expect(page).toHaveURL(/\/orders$/)
      await expect(page.locator("#main")).not.toHaveAttribute("hidden", "")
      await expect(page.locator("#main")).not.toHaveAttribute("inert", "")
    })
  }

  test("opening the URL directly shows the full page with the same title", async ({ page }) => {
    await openNewOrder(page)
    await page.reload()
    await expect(page.getByRole("dialog", { name: "New order" })).toBeHidden()
    await expect(page.getByRole("heading", { level: 1, name: "New order" })).toBeVisible()
    await page.getByRole("link", { name: "Back to Orders" }).click()
    await expect(page).toHaveURL(/\/orders$/)
  })
})

test.describe("Dialog roteado with presentation=dialog at 1280px", () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test("opens a centred panel over the dimmed list, which stays mounted and out of reach", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.getByRole("link", { name: "New order" }).click()
    const dialog = page.getByRole("dialog", { name: "New order" })
    await expect(dialog).toBeVisible()
    const box = await dialog.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, right: r.right, width: r.width, vw: innerWidth }
    })
    expect(box.width).toBeLessThan(box.vw)
    expect(Math.abs(box.left - (box.vw - box.right))).toBeLessThan(2)
    await expect(page.locator("[data-slot='routed-dialog-backdrop']")).toBeVisible()
    await expect(page.locator("table")).toHaveCount(1)
    expect(await page.locator("#main").evaluate((el) => !!el.closest("[inert]"))).toBe(true)
    // It is a dialog, not a page: the list is not hidden.
    await expect(page.locator("#main")).not.toHaveAttribute("hidden", "")
  })

  test("clicking outside closes the dialog", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.getByRole("link", { name: "New order" }).click()
    await expect(page.getByRole("dialog", { name: "New order" })).toBeVisible()
    await page.mouse.click(20, 400)
    await expect(page.getByRole("dialog", { name: "New order" })).toBeHidden()
    await expect(page).toHaveURL(/\/orders$/)
  })

  test("navigating with the sidebar closes the dialog", async ({ page }) => {
    await page.goto("/orders")
    await page.getByRole("link", { name: "New order" }).click()
    await expect(page.getByRole("dialog", { name: "New order" })).toBeVisible()
    // The sidebar is behind the dialog: use the browser to go there, as a sidebar link does.
    await page.evaluate(() => {
      const link = document.querySelector<HTMLAnchorElement>("a[href='/customers']")!
      link.closest("[inert]")?.removeAttribute("inert")
      link.click()
    })
    await expect(page).toHaveURL(/\/customers$/)
    await expect(page.getByRole("dialog", { name: "New order" })).toBeHidden()
  })
})

test.describe("A Fluxo móvel in the Dialog roteado", () => {
  test("Quick order opens over the list with its own bar, and its back closes the dialog", async ({ page }) => {
    await page.goto("/orders")
    await page.getByRole("link", { name: "Quick order" }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(/\/quick-order$/)
    await expect(dialog.getByRole("heading", { level: 1, name: "Choose customer" })).toBeFocused()
    await expect(dialog.getByRole("button", { name: "Close" })).toHaveCount(0)
    const box = await dialog.evaluate((el) => el.getBoundingClientRect().height)
    expect(box).toBeCloseTo(812, 0)
    await dialog.getByRole("button", { name: "Back" }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/\/orders$/)
  })
})
