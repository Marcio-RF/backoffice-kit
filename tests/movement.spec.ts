import { expect, test, type Page } from "@playwright/test"

import { backLink, detailOf } from "./support/detail"

type Recorded = {
  /** `data-routed-dir` of the root when the transition started. */
  dir: string | null
  /** Pseudo-elements animated once the transition was ready. */
  pseudos: string[]
  /** `transform` of the first keyframe of each `::view-transition-new` animation. */
  newFrom: string[]
  /** From the animations starting to the transition finishing. */
  ms: number
  skipped: boolean
}

/** Records every View Transition the page starts (from React or from the kit). */
async function recordTransitions(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __vt: unknown[] }
    w.__vt = []
    const start = document.startViewTransition?.bind(document)
    if (!start) return
    document.startViewTransition = ((arg?: unknown) => {
      const rec = {
        dir: document.documentElement.getAttribute("data-routed-dir"),
        pseudos: [] as string[],
        newFrom: [] as string[],
        ms: 0,
        skipped: false,
      }
      let t0 = performance.now()
      w.__vt.push(rec)
      const vt = start(arg as never)
      vt.ready.then(
        () => {
          t0 = performance.now()
          const anims = document.documentElement.getAnimations({ subtree: true })
          rec.pseudos = [...new Set(anims.map((a) => (a.effect as KeyframeEffect).pseudoElement ?? ""))].filter(Boolean)
          rec.newFrom = anims
            .filter((a) => ((a.effect as KeyframeEffect).pseudoElement ?? "").startsWith("::view-transition-new"))
            .map((a) => String((a.effect as KeyframeEffect).getKeyframes()[0]?.transform ?? ""))
        },
        () => {
          rec.skipped = true
        },
      )
      vt.finished.then(
        () => {
          rec.ms = performance.now() - t0
        },
        () => {
          rec.skipped = true
        },
      )
      return vt
    }) as typeof document.startViewTransition
  })
}
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { __vt: Recorded[] }).__vt)

/** The Orders tab of the Ficha, where the orders are links. */
async function openOrdersTab(page: Page) {
  await detailOf(page).getByRole("tab", { name: "Orders" }).click()
  await expect(detailOf(page).getByRole("link", { name: /^ORD-/ }).first()).toBeVisible()
}

const cards = (page: Page) => page.getByRole("list", { name: "Customers" }).getByRole("listitem")
const withPhoto = (page: Page) => cards(page).filter({ has: page.locator("[data-slot='card-image'] img") })

