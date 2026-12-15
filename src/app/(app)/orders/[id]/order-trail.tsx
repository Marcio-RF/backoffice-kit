"use client"

import { useSearchParams } from "next/navigation"

import { BreadcrumbTrail } from "@/lib/breadcrumb-trail"

/**
 * The trail of an order. Opened from a customer (`?from=customer`) it goes through the customer:
 * `Customers › Juliana › Order ORD-1`; otherwise through the list. Read from the URL on the client:
 * the same order opened a second time by another path must not reuse the first trail.
 */
export function OrderTrail({ id, customer, customerHref }: { id: string; customer: string; customerHref: string }) {
  const from = useSearchParams().get("from")
  const trail =
    from === "customer"
      ? [{ label: "Customers", href: "/customers" }, { label: customer, href: customerHref }, { label: `Order ${id}` }]
      : [{ label: "Orders", href: "/orders" }, { label: `Order ${id}` }]
  return <BreadcrumbTrail trail={trail} />
}
