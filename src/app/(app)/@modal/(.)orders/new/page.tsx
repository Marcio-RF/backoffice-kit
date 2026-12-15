import { RoutedDialog } from "@/components/routed-dialog/routed-dialog"

import { OrderForm } from "../../../orders/order-form"

// A short create form: a dialog, to show the override of the host's page presentation.
export default function NewOrderDialog() {
  return (
    <RoutedDialog presentation="dialog">
      <OrderForm />
    </RoutedDialog>
  )
}
