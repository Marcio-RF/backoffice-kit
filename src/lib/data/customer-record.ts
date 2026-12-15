import { type Customer, hash, referenceDate } from "@/lib/data/customers"
import { type Order } from "@/lib/data/orders"
import { findCustomer, findCustomerRow } from "@/lib/data/orders-store"

/**
 * Fake record of a customer for the Ficha de registo: everything beyond the list row is derived from
 * the customer's orders, so the same customer always gets the same history. A real project reads it
 * from its own tables.
 */
export type RecordItem = { id: string; name: string; price: number; orderId: string; offerAgain: boolean }
export type Installment = {
  id: string
  orderId: string
  number: number
  amount: number
  dueAt: string
  state: "paid" | "overdue" | "upcoming"
}
export type RecordMessage = { id: string; orderId: string; at: string; from: "customer" | "store"; text: string }
export type TimelineEvent = {
  id: string
  kind: "order" | "payment" | "message"
  at: string
  title: string
  detail: string
  /** Money, when the event has any. */
  amount?: number
  href: string
}

export type CustomerRecord = {
  customer: Customer
  orders: Order[]
  items: RecordItem[]
  installments: Installment[]
  messages: RecordMessage[]
  events: TimelineEvent[]
  note: string
  phone: string
  since: string
  birthday: string
  channels: { channel: string; share: number }[]
}

const catalog = [
  "Linen shirt",
  "Wool scarf",
  "Leather belt",
  "Canvas tote",
  "Ceramic mug",
  "Silk tie",
  "Denim jacket",
  "Cotton socks",
  "Desk lamp",
  "Notebook set",
]
const notes = [
  "Prefers to be reached by email, never before 10am.",
  "Collects pickups on Saturdays; asks for gift wrapping.",
  "Pays in instalments and always on time.",
  "Likes to hear about new arrivals before they are listed.",
  "Orders for the whole office; invoices go to accounting.",
]
const replies = [
  "Hi, could you confirm the delivery date?",
  "Thanks, the parcel arrived in perfect shape.",
  "Can I swap the size on my last order?",
  "Sure, it is on its way. We will send the tracking code.",
]
const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })
const day = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })
const dayMs = 24 * 3600 * 1000

export function getCustomerRecord(slug: string): CustomerRecord | undefined {
  const found = findCustomer(slug)
  const customer = findCustomerRow(slug)
  if (!found || !customer) return undefined
  const orders = found.orders
  const live = orders.filter((o) => o.status !== "cancelled")

  const items: RecordItem[] = live.flatMap((o) => {
    const count = 1 + (hash(o.id) % 3)
    return Array.from({ length: count }, (_, i) => {
      const h = hash(`${o.id}:${i}`)
      return {
        id: `${o.id}-${i}`,
        name: catalog[h % catalog.length],
        price: Math.round((o.amount / count) * 100) / 100,
        orderId: o.id,
        offerAgain: h % 4 === 0,
      }
    })
  })

  const installments: Installment[] = live
    .filter((o) => o.status !== "cancelled" && o.amount > 600 && hash(o.id) % 3 === 0)
    .slice(0, 6)
    .flatMap((o) =>
      [1, 2, 3].map((n) => {
        const dueAt = new Date(new Date(o.createdAt).getTime() + n * 30 * dayMs).toISOString()
        const past = new Date(dueAt).getTime() < referenceDate
        const paid = past && hash(`${o.id}:${n}`) % 4 !== 0
        return {
          id: `${o.id}-${n}`,
          orderId: o.id,
          number: n,
          amount: Math.round((o.amount / 3) * 100) / 100,
          dueAt,
          state: paid ? "paid" : past ? "overdue" : "upcoming",
        } satisfies Installment
      }),
    )
    // Only what has come due or is coming in the next months.
    .filter((i) => new Date(i.dueAt).getTime() < referenceDate + 90 * dayMs)

  const messages: RecordMessage[] = orders.slice(0, 6).map((o, i) => ({
    id: `${o.id}-msg`,
    orderId: o.id,
    at: new Date(new Date(o.createdAt).getTime() - 2 * 3600 * 1000).toISOString(),
    from: i % 2 === 0 ? "customer" : "store",
    text: replies[hash(o.id) % replies.length],
  }))

  const events: TimelineEvent[] = [
    ...orders.map<TimelineEvent>((o) => ({
      id: `order-${o.id}`,
      kind: "order",
      at: o.createdAt,
      title: `Order ${o.id}`,
      detail: `${o.channel}, ${o.status.replace("_", " ")}`,
      amount: o.amount,
      href: `/orders/${o.id}?from=customer`,
    })),
    ...installments
      .filter((i) => i.state === "paid")
      .map<TimelineEvent>((i) => ({
        id: `payment-${i.id}`,
        kind: "payment",
        at: i.dueAt,
        title: "Payment received",
        detail: `Instalment ${i.number} of 3, ${i.orderId}`,
        amount: i.amount,
        href: `/orders/${i.orderId}?from=customer`,
      })),
    ...messages.map<TimelineEvent>((m) => ({
      id: `message-${m.id}`,
      kind: "message",
      at: m.at,
      title: m.from === "customer" ? "Message received" : "Message sent",
      detail: m.text,
      href: `/orders/${m.orderId}?from=customer`,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 30)

  const byChannel = new Map<string, number>()
  for (const o of orders) byChannel.set(o.channel, (byChannel.get(o.channel) ?? 0) + 1)
  const channels = [...byChannel]
    .sort((a, b) => b[1] - a[1])
    .map(([channel, n]) => ({ channel, share: n / orders.length }))

  const h = hash(slug)
  const firstAt = orders[orders.length - 1].createdAt
  return {
    customer,
    orders,
    items,
    installments,
    messages,
    events,
    note: notes[h % notes.length],
    phone: `+44 7700 ${String(900000 + (h % 99999)).slice(0, 6)}`,
    since: month.format(new Date(firstAt)),
    birthday: day.format(new Date(Date.UTC(1990, h % 12, 1 + (h % 27)))),
    channels,
  }
}
