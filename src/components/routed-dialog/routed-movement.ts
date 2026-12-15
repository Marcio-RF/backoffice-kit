import {
  clearTransitionName,
  clearTransitionNames,
  findRoutedOrigin,
  isPlainClick,
  routedImageAttribute,
  routedImageName,
  routedTransitionName,
  setTransitionName,
} from "@/lib/routed"

/**
 * The movement of the Dialog roteado: which way a step goes, the scroll put back, the View Transitions the
 * router does not run (history traversals) and the touch that ends one. No React here.
 */

/** Index of the current history entry, where the Navigation API exists. */
export function navigationIndex(): number | null {
  const nav = (window as Window & { navigation?: { currentEntry?: { index: number } | null } }).navigation
  const index = nav?.currentEntry?.index
  return typeof index === "number" && index >= 0 ? index : null
}

/** Key of the current history entry, unique even when two entries share a path. */
export function historyEntryKey(): string | null {
  const nav = (window as Window & { navigation?: { currentEntry?: { key: string } | null } }).navigation
  return nav?.currentEntry?.key ?? null
}

/**
 * Scrolls the window to `y` and holds it there for half a second: the content it needs may still be
 * arriving, and a virtualized list settles after it is shown. Any input from the user lets go.
 */
export function restoreScroll(y: number) {
  window.scrollTo(0, y)
  let free = false
  const release = () => {
    free = true
  }
  const inputs = ["wheel", "touchstart", "keydown", "mousedown"] as const
  for (const type of inputs) window.addEventListener(type, release, { once: true, passive: true })
  const until = performance.now() + 500
  const hold = () => {
    if (!free && performance.now() < until) {
      if (Math.abs(window.scrollY - y) >= 2) window.scrollTo(0, y)
      requestAnimationFrame(hold)
      return
    }
    for (const type of inputs) window.removeEventListener(type, release)
  }
  requestAnimationFrame(hold)
}

const directionAttribute = "data-routed-dir"
let directionTimer: ReturnType<typeof setTimeout> | undefined

/**
 * Says which way the next step goes (`data-routed-dir` on the root): forward enters from the right, back
 * from the left. It is read by the CSS of the transition and goes away with it.
 */
export function setDirection(direction: "forward" | "back") {
  const root = document.documentElement
  root.setAttribute(directionAttribute, direction)
  clearTimeout(directionTimer)
  directionTimer = setTimeout(() => root.removeAttribute(directionAttribute), 3000)
}

let activeTransition: ViewTransition | null = null
let tracking = false
let tap: { x: number; y: number; transition: ViewTransition } | null = null

/**
 * Nothing blocks. During a View Transition the browser hands every touch to the page root, so one never
 * reaches a card or a button. This follows the transitions that start (React's and the kit's), and a touch
 * during one ends it and counts on the screen that is there now: it is repeated on what is under the finger.
 */