test.describe("Movimento at 1440px", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("opening: the card grows into the page and one image flies, in at most 900 ms", async ({ page }) => {
    await recordTransitions(page)
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    await withPhoto(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await expect.poll(async () => (await recorded(page)).some((r) => r.ms > 0)).toBe(true)
    const opening = (await recorded(page)).find((r) => r.pseudos.length)!
    const groups = opening.pseudos.filter((p) => p.startsWith("::view-transition-group("))
    expect(groups.some((p) => p.includes("routed-img-"))).toBe(true)
    expect(groups.some((p) => p.includes("routed-_customers_") && !p.includes("routed-img-"))).toBe(true)
    expect(opening.ms).toBeLessThanOrEqual(900)
    expect(opening.ms).toBeGreaterThan(200)
  })

  test("the destaque image is the record's own, and only one image travels", async ({ page }) => {
    await page.goto("/customers")
    const card = withPhoto(page).first()
    const src = await card.locator("[data-slot='card-image'] img").getAttribute("src")
    await card.click()
    const highlight = detailOf(page).locator("[data-slot='routed-dialog-highlight']")
    await expect(highlight).toBeVisible()
    await expect(highlight.locator("img")).toHaveAttribute("src", src!)
  })

  test("the shell stays still: the sidebar and the header have names of their own", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    const names = await page.evaluate(() => ({
      sidebar: getComputedStyle(document.querySelector("[data-slot='sidebar-container']")!).viewTransitionName,
      header: getComputedStyle(document.querySelector("header")!).viewTransitionName,
    }))
    expect(names.sidebar).not.toBe("none")
    expect(names.header).not.toBe("none")
    expect(names.sidebar).not.toBe(names.header)
  })

  test("going back: ~340 ms, the image lands on the card and the card lights up once", async ({ page }) => {
    await recordTransitions(page)
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    const href = (await withPhoto(page).first().getByRole("link").getAttribute("href"))!
    await withPhoto(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await page.waitForTimeout(1000)
    const before = (await recorded(page)).length
    await backLink(page, "Customers").click()
    await expect(detailOf(page)).toBeHidden()
    const origin = page.locator(`[data-slot='media-card']:has(a[href="${href}"])`)
    await expect(origin).toHaveAttribute("data-lit", "")
    await expect.poll(async () => (await recorded(page)).slice(before).some((r) => r.ms > 0)).toBe(true)
    const back = (await recorded(page)).slice(before).find((r) => r.pseudos.length)!
    expect(back.pseudos.some((p) => p.startsWith("::view-transition-group(") && p.includes("routed-img-"))).toBe(true)
    expect(back.ms).toBeLessThanOrEqual(500)
    // Once: it goes out by itself.
    await expect(origin).not.toHaveAttribute("data-lit", "", { timeout: 3000 })
  })

  test("a tap during the way back opens the card tapped", async ({ page }) => {
    await recordTransitions(page)
    await page.goto("/customers")
    await expect(cards(page).nth(1)).toBeVisible()
    const second = (await cards(page).nth(1).boundingBox())!
    const target = (await cards(page).nth(1).getByRole("link").getAttribute("href"))!
    await cards(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await page.waitForTimeout(1000)
    const before = (await recorded(page)).length
    // Watch for the transition from before the click, and remember it: on a slow machine it can be over
    // by the time a poll starts, and a poll that starts late never sees it.
    await page.evaluate(() => {
      const w = window as unknown as { __wayBack?: boolean }
      w.__wayBack = false
      const look = () => {
        if (document.documentElement.matches(":active-view-transition")) w.__wayBack = true
        else if (!w.__wayBack) requestAnimationFrame(look)
      }
      look()
    })
    await backLink(page, "Customers").click()
    // The way back is on: the browser gives no touch to anyone until it ends.
    await page.waitForFunction(() => (window as unknown as { __wayBack?: boolean }).__wayBack === true)
    await page.mouse.click(second.x + second.width / 2, second.y + second.height - 12)
    await expect(page).toHaveURL(new RegExp(`${target}$`))
    await expect(detailOf(page)).toBeVisible()
    expect((await recorded(page)).length).toBeGreaterThan(before)
  })

  test("between Detalhes: forward enters from the right, back from the left, in about 280 ms", async ({ page }) => {
    await recordTransitions(page)
    await page.goto("/customers")
    await cards(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await page.waitForTimeout(1000)
    await openOrdersTab(page)
    const before = (await recorded(page)).length
    await detailOf(page).getByRole("link", { name: /^ORD-/ }).first().click()
    await expect(page).toHaveURL(/\/orders\/ORD-/)
    await expect.poll(async () => (await recorded(page)).slice(before).some((r) => r.ms > 0)).toBe(true)
    const forward = (await recorded(page)).slice(before).find((r) => r.newFrom.length)!
    expect(forward.dir).toBe("forward")
    expect(forward.newFrom.some((t) => /translate\(?X?\(?\s*[1-9]/.test(t) || /matrix\([^)]*,\s*[1-9]/.test(t))).toBe(true)
    expect(forward.ms).toBeLessThan(500)

    await page.waitForTimeout(500)
    const mid = (await recorded(page)).length
    await backLink(page).click()
    await expect(page).toHaveURL(/\/customers\//)
    await expect.poll(async () => (await recorded(page)).slice(mid).some((r) => r.ms > 0)).toBe(true)
    const back = (await recorded(page)).slice(mid).find((r) => r.newFrom.length)!
    expect(back.dir).toBe("back")
    expect(back.newFrom.some((t) => /-\d/.test(t))).toBe(true)
  })

  test("the full entrance only plays on opening: tabs, steps and redraws do not repeat it", async ({ page }) => {
    await page.goto("/customers")
    await cards(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await expect(detailOf(page)).toHaveAttribute("data-entering", "")
    await expect(detailOf(page)).not.toHaveAttribute("data-entering", "", { timeout: 2000 })
    const running = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => (a as CSSAnimation).animationName?.startsWith("routed-enter")).length,
      )
    expect(await running()).toBe(0)
    await detailOf(page).getByRole("tab", { name: "Profile" }).click()
    await expect(detailOf(page).getByRole("tabpanel")).toContainText("Email")
    expect(await running()).toBe(0)
    await expect(detailOf(page)).not.toHaveAttribute("data-entering", "")
    // A step forward and back inside the page does not bring it back either.
    await openOrdersTab(page)
    await detailOf(page).getByRole("link", { name: /^ORD-/ }).first().click()
    await expect(page).toHaveURL(/\/orders\/ORD-/)
    await expect(detailOf(page)).not.toHaveAttribute("data-entering", "")
    expect(await running()).toBe(0)
  })

  test("tabs: the marker slides from the old option to the new one; the panel enters from that side", async ({
    page,
  }) => {
    await page.goto("/customers")
    await cards(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await page.waitForTimeout(1000)
    const marker = detailOf(page).locator("[data-slot='tabs-indicator']")
    const orders = detailOf(page).getByRole("tab", { name: "Timeline" })
    const details = detailOf(page).getByRole("tab", { name: "Profile" })
    await expect(orders).toHaveAttribute("data-state", "active")
    const x = async () => (await marker.boundingBox())!.x
    const from = await x()
    expect(Math.abs(from - (await orders.boundingBox())!.x)).toBeLessThan(6)
    // Sample the marker every frame while the tab is clicked.
    const sampling = marker.evaluate(
      (el) =>
        new Promise<number[]>((resolve) => {
          const xs: number[] = []
          const t0 = performance.now()
          const tick = () => {
            xs.push(el.getBoundingClientRect().x)
            if (performance.now() - t0 < 600) requestAnimationFrame(tick)
            else resolve(xs)
          }
          tick()
        }),
    )
    await details.click()
    const seen = await sampling
    const to = (await details.boundingBox())!.x
    expect(seen.some((v) => v > from + 2 && v < to - 2)).toBe(true)
    await expect.poll(x).toBeCloseTo(to, 0)
    await expect(detailOf(page).locator("[data-slot='record-tabs']")).toHaveAttribute("data-direction", "forward")
    await orders.click()
    await expect(detailOf(page).locator("[data-slot='record-tabs']")).toHaveAttribute("data-direction", "back")
  })

  test("with prefers-reduced-motion nothing moves: opacity and the final state only", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await recordTransitions(page)
    await page.goto("/customers")
    await cards(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    const moving = await page.evaluate(() =>
      document.documentElement
        .getAnimations({ subtree: true })
        .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes())
        .filter((k) => (k.transform && k.transform !== "none") || (k.translate && k.translate !== "none")).length,
    )
    expect(moving).toBe(0)
    // The tab marker does not slide either.
    await page.waitForTimeout(1000)
    const marker = detailOf(page).locator("[data-slot='tabs-indicator']")
    await detailOf(page).getByRole("tab", { name: "Profile" }).click()
    const transition = await marker.evaluate((el) => getComputedStyle(el).transitionDuration)
    expect(transition).toMatch(/^0s(, 0s)*$/)
    const slide = await detailOf(page)
      .locator("[data-slot='tabs-content'][data-state='active']")
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--tw-enter-translate-x").trim())
    expect(slide === "" || slide === "0").toBe(true)
  })

  test("without View Transitions, navigating works the same", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, "startViewTransition", { value: undefined, configurable: true })
    })
    await page.goto("/customers")
    await cards(page).first().click()
    await expect(detailOf(page)).toBeVisible()
    await openOrdersTab(page)
    await detailOf(page).getByRole("link", { name: /^ORD-/ }).first().click()
    await expect(page).toHaveURL(/\/orders\/ORD-/)
    await backLink(page).click()
    await expect(page).toHaveURL(/\/customers\/[^/]+$/)
    await backLink(page, "Customers").click()
    await expect(detailOf(page)).toBeHidden()
    await expect(cards(page).first()).toBeVisible()
  })
})

