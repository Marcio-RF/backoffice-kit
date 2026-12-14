/** A customer of the example: whoever placed orders with the same email. Derived from the orders. */
export type Customer = {
  /** Local part of the email: the route segment of `/customers/[id]`. */
  id: string
  name: string
  email: string
  orders: number
  /** Without cancelled orders. */
  spent: number
  lastOrderAt: string
  pending: number
  /** Photo of the customer, or `null`: the card then shows the initials. */
  photo: string | null
  /** Fake flags for the example's signals. */
  isNew: boolean
  incomplete: boolean
}

/** "Today" of the example's fake data. */
export const referenceDate = Date.UTC(2026, 10, 16)

export const customerHref = (customer: Pick<Customer, "id">) => `/customers/${customer.id}`

export function initials(name: string) {
  const words = name.split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase()
}

/** Stable small number out of a string, so the fake flags don't change between requests. */
export function hash(text: string) {
  let h = 7
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 100003
  return h
}
