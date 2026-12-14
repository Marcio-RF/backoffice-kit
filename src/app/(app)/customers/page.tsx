import type { Metadata } from "next"
import { Suspense } from "react"

import { TableSkeleton } from "@/components/data-table/table-skeleton"
import { PageContainer, PageHeader } from "@/components/shell/page-header"

import { CustomersTable } from "./customers-table"

export const metadata: Metadata = { title: "Customers" }

export default function CustomersPage() {
  return (
    // The grid fills the work area: no cap on the width.
    <PageContainer className="max-w-none">
      <PageHeader title="Customers" description="People who have placed at least one order." />
      <Suspense fallback={<TableSkeleton />}>
        <CustomersTable />
      </Suspense>
    </PageContainer>
  )
}
