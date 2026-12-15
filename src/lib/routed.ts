/**
 * The contract between a list and the Dialog roteado opened from it. Shared by `@backoffice/data-table`
 * and `@backoffice/routed-dialog`, so neither block imports the other.
 */

/** Fired on `window` when a Dialog roteado opens or closes. */
export const routedDialogEvent = "backoffice:routed-dialog"

export type RoutedDialogEventDetail = {
  type: "open" | "close"
  /** Path the dialog was opened at, e.g. `/orders/ORD-1`: the href of the row or card it came from. */
  origin: string
}

export function dispatchRoutedDialogEvent(detail: RoutedDialogEventDetail) {
  window.dispatchEvent(new CustomEvent<RoutedDialogEventDetail>(routedDialogEvent, { detail }))
}

/** True while a Dialog roteado is on screen. */
export function isRoutedDialogOpen() {
  return typeof document !== "undefined" && !!document.querySelector("[data-slot='routed-dialog']")
}

/** View Transition name shared by a row or card and the dialog opened from it. */
export function routedTransitionName(href: string) {
  return `routed-${href.replace(/[^a-zA-Z0-9_-]/g, "_")}`
}

/** View Transition name shared by the image of a row or card and the destaque of the Detalhe opened from it. */
export function routedImageName(href: string) {
  return `routed-img-${href.replace(/[^a-zA-Z0-9_-]/g, "_")}`
}

/** The image of the record a card was opened from, and its name for the initials. */
export type RoutedImage = { image: { src: string; alt: string } | null; name: string }

const remembered = new Map<string, RoutedImage>()

/**
 * A card tells the Detalhe it opens which image it shows. The Detalhe streams in after the transition
 * starts, so its first frame (the skeleton) already carries the destaque for the image to fly to.
 */
export function rememberRoutedImage(href: string, entry: RoutedImage) {
  remembered.delete(href)
  remembered.set(href, entry)
  if (remembered.size > 20) remembered.delete(remembered.keys().next().value!)
}

export function recallRoutedImage(href: string) {
  return remembered.get(href)
}