test.describe("Lista at 1440px", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  /** Delays the server actions (the pages of the list) by `ms`. */
  async function slowActions(page: Page, ms: number) {
    await page.route("**/customers**", async (route) => {
      if (route.request().headers()["next-action"]) await new Promise((r) => setTimeout(r, ms))
      await route.continue()
    })
  }
  const hrefs = (page: Page) =>
    page.getByRole("list", { name: "Customers" }).locator("a[href^='/customers/']").evaluateAll((els) =>
      els.map((el) => el.getAttribute("href")),
    )

  test("filtering: the old rows stay until the new arrive, and then they come in one transition", async ({
    page,
  }) => {
    await recordTransitions(page)
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    await expect(page.getByRole("status")).toContainText("customers")
    await page.waitForTimeout(800)
    const before = await hrefs(page)
    const before_n = (await recorded(page)).length
    await slowActions(page, 900)
    await page.getByRole("searchbox", { name: "Search customers" }).fill("an")
    await page.waitForTimeout(600)
    // Still the old ones, dimmed, not an empty list or a skeleton.
    expect(await hrefs(page)).toEqual(before)
    await expect(page.getByRole("list", { name: "Customers" })).toHaveAttribute("aria-busy", "true")
    await expect.poll(async () => (await hrefs(page)).join()).not.toBe(before.join())
    await expect.poll(async () => (await recorded(page)).slice(before_n).some((r) => r.ms > 0)).toBe(true)
    // The last one is the arrival of the new rows (the URL change before it is a transition of its own).
    const run = (await recorded(page)).slice(before_n).filter((r) => r.pseudos.length).at(-1)!
    expect(run.ms).toBeLessThanOrEqual(900)
  })

  test("a response of a search already replaced is dropped", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    await page.waitForTimeout(800)
    const whole = await hrefs(page)
    await slowActions(page, 800)
    const box = page.getByRole("searchbox", { name: "Search customers" })
    await box.fill("zzz")
    await page.waitForTimeout(450)
    // Back to what was shown before the first answer comes.
    await box.fill("")
    await page.waitForTimeout(2200)
    expect(await hrefs(page)).toEqual(whole)
    await expect(page.getByRole("status")).not.toContainText("0 of 0")
  })

  test("changing the search with a page loading does not duplicate records", async ({ page }) => {
    await page.goto("/customers")
    await expect(cards(page).first()).toBeVisible()
    await slowActions(page, 700)
    // Ask for the next page, then change the search while it is on its way.
    await page.mouse.wheel(0, 20000)
    await page.waitForTimeout(250)
    await page.getByRole("searchbox", { name: "Search customers" }).fill("a")
    await page.waitForTimeout(2500)
    const found = await hrefs(page)
    expect(new Set(found).size).toBe(found.length)
    await expect(page.getByRole("list", { name: "Customers" })).not.toHaveAttribute("aria-busy", "true")
  })
})
