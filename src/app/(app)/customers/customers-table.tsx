"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"

import { DataTable } from "@/components/data-table/data-table"
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { type Customer, customerHref, referenceDate } from "@/lib/data/customers"
import { currency } from "@/lib/data/orders"

import { fetchCustomer, fetchCustomersPage } from "./actions"

const day = 24 * 3600 * 1000
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })

/** Fake rule for the example: no order in the last 30 days. */
const isInactive = (c: Customer) => referenceDate - new Date(c.lastOrderAt).getTime() > 30 * day

function buildColumns(open: (c: Customer) => void): ColumnDef<Customer>[] {
  return [
    {
      accessorKey: "name",
      header: "Customer",
      meta: { card: "title", title: "Customer" },
      cell: ({ row }) => row.original.name,
    },
    {
      accessorKey: "email",
      header: "Email",
      meta: { card: "subtitle" },
      enableSorting: false,
      cell: ({ row }) => row.original.email,
    },
    // Signals, by priority. A cell that returns nothing is not a signal; they are called as plain functions.
    {
      id: "new",
      header: "New",
      meta: { card: "signal" },
      enableSorting: false,
      cell: ({ row }) => (row.original.isNew ? <StatusBadge tone="info">New</StatusBadge> : null),
    },
    {
      id: "pending",
      header: "Pending",
      meta: { card: "signal" },
      enableSorting: false,
      cell: ({ row }) =>
        row.original.pending >= 3 ? <StatusBadge tone="warning">{row.original.pending} pending</StatusBadge> : null,
    },
    {
      id: "incomplete",
      header: "Profile",
      meta: { card: "signal" },
      enableSorting: false,
      cell: ({ row }) => (row.original.incomplete ? <StatusBadge tone="neutral">Incomplete</StatusBadge> : null),
    },
    {
      accessorKey: "lastOrderAt",
      header: "Last order",
      meta: { card: "fact", title: "Last order", cardAlert: isInactive },
      cell: ({ row }) => (
        <time dateTime={row.original.lastOrderAt}>{shortDate.format(new Date(row.original.lastOrderAt))}</time>
      ),
    },
    {
      accessorKey: "orders",
      header: "Orders",
      meta: { card: "fact", title: "Orders" },
      cell: ({ row }) => row.original.orders,
    },
    {
      accessorKey: "spent",
      header: "Total spent",
      meta: { card: "fact", title: "Total spent" },
      cell: ({ row }) => currency.format(row.original.spent),
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      meta: { card: "actions" },
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Actions for ${row.original.name}`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onSelect={() => open(row.original)}>View details</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigator.clipboard?.writeText(row.original.email)}>
              Copy email
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]
}

const count = new Intl.NumberFormat("en-US")
const labels = {
  total: (loaded: number, total: number) =>
    `${count.format(loaded)} of ${count.format(total)} ${total === 1 ? "customer" : "customers"}`,
}

export function CustomersTable() {
  const router = useRouter()
  const columns = React.useMemo(() => buildColumns((c) => router.push(customerHref(c))), [router])
  return (
    <DataTable
      label="Customers"
      cardVariant="media"
      columns={columns}
      fetchPage={fetchCustomersPage}
      resource="customers"
      fetchItem={fetchCustomer}
      getRowId={(c) => c.id}
      getRowHref={customerHref}
      getImage={(c) => (c.photo ? { src: c.photo, alt: `Photo of ${c.name}` } : null)}
      labels={labels}
      toolbar={(table, density, setDensity) => (
        <DataTableToolbar
          table={table}
          density={density}
          onDensityChange={setDensity}
          search={{ label: "Search customers", placeholder: "Search customers…" }}
          sortColumns={["lastOrderAt", "name", "orders", "spent"]}
        />
      )}
    />
  )
}
