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

const slug = (href: string) => href.replace(/[^a-zA-Z0-9_-]/g, "_")

/** View Transition name shared by a row or card and the dialog opened from it. */
export function routedTransitionName(href: string) {
  return `routed-${slug(href)}`
}

/** View Transition name shared by the image of a row or card and the destaque of the Detalhe opened from it. */
export function routedImageName(href: string) {
  return `routed-img-${slug(href)}`
}

/**
 * How the list and the Detalhe find each other without knowing each other's markup: a row or card says which
 * record it opens (`data-routed-href`), and the image of a card or of a destaque says it is the one that travels
 * (`data-routed-image`).
 */
export const routedHrefAttribute = "data-routed-href"
export const routedImageAttribute = "data-routed-image"

/** The row or card on screen that opens `href`, if there is one. */
export function findRoutedOrigin(href: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[${routedHrefAttribute}]`)
  return Array.from(all).find((el) => el.getAttribute(routedHrefAttribute) === href && el.offsetParent !== null) ?? null
}

/** A click that is the plain left button, with no modifier: the one the router takes as its own. */
export function isPlainClick(e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
}

const named = "data-vt-named"

/**
 * Names an element for a View Transition, remembering the name and class it had. Undone by `clearTransitionName`
 * (or `clearTransitionNames` for any left behind by a transition cut short).
 */
export function setTransitionName(el: HTMLElement | null | undefined, name: string, viewClass: string) {
  if (!el) return
  if (!el.hasAttribute(named)) {
    el.setAttribute("data-vt-prev-name", el.style.getPropertyValue("view-transition-name"))
    el.setAttribute("data-vt-prev-class", el.style.getPropertyValue("view-transition-class"))
  }
  el.style.setProperty("view-transition-name", name)
  el.style.setProperty("view-transition-class", viewClass)
  el.setAttribute(named, "")
}

export function clearTransitionName(el: HTMLElement | null | undefined) {
  if (!el?.hasAttribute(named)) return
  for (const [prop, attr] of [
    ["view-transition-name", "data-vt-prev-name"],
    ["view-transition-class", "data-vt-prev-class"],
  ] as const) {
    const prev = el.getAttribute(attr)
    if (prev) el.style.setProperty(prop, prev)
    else el.style.removeProperty(prop)
    el.removeAttribute(attr)
  }
  el.removeAttribute(named)
}

export function clearTransitionNames() {
  for (const el of document.querySelectorAll<HTMLElement>(`[${named}]`)) clearTransitionName(el)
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
