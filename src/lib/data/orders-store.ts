import type { ListPage, ListQuery } from "@/components/data-table/list-source"
import { type Customer, hash } from "@/lib/data/customers"
import { type Order, orders } from "@/lib/data/orders"

/**
 * Fake back end for the Orders example: 2,000 orders in server memory, changed by the server actions.
 * A real project queries its database here with a cursor.
 */
const store: Order[] = orders.map((o) => ({ ...o }))

export const pageSize = 50

const facetColumns = ["status", "channel"] as const

function matchesSearch(o: Order, q?: string) {
  if (!q) return true
  const needle = q.trim().toLowerCase()
  return [o.id, o.customer, o.email].some((v) => v.toLowerCase().includes(needle))
}

function matchesFilters(o: Order, filters: ListQuery["filters"], except?: string) {
  return Object.entries(filters).every(
    ([column, values]) => column === except || !values.length || values.includes(String(o[column as keyof Order])),
  )
}

export function matches(o: Order, query: ListQuery) {
  return matchesSearch(o, query.q) && matchesFilters(o, query.filters)
}

function compare(a: Order, b: Order, sort: ListQuery["sort"]) {
  const id = (sort?.id ?? "createdAt") as keyof Order
  const desc = sort ? sort.desc : true
  const x = a[id]
  const y = b[id]
  const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))
  return desc ? -order : order
}

export function queryOrders(cursor: string | null, query: ListQuery): ListPage<Order> {
  const found = store.filter((o) => matches(o, query)).sort((a, b) => compare(a, b, query.sort))
  const start = cursor ? Number(cursor) : 0
  const items = found.slice(start, start + pageSize)
  const next = start + pageSize
  // Each facet counts with the other filters applied, so picking a status doesn't zero the other statuses.
  const facets = Object.fromEntries(
    facetColumns.map((column) => {
      const counts: Record<string, number> = {}
      for (const o of store) {
        if (!matchesSearch(o, query.q) || !matchesFilters(o, query.filters, column)) continue
        const value = String(o[column])
        counts[value] = (counts[value] ?? 0) + 1
      }
      return [column, counts]
    }),
  )
  return { items, nextCursor: next < found.length ? String(next) : null, total: found.length, facets }
}

export function findOrder(id: string) {
  return store.find((o) => o.id === id)
}

export function updateOrder(id: string, changes: Partial<Omit<Order, "id">>) {
  const order = findOrder(id)
  if (order) Object.assign(order, changes)
  return order
}

export function createOrder(values: Omit<Order, "id" | "createdAt">) {
  const top = Math.max(...store.map((o) => Number(o.id.slice(4))))
  const order: Order = { ...values, id: `ORD-${top + 1}`, createdAt: new Date().toISOString() }
  store.unshift(order)
  return order
}

export function deleteOrder(id: string) {
  const index = store.findIndex((o) => o.id === id)
  if (index >= 0) store.splice(index, 1)
}

/** A customer of the example: whoever placed orders with the same email. */
export function customerSlug(order: Pick<Order, "email">) {
  return order.email.split("@")[0]
}

export function findCustomer(slug: string) {
  const orders = store.filter((o) => customerSlug(o) === slug)
  if (!orders.length) return undefined
  return {
    slug,
    name: orders[0].customer,
    email: orders[0].email,
    orders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    total: orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.amount, 0),
  }
}

function toCustomer(slug: string, group: Order[]): Customer {
  const h = hash(slug)
  return {
    id: slug,
    name: group[0].customer,
    email: group[0].email,
    orders: group.length,
    spent: Math.round(group.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.amount, 0) * 100) / 100,
    lastOrderAt: group.reduce((last, o) => (o.createdAt > last ? o.createdAt : last), ""),
    pending: group.filter((o) => o.status === "pending").length,
    photo: h % 3 === 0 ? null : `/customers/portrait-${(h % 6) + 1}.svg`,
    isNew: h % 6 === 1,
    incomplete: h % 5 === 2,
  }
}

function allCustomers(): Customer[] {
  const groups = new Map<string, Order[]>()
  for (const o of store) groups.set(customerSlug(o), [...(groups.get(customerSlug(o)) ?? []), o])
  return [...groups].map(([slug, group]) => toCustomer(slug, group))
}

export function findCustomerRow(slug: string) {
  const group = store.filter((o) => customerSlug(o) === slug)
  return group.length ? toCustomer(slug, group) : undefined
}

export function matchesCustomer(c: Customer, query: ListQuery) {
  if (!query.q) return true
  const needle = query.q.trim().toLowerCase()
  return [c.name, c.email].some((v) => v.toLowerCase().includes(needle))
}

export function queryCustomers(cursor: string | null, query: ListQuery): ListPage<Customer> {
  const sortId = (query.sort?.id ?? "lastOrderAt") as "name" | "orders" | "spent" | "lastOrderAt"
  const desc = query.sort ? query.sort.desc : sortId !== "name"
  const found = allCustomers()
    .filter((c) => matchesCustomer(c, query))
    .sort((a, b) => {
      const x = a[sortId]
      const y = b[sortId]
      const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))
      return (desc ? -order : order) || a.id.localeCompare(b.id)
    })
  const start = cursor ? Number(cursor) : 0
  const next = start + 40
  return { items: found.slice(start, next), nextCursor: next < found.length ? String(next) : null, total: found.length }
}
