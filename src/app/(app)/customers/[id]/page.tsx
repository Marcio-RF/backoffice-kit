import type { Metadata } from "next"
import { Suspense } from "react"

import { RoutedPage } from "@/components/routed-dialog/routed-dialog"

import { CustomerDetail, CustomerDetailSkeleton } from "./customer-detail"

export const metadata: Metadata = { title: "Customer" }

export default function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  return (
    <RoutedPage backHref="/customers" backLabel="Customers">
      <Suspense fallback={<CustomerDetailSkeleton />}>
        <CustomerDetail params={params} />
      </Suspense>
    </RoutedPage>
  )
}