export function trackViewTransitions() {
  if (tracking || typeof document === "undefined" || typeof document.startViewTransition !== "function") return
  tracking = true
  const start = document.startViewTransition.bind(document)
  document.startViewTransition = ((arg?: ViewTransitionUpdateCallback | StartViewTransitionOptions) => {
    const transition = start(arg as ViewTransitionUpdateCallback)
    activeTransition = transition
    const done = () => {
      if (activeTransition === transition) {
        activeTransition = null
        clearTimeout(directionTimer)
        document.documentElement.removeAttribute(directionAttribute)
      }
    }
    transition.finished.then(done, done)
    return transition
  }) as typeof document.startViewTransition
  document.addEventListener(
    "pointerdown",
    (e) => {
      const transition = activeTransition
      if (!transition || e.target !== document.documentElement) return
      tap = { x: e.clientX, y: e.clientY, transition }
      transition.skipTransition()
    },
    true,
  )
  document.addEventListener(
    "pointerup",
    async () => {
      const current = tap
      tap = null
      if (!current) return
      await current.transition.updateCallbackDone.catch(() => {})
      // The screen is laid out again (a list measuring its rows) before it is known what is under the finger.
      for (let i = 0; i < 4; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
      const target = document.elementFromPoint(current.x, current.y)
      if (target instanceof HTMLElement && target !== document.documentElement && target !== document.body) target.click()
    },
    true,
  )
  document.addEventListener(
    "pointercancel",
    () => {
      tap = null
    },
    true,
  )
}

/** While a Detalhe is open: a link inside it goes forward, the browser's back goes back. */
export function watchDirection() {
  const onClick = (e: MouseEvent) => {
    if (!isPlainClick(e)) return
    const link = e.target instanceof Element ? e.target.closest("a[href]") : null
    if (!link || link.hasAttribute("data-routed-back") || !link.closest("[data-slot='routed-dialog']")) return
    setDirection("forward")
  }
  const nav = (window as Window & { navigation?: EventTarget & { currentEntry?: { index: number } | null } }).navigation
  let last = navigationIndex()
  const onEntry = () => {
    const index = navigationIndex()
    if (index !== null && last !== null && index !== last) setDirection(index < last ? "back" : "forward")
    last = index
  }
  const onPop = () => {
    if (!nav) setDirection("back")
  }
  document.addEventListener("click", onClick, true)
  nav?.addEventListener("currententrychange", onEntry)
  window.addEventListener("popstate", onPop)
  return () => {
    document.removeEventListener("click", onClick, true)
    nav?.removeEventListener("currententrychange", onEntry)
    window.removeEventListener("popstate", onPop)
  }
}

/**
 * Goes `steps` back in the history inside a View Transition. React runs none for a history traversal,
 * so the kit does: closing shrinks the dialog back into the row or card it came from, and a step
 * back inside it crossfades the content. The browser's own back button closes without the zoom.
 */
export async function goBackAnimated(steps: number, closing: boolean, origin: string | null) {
  const panel = document.querySelector<HTMLElement>("[data-slot='routed-dialog']")
  const from = window.location.href
  // Resolves once the router has committed the page it went back to (the history moves asynchronously).
  const settled = async () => {
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 16))
      const moved = window.location.href !== from
      if (moved && (closing ? !document.querySelector("[data-slot='routed-dialog']") : i > 2)) return
    }
  }
  const animate =
    typeof document.startViewTransition === "function" && panel && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (!animate) {
    window.history.go(-steps)
    await settled()
    return
  }
  const name = closing && origin ? routedTransitionName(origin) : "routed-panel"
  const imageName = origin ? routedImageName(origin) : null
  // A transition cut short leaves its names behind: clear them before naming again.
  clearTransitionNames()
  setTransitionName(panel, name, closing ? "routed-zoom-back" : "routed-step")
  // The image of the destaque is the one that travels back to the card.
  const highlight = closing && imageName ? panel?.querySelector<HTMLElement>(`[${routedImageAttribute}]`) : null
  if (imageName) setTransitionName(highlight, imageName, "routed-image-back")
  if (!closing) setDirection("back")
  let originEl: HTMLElement | null = null
  let originImage: HTMLElement | null = null
  const transition = document.startViewTransition(async () => {
    window.history.go(-steps)
    await settled()
    if (!closing || !origin) return
    originEl = findRoutedOrigin(origin)
    setTransitionName(originEl, name, "routed-zoom-back")
    originImage = imageName ? (originEl?.querySelector<HTMLElement>(`[${routedImageAttribute}]`) ?? null) : null
    if (imageName && highlight) setTransitionName(originImage, imageName, "routed-image-back")
  })
  // A transition skipped or interrupted (a quick tap, another transition starting) rejects these.
  transition.ready.catch(() => {})
  await transition.updateCallbackDone.catch(() => {})
  transition.finished
    .catch(() => {})
    .finally(() => {
      for (const el of [panel, highlight, originEl, originImage]) clearTransitionName(el)
    })
}
