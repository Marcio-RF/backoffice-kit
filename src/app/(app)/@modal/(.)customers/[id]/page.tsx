import { Suspense } from "react"

import { RoutedDialog } from "@/components/routed-dialog/routed-dialog"

import { CustomerDetail, CustomerDetailSkeleton } from "../../../customers/[id]/customer-detail"

// Opened from an order: the customer swaps in, in the same Dialog roteado.
export default function CustomerDialog({ params }: PageProps<"/customers/[id]">) {
  return (
    <RoutedDialog>
      <Suspense fallback={<CustomerDetailSkeleton />}>
        <CustomerDetail params={params} />
      </Suspense>
    </RoutedDialog>
  )
}
