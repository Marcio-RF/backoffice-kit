import { expect, test } from "@playwright/test"

// Each order status maps to one StatusBadge tone, so /orders shows all five.
const labels = ["Pending", "Confirmed", "In progress", "Completed", "Cancelled"]

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 1280, height: 1600 } })

    test("every StatusBadge tone has AA text contrast (4.5:1)", async ({ page }) => {
      await page.goto("/orders")
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      for (const label of labels) {
        await expect(page.locator("[data-slot='status-badge']", { hasText: label }).first()).toBeVisible()
      }

      const ratios = await page.evaluate(() => {
        // Let the browser resolve any CSS colour (oklch, color-mix…) and composite it, in sRGB, on a 1px canvas.
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
        const paint = (colors: string[]) => {
          ctx.clearRect(0, 0, 1, 1)
          for (const c of colors) {
            ctx.fillStyle = c
            ctx.fillRect(0, 0, 1, 1)
          }
          return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)]
        }
        const lum = (rgb: number[]) => {
          const [r, g, b] = rgb.map((v) => {
            const s = v / 255
            return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        // Background layers from the first opaque ancestor up to the badge itself.
        const layers = (el: Element) => {
          const out: string[] = []
          for (let n: Element | null = el; n; n = n.parentElement) {
            const bg = getComputedStyle(n).backgroundColor
            out.unshift(bg)
            paint([bg])
            if (ctx.getImageData(0, 0, 1, 1).data[3] === 255) break
          }
          return ["white", ...out]
        }
        return [...document.querySelectorAll("[data-slot='status-badge']")].map((badge) => {
          const bg = layers(badge)
          const text = paint([...bg, getComputedStyle(badge).color])
          const [hi, lo] = [lum(text), lum(paint(bg))].sort((a, b) => b - a)
          return { label: badge.textContent?.trim(), ratio: Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
        })
      })

      expect(ratios.length).toBeGreaterThan(0)
      expect(ratios.filter(({ ratio }) => ratio < 4.5)).toEqual([])
    })
  })
}
