"use server"

import type { ListQuery } from "@/components/data-table/list-source"
import { findCustomerRow, matchesCustomer, queryCustomers } from "@/lib/data/orders-store"

const latency = () => new Promise((resolve) => setTimeout(resolve, 150))

export async function fetchCustomersPage({ cursor, query }: { cursor: string | null; query: ListQuery }) {
  await latency()
  return queryCustomers(cursor, query)
}

export async function fetchCustomer(id: string, query: ListQuery) {
  await latency()
  const item = findCustomerRow(id)
  return item ? { item, matches: matchesCustomer(item, query) } : null
}
