"use client"

import * as React from "react"

/**
 * The trail of a Detalhe in the shell's breadcrumb. Shared by `@backoffice/shell` (which shows it) and
 * `@backoffice/routed-dialog` (which names its ← after it), so neither block imports the other.
 */
export type BreadcrumbTrailItem = { label: string; href?: string }

/**
 * The crumbs of the shell: the root, then what the path says, with the declared trail joined to it. A trail that
 * starts at a crumb of the path (the list of the record) keeps the crumbs above it and does not repeat it; one that
 * goes through another list (a customer's order) replaces what the path says below the root. An item without
 * `href` is text, not a link.
 */
export function joinCrumbs(
  root: BreadcrumbTrailItem,
  path: BreadcrumbTrailItem[],
  trail: BreadcrumbTrailItem[] | null,
): BreadcrumbTrailItem[] {
  if (!trail?.length) return [root, ...path]
  const at = trail[0].href ? path.findIndex((c) => c.href === trail[0].href) : -1
  const above = at < 0 ? [] : path.slice(0, at)
  return [root, ...above, ...trail].filter((c, i, all) => !c.href || all.findIndex((o) => o.href === c.href) === i)
}

type Entry = { token: symbol; trail: BreadcrumbTrailItem[] }

let current: Entry | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
const snapshot = () => current?.trail ?? null

/** The trail the Detalhe on screen declared, or null when there is none (the path decides). */
export function useBreadcrumbTrailValue(): BreadcrumbTrailItem[] | null {
  return React.useSyncExternalStore(subscribe, snapshot, () => null)
}

/**
 * Declares the position of the Detalhe: `Customers › Juliana › Order 18428`. The shell's breadcrumb shows
 * the trail after the root, each item but the last as a link, and the last as the current page; the
 * document title follows the last item. Forgotten when the component unmounts.
 */
export function useBreadcrumbTrail(trail: BreadcrumbTrailItem[]) {
  const key = JSON.stringify(trail)
  React.useEffect(() => {
    const items = JSON.parse(key) as BreadcrumbTrailItem[]
    const entry: Entry = { token: Symbol("trail"), trail: items }
    current = entry
    emit()
    const last = items[items.length - 1]
    let title: { before: string; set: string } | null = null
    if (last) {
      const suffix = document.title.includes(" · ") ? document.title.slice(document.title.indexOf(" · ")) : ""
      title = { before: document.title, set: last.label + suffix }
      document.title = title.set
    }
    return () => {
      if (current === entry) {
        current = null
        emit()
      }
      // Only undo what is still ours: the router may have set the title of the next page already.
      if (title && document.title === title.set) document.title = title.before
    }
  }, [key])
}

/** `useBreadcrumbTrail` for a server component: render it inside the Detalhe. */
export function BreadcrumbTrail({ trail }: { trail: BreadcrumbTrailItem[] }) {
  useBreadcrumbTrail(trail)
  return null
}
