import { expect, test, type Page } from "@playwright/test"

import { backLink, detailOf } from "./support/detail"

const crumbs = (page: Page) => page.getByRole("navigation", { name: "breadcrumb" })
const labels = (page: Page) => crumbs(page).locator("li[data-slot='breadcrumb-item']").allInnerTexts()

/** A customer's Ficha, reached through one of their orders in the list. */
async function openCustomer(page: Page) {
  await page.goto("/orders")
  await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
  await page.getByRole("table", { name: "Orders" }).getByRole("row").nth(3).click()
  await expect(page).toHaveURL(/\/orders\/ORD-\d+$/)
  const name = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
  await detailOf(page).getByRole("link", { name }).click()
  await expect(page).toHaveURL(/\/customers\/[^/]+$/)
}

test.describe("Trilha do Detalhe no breadcrumb, 1280px", () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test("an order opened from a customer shows Customers › Name › Order, and the name goes back with history", async ({
    page,
  }) => {
    await openCustomer(page)
    const name = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
    const customerUrl = page.url()
    // The orders of the Ficha live in its Orders tab.
    await detailOf(page).getByRole("tab", { name: "Orders" }).click()
    await detailOf(page).getByRole("link", { name: /^ORD-/ }).first().click()
    await expect(page).toHaveURL(/\/orders\/ORD-\d+/)
    await expect(page).toHaveURL(/\/orders\/ORD-\d+/)
    const orderId = page.url().match(/(ORD-\d+)/)![1]

    await expect.poll(() => labels(page)).toEqual(["Overview", "Customers", name, `Order ${orderId}`])
    await expect(crumbs(page).locator("[aria-current='page']")).toHaveText(`Order ${orderId}`)
    await expect.poll(() => page.title()).toContain(`Order ${orderId}`)
    // The ← names the step the trail says comes before.
    await expect(backLink(page, name)).toBeVisible()

    await crumbs(page).getByRole("link", { name }).click()
    await expect(page).toHaveURL(customerUrl)
    await expect(detailOf(page).getByRole("heading", { level: 1 })).toHaveText(name)
    // With history: the browser's back returns to the order.
    await page.goBack()
    await expect(page).toHaveURL(/\/orders\/ORD-\d+/)
  })

  test("an order opened from the list shows Orders › Order, and going back restores the list's breadcrumb", async ({
    page,
  }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await expect.poll(() => labels(page)).toEqual(["Overview", "Orders"])
    await page.getByRole("table", { name: "Orders" }).getByRole("row").nth(3).click()
    await expect(page).toHaveURL(/\/orders\/ORD-\d+/)
    const orderId = page.url().match(/(ORD-\d+)/)![1]
    await expect.poll(() => labels(page)).toEqual(["Overview", "Orders", `Order ${orderId}`])
    await expect(backLink(page, "Orders")).toBeVisible()
    await backLink(page, "Orders").click()
    await expect(page).toHaveURL(/\/orders$/)
    await expect.poll(() => labels(page)).toEqual(["Overview", "Orders"])
    await expect(crumbs(page).locator("[aria-current='page']")).toHaveText("Orders")
    await expect.poll(() => page.title()).toBe("Orders · Back office")
  })

  test("F5 on an order opened from a customer keeps the trail", async ({ page }) => {
    await openCustomer(page)
    const name = await detailOf(page).getByRole("heading", { level: 1 }).innerText()
    const customerUrl = page.url()
    // The orders of the Ficha live in its Orders tab.
    await detailOf(page).getByRole("tab", { name: "Orders" }).click()
    await detailOf(page).getByRole("link", { name: /^ORD-/ }).first().click()
    await expect(page).toHaveURL(/\/orders\/ORD-\d+/)
    const orderId = page.url().match(/(ORD-\d+)/)![1]
    await page.reload()
    await expect.poll(() => labels(page)).toEqual(["Overview", "Customers", name, `Order ${orderId}`])
    // Opened directly, the ← goes to the step the trail says comes before, not always to the list.
    const back = page.locator("[data-slot='routed-page']").getByRole("link", { name: `Back to ${name}` })
    await expect(back).toBeVisible()
    await back.click()
    await expect(page).toHaveURL(customerUrl)
  })

  test("an order opened directly, with no trail from a customer, goes back to Orders", async ({ page }) => {
    await page.goto("/orders")
    const href = await page.locator("a[href^='/orders/ORD-']").first().getAttribute("href")
    await page.goto(href!)
    const back = page.locator("[data-slot='routed-page']").getByRole("link", { name: "Back to Orders" })
    await expect(back).toBeVisible()
    await back.click()
    await expect(page).toHaveURL(/\/orders$/)
  })
})

test.describe("Trilha do Detalhe no breadcrumb, 375px", () => {
  test("only the last item shows", async ({ page }) => {
    await page.goto("/orders")
    await expect(page.getByRole("status")).toHaveText("50 of 2,000 orders")
    await page.getByRole("list", { name: "Orders" }).getByRole("link").nth(2).click()
    await expect(page).toHaveURL(/\/orders\/ORD-\d+/)
    const orderId = page.url().match(/(ORD-\d+)/)![1]
    await expect(crumbs(page).getByText(`Order ${orderId}`)).toBeVisible()
    await expect(crumbs(page).getByRole("link", { name: "Orders" })).toBeHidden()
  })
})
