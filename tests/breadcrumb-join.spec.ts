import { expect, test } from "@playwright/test"

import { joinCrumbs } from "../src/lib/breadcrumb-trail"

const root = { label: "Overview", href: "/" }
const path = [
  { label: "Settings", href: "/settings" },
  { label: "Billing", href: "/settings/billing" },
  { label: "Invoices", href: "/settings/billing/invoices" },
  { label: "INV-1", href: "/settings/billing/invoices/INV-1" },
]

test.describe("joining the declared trail to the path's crumbs", () => {
  test("without a trail the path decides", () => {
    expect(joinCrumbs(root, path, null).map((c) => c.label)).toEqual([
      "Overview",
      "Settings",
      "Billing",
      "Invoices",
      "INV-1",
    ])
  })

  test("a trail that starts at a crumb of the path keeps the crumbs above it, without repeating it", () => {
    const trail = [{ label: "Invoices", href: "/settings/billing/invoices" }, { label: "Invoice INV-1" }]
    expect(joinCrumbs(root, path, trail).map((c) => c.label)).toEqual([
      "Overview",
      "Settings",
      "Billing",
      "Invoices",
      "Invoice INV-1",
    ])
  })

  test("a trail that goes through another list replaces the path below the root", () => {
    const trail = [{ label: "Customers", href: "/customers" }, { label: "Juliana", href: "/customers/1" }, { label: "Order 1" }]
    expect(joinCrumbs(root, path, trail).map((c) => c.label)).toEqual(["Overview", "Customers", "Juliana", "Order 1"])
  })

  test("an item without href keeps no link", () => {
    const trail = [{ label: "Customers", href: "/customers" }, { label: "Group" }, { label: "Order 1" }]
    const crumbs = joinCrumbs(root, path, trail)
    expect(crumbs[2]).toEqual({ label: "Group" })
    expect(crumbs[3]).toEqual({ label: "Order 1" })
  })
})
