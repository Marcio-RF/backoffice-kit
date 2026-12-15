"use client"

import { ArrowLeft, X } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSelectedLayoutSegment } from "next/navigation"
import * as React from "react"
import { createPortal } from "react-dom"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useBreadcrumbTrailValue } from "@/lib/breadcrumb-trail"
import { mergeLabels } from "@/lib/labels"
import { initialsOf } from "@/lib/initials"
import {
  dispatchRoutedDialogEvent,
  isPlainClick,
  recallRoutedImage,
  routedImageAttribute,
  routedImageName,
  routedTransitionName,
} from "@/lib/routed"
import { cn } from "@/lib/utils"

import {
  goBackAnimated,
  historyEntryKey,
  navigationIndex,
  restoreScroll,
  trackViewTransitions,
  watchDirection,
} from "./routed-movement"

export type RoutedDialogLabels = {
  /** Accessible name of the × in the header. */
  close: string
  /** Accessible name of the ← in the header, shown after navigating inside the dialog. */
  back: string
  /** Accessible name of the ← of a page, with the name of where it goes: "Back to Orders". */
  backTo: (name: string) => string
  /** Asked before closing with unsaved changes. */
  discardTitle: string
  discardDescription: string
  discardConfirm: string
  discardCancel: string
}

export const defaultRoutedDialogLabels: RoutedDialogLabels = {
  close: "Close",
  back: "Back",
  backTo: (name) => `Back to ${name}`,
  discardTitle: "Discard changes?",
  discardDescription: "Your changes haven't been saved and will be lost.",
  discardConfirm: "Discard",
  discardCancel: "Keep editing",
}

export type LeaveOptions = {
  /** Skip the "Discard changes?" question, e.g. right after saving. */
  force?: boolean
  /** Fetch the page it goes back to again, e.g. the Detail after editing it. */
  refresh?: boolean
}

/** How the Dialog roteado shows up: in the content area of the shell, or as a centred panel. */
export type RoutedPresentation = "page" | "dialog"

type Frame = {
  mode: RoutedPresentation
  /** True inside the `RoutedDialogHost` (a step over the hidden list), false in the full `RoutedPage`. */
  hosted: boolean
  labels: RoutedDialogLabels
  titleId: string
  /** Path the frame was opened at (the href of the row or card it came from); null on the full page. */
  origin: string | null
  /** True while the screen on show is the one the frame opened at (no step was taken from it). */
  atOrigin: boolean
  /** Steps taken inside the dialog; 1 right after opening. */
  depth: number
  /** One step back (the ←). */
  back: (options?: LeaveOptions) => void
  /** Back to the list, however many steps were taken (×, Esc, swipe down, click outside). */
  close: (options?: LeaveOptions) => void
  /** Where ← goes on the full page. */
  backHref?: string
  /** Name of where ← goes on the full page. */
  backLabel?: string
  /** One step back in a page presentation: its href and the name of the screen it returns to. */
  previous?: { href: string; label?: string }
  setDirty: (dirty: boolean) => void
  /** A `RoutedDialog` asking for its own presentation instead of the host's. */
  setPresentation: (presentation: RoutedPresentation | undefined) => void
  /** The title of the content at `path`, to name the ← of the step that comes next. */
  registerTitle: (path: string, title: string) => void
}

const noop = () => {}
const FrameContext = React.createContext<Frame>({
  mode: "page",
  hosted: false,
  labels: defaultRoutedDialogLabels,
  titleId: "",
  origin: null,
  atOrigin: false,
  depth: 1,
  back: noop,
  close: noop,
  setDirty: noop,
  setPresentation: noop,
  registerTitle: noop,
})

/** The frame around the content: dialog or full page, its navigation and its Rótulos. */
export function useRoutedDialog() {
  const { mode, hosted, depth, back, close, labels } = React.useContext(FrameContext)
  // `routed` is the old name of `hosted`.
  return { mode, hosted, routed: hosted, depth, back, close, labels }
}

/**
 * Tells the frame the content has unsaved changes: closing or going back then asks first, and a
 * reload or closing the tab shows the browser's own warning.
 */
export function useRoutedDialogDirty(dirty: boolean) {
  const { setDirty } = React.useContext(FrameContext)
  React.useEffect(() => {
    setDirty(dirty)
    return () => setDirty(false)
  }, [dirty, setDirty])
}

const desktopQuery = "(min-width: 768px)"

/** Time the Detalhe takes to assemble when it opens; the frame wears `data-entering` for that long. */
const enterFor = 900

const editable =
  "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly]), select:not([disabled]), [data-slot='select-trigger']:not([disabled])"

/**
 * The Dialog roteado. Goes in the layout of the `@modal` slot and stays mounted while the content
 * inside it changes, so navigating from a record to another swaps only the content.
 * It opens when the slot shows an intercepted route (`(.)orders/[id]`…) and closes on anything else
 * (`default.tsx`, the catch-all).
 */
export function RoutedDialogHost(props: {
  children: React.ReactNode
  /** Partial overrides, merged over `defaultRoutedDialogLabels`. */
  labels?: Partial<RoutedDialogLabels>
  /**
   * `"page"` (default): the content shows in the work area of the shell, under its header, and the
   * list (the element `#main`) stays mounted, `hidden` and `inert`. `"dialog"`: a centred panel over
   * the dimmed list, for short actions. A `RoutedDialog` can ask for the other one.
   */
  presentation?: RoutedPresentation
}) {
  // The URL is known only at request time: the prerendered shell has no dialog.
  return (
    <React.Suspense fallback={null}>
      <Host {...props} />
    </React.Suspense>
  )
}

function Host({
  children,
  labels,
  presentation: hostPresentation = "page",
}: {
  children: React.ReactNode
  labels?: Partial<RoutedDialogLabels>
  presentation?: RoutedPresentation
}) {
  const t = React.useMemo(() => mergeLabels(defaultRoutedDialogLabels, labels), [labels])
  const segment = useSelectedLayoutSegment()
  const pathname = usePathname()
  // Intercepted routes start with a marker like `(.)`; default.tsx, page.tsx and the catch-all don't.
  const open = !!segment && segment.startsWith("(")

  // A RoutedDialog can ask for the other presentation; it is forgotten when the frame closes.
  const [override, setOverride] = React.useState<RoutedPresentation | undefined>()
  const presentation = override ?? hostPresentation
  if (!open && override !== undefined) setOverride(undefined)

  // The list the frame was opened from (the last path seen while closed), and the titles of the
  // screens the ← can return to, by path.
  const [listPath, setListPath] = React.useState<string | null>(null)
  if (!open && listPath !== pathname) setListPath(pathname)
  const [titles, setTitles] = React.useState<Record<string, string>>({})
  const registerTitle = React.useCallback((path: string, title: string) => {
    setTitles((t) => (t[path] === title ? t : { ...t, [path]: title }))
  }, [])

  // Where the dialog was opened: the href of the row or card it zooms out of.
  const [origin, setOrigin] = React.useState<string | null>(null)
  if (open && origin === null) setOrigin(pathname)
  if (!open && origin !== null) setOrigin(null)
  const originNow = open ? (origin ?? pathname) : null

  // How many history entries the dialog is deep, to know how far back the list is. The Navigation API
  // gives the entry index; without it, the visited paths are a good guess.
  const [steps, setSteps] = React.useState<string[]>([])
  const openIndex = React.useRef<number | null>(null)
  React.useEffect(() => {
    const index = navigationIndex()
    setSteps((s) => {
      if (!open) {
        openIndex.current = null
        return []
      }
      if (index !== null) {
        openIndex.current ??= index
        const depth = Math.max(1, index - openIndex.current + 1)
        return Array.from({ length: depth }, (_, i) => (i === depth - 1 ? pathname : (s[i] ?? "")))
      }
      if (!s.length) return [pathname]
      if (s[s.length - 1] === pathname) return s
      if (s[s.length - 2] === pathname) return s.slice(0, -1)
      return [...s, pathname]
    })
  }, [open, pathname])
  const depth = Math.max(1, steps.length)

  const page = open && presentation === "page"
  const previousPath = depth > 1 ? steps[depth - 2] : ""
  // The declared trail (useBreadcrumbTrail) names the ← when its previous item is where the ← goes;
  // else the title read from that screen does.
  const trail = useBreadcrumbTrailValue()
  const trailPrevious = trail && trail.length > 1 ? trail[trail.length - 2] : undefined
  const previousHref = previousPath || listPath || "/"
  const previous = page
    ? {
        href: previousHref,
        label: (trailPrevious?.href === previousHref ? trailPrevious.label : undefined) ?? titles[previousHref],
      }
    : undefined

  // The list stays mounted, hidden and out of reach under the page; the window scroll is saved on
  // opening and put back on closing. Layout effects: no frame shows the list at the wrong place.
  // The router scrolls the new segment into view as it mounts, so the scroll to restore is the last
  // one seen before the page opened, not the one read when it opens.
  const listScroll = React.useRef(0)
  const pageOpen = React.useRef(false)
  React.useLayoutEffect(() => {
    const onScroll = () => {
      if (!pageOpen.current) listScroll.current = window.scrollY
    }
    listScroll.current = window.scrollY
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  const stepScroll = React.useRef(new Map<string, number>())
  const stepKey = React.useRef<string | null>(null)
  React.useLayoutEffect(() => {
    if (!page) return
    const list = document.getElementById("main")
    if (!list) return
    pageOpen.current = true
    const name = list.querySelector("h1")?.textContent
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read from the list as it is hidden
    if (name && listPath) registerTitle(listPath, name)
    list.hidden = true
    list.inert = true
    window.scrollTo(0, 0)
    const steps = stepScroll.current
    return () => {
      list.hidden = false
      list.inert = false
      pageOpen.current = false
      stepKey.current = null
      steps.clear()
      restoreScroll(listScroll.current)
    }
    // Only the frame opening and closing hides the list, not each step inside it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  // Inside the page, each step keeps its own scroll: a step back puts it where it was.
  React.useLayoutEffect(() => {
    if (!page) return
    const key = historyEntryKey() ?? pathname
    const before = stepKey.current
    stepKey.current = key
    if (before === null || before === key) return
    restoreScroll(stepScroll.current.get(key) ?? 0)
  }, [page, pathname])
  React.useEffect(() => {
    if (!page) return
    const onScroll = () => {
      if (stepKey.current) stepScroll.current.set(stepKey.current, window.scrollY)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [page])

  // Unsaved changes: a spare history entry catches the browser's back while we ask.
  const [dirty, setDirtyState] = React.useState(false)
  const guarded = React.useRef(false)
  const [asking, setAsking] = React.useState<null | { then: () => void; restoreGuard: boolean }>(null)
  // Read through a ref too: an Esc right after typing must already see the form as changed.
  const dirtyRef = React.useRef(false)
  const setDirty = React.useCallback((value: boolean) => {
    dirtyRef.current = value
    setDirtyState(value)
  }, [])

  // Movement: follow the View Transitions (a touch ends one) and tell the steps which way they go.
  React.useEffect(() => {
    trackViewTransitions()
    if (!open) return
    return watchDirection()
  }, [open])

  const router = useRouter()
  const leave = React.useCallback(
    (stepsBack: number, refresh = false) => {
      const extra = guarded.current ? 1 : 0
      guarded.current = false
      setDirty(false)
      void goBackAnimated(stepsBack + extra, stepsBack >= depth, originNow).then(() => {
        if (refresh) router.refresh()
      })
    },
    [depth, originNow, router, setDirty],
  )

  const guard = React.useCallback(
    (then: () => void, force?: boolean) => {
      if (dirtyRef.current && !force) setAsking({ then, restoreGuard: false })
      else then()
    },
    [],
  )

  const back = React.useCallback(
    (options?: LeaveOptions) => guard(() => leave(1, options?.refresh), options?.force),
    [guard, leave],
  )
  const close = React.useCallback(
    (options?: LeaveOptions) => guard(() => leave(depth, options?.refresh), options?.force),
    [guard, leave, depth],
  )

  React.useEffect(() => {
    if (!open || !dirty || guarded.current) return
    window.history.pushState(window.history.state, "", window.location.href)
    guarded.current = true
  }, [open, dirty])

  React.useEffect(() => {
    if (!open) return
    const onPop = () => {
      // The browser's back used up the spare entry: stay, and ask.
      if (guarded.current && dirty) {
        guarded.current = false
        setAsking({ then: () => leave(1), restoreGuard: true })
      }
    }
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener("popstate", onPop)
    window.addEventListener("beforeunload", onUnload)
    return () => {
      window.removeEventListener("popstate", onPop)
      window.removeEventListener("beforeunload", onUnload)
    }
  }, [open, dirty, leave])

  React.useEffect(() => {
    if (!open) {
      guarded.current = false
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the route closes the dialog
      setDirty(false)
    }
  }, [open, setDirty])

  const titleId = React.useId()
  const frame = React.useMemo<Frame>(
    () => ({
      mode: presentation,
      hosted: true,
      labels: t,
      titleId,
      origin: originNow,
      atOrigin: originNow === pathname,
      depth,
      back,
      close,
      previous,
      setDirty,
      setPresentation: setOverride,
      registerTitle,
    }),
    // `previous` is rebuilt every render; its parts are what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, presentation, titleId, originNow, pathname, depth, back, close, previous?.href, previous?.label, setDirty, registerTitle],
  )

  // Tell the list (and anyone else) when the dialog opens and closes.
  const lastOrigin = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (originNow && lastOrigin.current !== originNow) {
      lastOrigin.current = originNow
      dispatchRoutedDialogEvent({ type: "open", origin: originNow })
    } else if (!originNow && lastOrigin.current) {
      const closed = lastOrigin.current
      lastOrigin.current = null
      dispatchRoutedDialogEvent({ type: "close", origin: closed })
    }
  }, [originNow])

  return (
    <FrameContext.Provider value={frame}>
      {open && originNow ? (
        presentation === "page" ? (
          <RoutedPageFrame origin={originNow}>{children}</RoutedPageFrame>
        ) : (
          <RoutedDialogFrame origin={originNow}>{children}</RoutedDialogFrame>
        )
      ) : (
        children
      )}
      <Dialog
        open={!!asking}
        onOpenChange={(o) => {
          if (o || !asking) return
          if (asking.restoreGuard) {
            window.history.pushState(window.history.state, "", window.location.href)
            guarded.current = true
          }
          setAsking(null)
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t.discardTitle}</DialogTitle>
            <DialogDescription>{t.discardDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (asking?.restoreGuard) {
                  window.history.pushState(window.history.state, "", window.location.href)
                  guarded.current = true
                }
                setAsking(null)
              }}
            >
              {t.discardCancel}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const then = asking?.then
                setAsking(null)
                setDirty(false)
                then?.()
              }}
            >
              {t.discardConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FrameContext.Provider>
  )
}

/**
 * The page presentation: the content in the work area of the shell, under its header. The list is
 * hidden by the host. There is no Esc, no click outside and no swipe: it is a page, and ← goes back.
 */
function RoutedPageFrame({ origin, children }: { origin: string; children: React.ReactNode }) {
  const { titleId } = React.useContext(FrameContext)
  const pathname = usePathname()
  // The full entrance is only for opening: it is over after `enterFor`, and nothing brings it back.
  const [entering, setEntering] = React.useState(true)
  React.useEffect(() => {
    const done = setTimeout(() => setEntering(false), enterFor)
    return () => clearTimeout(done)
  }, [])
  return (
    <React.ViewTransition name={routedTransitionName(origin)} share="routed-zoom" default="none">
      <section
        aria-labelledby={titleId}
        data-slot="routed-dialog"
        data-presentation="page"
        data-entering={entering ? "" : undefined}
        className="flex flex-1 flex-col px-4 pt-4 md:px-6 md:pt-6"
      >
        <React.ViewTransition key={pathname} enter="routed-step" exit="routed-step" default="none">
          <div className="flex flex-1 flex-col">{children}</div>
        </React.ViewTransition>
      </section>
    </React.ViewTransition>
  )
}

/** The panel itself: portal, dimmed list behind, scroll lock, Esc, click outside and swipe down. */
function RoutedDialogFrame({ origin, children }: { origin: string; children: React.ReactNode }) {
  const { close, titleId } = React.useContext(FrameContext)
  const pathname = usePathname()
  const panelRef = React.useRef<HTMLDivElement>(null)
  const bodyHost = typeof document === "undefined" ? null : document.body

  // The list stays mounted but out of reach: no scroll, no focus, hidden from screen readers.
  React.useEffect(() => {
    const panel = panelRef.current?.closest("[data-slot='routed-dialog-root']")
    const html = document.documentElement
    const previousOverflow = html.style.overflow
    html.style.overflow = "hidden"
    const inerted = Array.from(document.body.children).filter(
      (el) => el !== panel && !el.hasAttribute("inert") && !el.querySelector("[data-sonner-toaster]"),
    )
    for (const el of inerted) el.setAttribute("inert", "")
    return () => {
      html.style.overflow = previousOverflow
      for (const el of inerted) el.removeAttribute("inert")
    }
  }, [])

  // Layout effects: the dialog answers Esc and swipes from its first frame on screen.
  React.useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return
      const target = e.target instanceof Element ? e.target : null
      // Esc inside a menu, popover or select closes that first.
      if (target?.closest("[data-radix-popper-content-wrapper], [role='menu'], [role='listbox']")) return
      if (document.querySelector("[data-slot='dialog-content']")) return
      close()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [close])

  useSwipeDown(panelRef, close)

  if (!bodyHost) return null
  return createPortal(
    <div data-slot="routed-dialog-root" className="fixed inset-0 z-50 md:grid md:place-items-center md:p-6">
      <div
        aria-hidden
        data-slot="routed-dialog-backdrop"
        className="absolute inset-0 hidden bg-black/50 md:block"
        onClick={() => close()}
      />
      <React.ViewTransition name={routedTransitionName(origin)} share="routed-zoom" default="none">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-slot="routed-dialog"
          className="relative flex h-dvh w-full flex-col overflow-hidden bg-background will-change-transform md:h-auto md:max-h-[90dvh] md:max-w-3xl md:rounded-xl md:border md:shadow-xl md:has-[[data-chrome=none]]:h-[90dvh]"
        >
          <React.ViewTransition key={pathname} enter="routed-step" exit="routed-step" default="none">
            <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          </React.ViewTransition>
        </div>
      </React.ViewTransition>
    </div>,
    bodyHost,
  )
}

/** On the Celular: drag the header, or the body when it is scrolled to the top, down to close. */
function useSwipeDown(ref: React.RefObject<HTMLDivElement | null>, onClose: () => void) {
  React.useLayoutEffect(() => {
    const panel = ref.current
    if (!panel) return
    let startY = 0
    let startT = 0
    let dy = 0
    let tracking = false
    const set = (y: number, animate: boolean) => {
      panel.style.transition = animate ? "transform 200ms ease-out" : ""
      panel.style.transform = y ? `translateY(${y}px)` : ""
    }
    const onStart = (e: TouchEvent) => {
      if (window.matchMedia(desktopQuery).matches || e.touches.length !== 1) return
      const target = e.target as HTMLElement
      const header = target.closest("[data-slot='routed-dialog-header'], [data-slot='mobile-flow-header']")
      const body = target.closest("[data-slot='routed-dialog-body'], [data-slot='mobile-flow-content']")
      if (target.closest("input, textarea, select, [contenteditable]")) return
      if (!header && !(body && body.scrollTop <= 0)) return
      tracking = true
      startY = e.touches[0].clientY
      startT = e.timeStamp
      dy = 0
    }
    const onMove = (e: TouchEvent) => {
      if (!tracking) return
      dy = e.touches[0].clientY - startY
      if (dy <= 0) {
        // Moving up is scrolling, not closing.
        tracking = dy === 0
        set(0, false)
        return
      }
      e.preventDefault()
      set(dy, false)
    }
    const onEnd = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const fast = dy / Math.max(1, e.timeStamp - startT) > 0.5
      if (dy > panel.offsetHeight * 0.3 || (fast && dy > 40)) {
        set(0, false)
        onClose()
      } else set(0, true)
    }
    panel.addEventListener("touchstart", onStart, { passive: true })
    panel.addEventListener("touchmove", onMove, { passive: false })
    panel.addEventListener("touchend", onEnd)
    panel.addEventListener("touchcancel", onEnd)
    return () => {
      panel.removeEventListener("touchstart", onStart)
      panel.removeEventListener("touchmove", onMove)
      panel.removeEventListener("touchend", onEnd)
      panel.removeEventListener("touchcancel", onEnd)
    }
  }, [ref, onClose])
}

/**
 * The content of an intercepted route (`@modal/(.)orders/[id]/page.tsx`). Compose with the
 * `RoutedDialog*` parts; the same content also goes in `RoutedPage` for the full page.
 */
export function RoutedDialog({
  chrome = "default",
  presentation,
  children,
}: {
  /** Overrides the host's presentation for this route, e.g. `"dialog"` for a short action. */
  presentation?: RoutedPresentation
  /** `"none"`: the content brings its own top bar (a `MobileFlow`), and the frame draws no header. */
  chrome?: "default" | "none"
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { titleId, setPresentation } = React.useContext(FrameContext)
  React.useLayoutEffect(() => {
    if (!presentation) return
    setPresentation(presentation)
    return () => setPresentation(undefined)
  }, [presentation, setPresentation])
  // Focus: the first field of a form, else the title. The content may still be streaming (a skeleton
  // under Suspense), so wait for it, unless the user has already moved the focus inside.
  React.useEffect(() => {
    const root = ref.current
    if (!root) return
    const tryFocus = () => {
      if (root.contains(document.activeElement) && document.activeElement !== root) return true
      const field = root.querySelector<HTMLElement>(editable)
      const title = root.querySelector<HTMLElement>(`[id="${titleId}"], [data-slot='mobile-flow'] h1`)
      const target = field ?? title
      if (target && !field && !target.hasAttribute("tabindex")) target.tabIndex = -1
      target?.focus({ preventScroll: true })
      return !!target
    }
    if (tryFocus()) return
    const observer = new MutationObserver(() => {
      if (tryFocus()) observer.disconnect()
    })
    observer.observe(root, { childList: true, subtree: true })
    const stop = setTimeout(() => observer.disconnect(), 10_000)
    return () => {
      observer.disconnect()
      clearTimeout(stop)
    }
  }, [titleId])
  return (
    <div
      ref={ref}
      data-chrome={chrome}
      className={cn("flex min-h-0 flex-1 flex-col", chrome === "none" && "[&>[data-slot=mobile-flow]]:h-full")}
    >
      {children}
    </div>
  )
}

/** The full page at the same URL as the dialog (direct access, F5), with the same content. */
export function RoutedPage({
  backHref,
  backLabel,
  labels,
  className,
  children,
}: {
  /** Where ← goes when the Detalhe declares no trail: the list. */
  backHref: string
  /** Name of where ← goes ("Orders"), shown next to the arrow. */
  backLabel?: string
  /** Partial overrides, merged over `defaultRoutedDialogLabels`. */
  labels?: Partial<RoutedDialogLabels>
  className?: string
  children: React.ReactNode
}) {
  const t = React.useMemo(() => mergeLabels(defaultRoutedDialogLabels, labels), [labels])
  const titleId = React.useId()
  // Opened directly, the ← goes to the step the declared trail says comes before; else to the list.
  const trail = useBreadcrumbTrailValue()
  const parent = trail && trail.length > 1 ? trail[trail.length - 2] : undefined
  const toHref = parent?.href ?? backHref
  const toLabel = parent?.href ? parent.label : backLabel
  const frame = React.useMemo<Frame>(
    () => ({
      mode: "page",
      hosted: false,
      labels: t,
      titleId,
      origin: null,
      atOrigin: false,
      depth: 1,
      back: noop,
      close: noop,
      backHref: toHref,
      backLabel: toLabel,
      setDirty: noop,
      setPresentation: noop,
      registerTitle: noop,
    }),
    [t, titleId, toHref, toLabel],
  )
  return (
    <FrameContext.Provider value={frame}>
      <section
        aria-labelledby={titleId}
        data-slot="routed-page"
        className={cn("flex w-full flex-1 flex-col px-4 pt-4 md:px-6 md:pt-6", className)}
      >
        {children}
      </section>
    </FrameContext.Provider>
  )
}

/** The ← of a page: one step back, with the name of where it goes. */
function PageBack() {
  const { hosted, labels, back, backHref, backLabel, previous } = React.useContext(FrameContext)
  const href = hosted ? previous?.href : backHref
  const name = hosted ? previous?.label : backLabel
  if (!href) return null
  // The full page goes to the list with a normal navigation; a step inside the frame goes back in the history.
  const Anchor = hosted ? "a" : Link
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-2 self-start">
      <Anchor
        href={href}
        data-routed-back=""
        aria-label={name ? labels.backTo(name) : labels.back}
        onClick={(e) => {
          if (!hosted || e.defaultPrevented || !isPlainClick(e)) return
          // One step back in the history, as the browser's back does, instead of a new entry.
          e.preventDefault()
          back()
        }}
      >
        <ArrowLeft aria-hidden />
        {name}
      </Anchor>
    </Button>
  )
}

/**
 * Title block. In a dialog: ← after navigating inside, and ×. In a page: a single ← above, with the
 * name of where it goes, and no ×.
 */
export function RoutedDialogHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { mode, labels, depth, back, close } = React.useContext(FrameContext)
  if (mode === "page")
    return (
      <div
        data-slot="routed-dialog-header"
        className={cn("flex shrink-0 flex-col items-start gap-2 pb-4", className)}
        {...props}
      >
        <PageBack />
        <div className="flex min-w-0 flex-col gap-0.5 self-stretch">{children}</div>
      </div>
    )
  return (
    <div
      data-slot="routed-dialog-header"
      className={cn(
        "flex shrink-0 items-start gap-2 touch-none border-b p-4 pt-[calc(1rem+env(safe-area-inset-top))] md:touch-auto md:pt-4",
        className,
      )}
      {...props}
    >
      {depth > 1 ? (
        <Button variant="ghost" size="icon-sm" aria-label={labels.back} onClick={() => back()} className="-ml-1.5">
          <ArrowLeft aria-hidden />
        </Button>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</div>
      <Button variant="ghost" size="icon-sm" aria-label={labels.close} onClick={() => close()} className="-mr-1.5">
        <X aria-hidden />
      </Button>
    </div>
  )
}

export function RoutedDialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const { mode, titleId, registerTitle } = React.useContext(FrameContext)
  const pathname = usePathname()
  const ref = React.useRef<HTMLHeadingElement>(null)
  // The next step names its ← after this title.
  React.useLayoutEffect(() => {
    const text = ref.current?.textContent
    if (text) registerTitle(pathname, text)
  })
  const Heading = mode === "page" ? "h1" : "h2"
  return (
    <Heading
      ref={ref}
      id={titleId}
      tabIndex={-1}
      data-slot="routed-dialog-title"
      className={cn("text-lg font-semibold outline-none", mode === "page" && "text-xl", className)}
      {...props}
    />
  )
}

export function RoutedDialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="routed-dialog-description" className={cn("text-muted-foreground", className)} {...props} />
}

/**
 * The destaque of a Detalhe: the record's image, large. When the Detalhe was opened from a card, it is the
 * same object as the card's image: it flies from there on opening and lands back on the card on closing,
 * and is the only image that travels. Without an image it shows the initials of `name`. In the skeleton (no
 * `image` or `name` yet) it shows what the card showed.
 */
export function RoutedDialogHighlight({
  image: imageProp,
  name: nameProp,
  className,
  children,
}: {
  /** The record's image, as the card gets it from `getImage`; `null` shows the initials of `name`. */
  image?: { src: string; alt: string } | null
  /** Name of the record, for the initials. */
  name?: string
  className?: string
  /** Rendered over the image, e.g. an "Add photo" button. */
  children?: React.ReactNode
}) {
  const { origin, atOrigin, mode } = React.useContext(FrameContext)
  // The image is named for the transition only while the screen on show is the one the page opened at.
  const flying = !!origin && atOrigin && mode === "page"
  const remembered = flying && imageProp === undefined && nameProp === undefined ? recallRoutedImage(origin) : undefined
  const image = imageProp ?? remembered?.image ?? null
  const name = nameProp ?? remembered?.name ?? ""
  return (
    <div
      data-slot="routed-dialog-highlight"
      {...{ [routedImageAttribute]: "" }}
      data-initials={image || !name ? undefined : ""}
      style={
        flying
          ? ({ viewTransitionName: routedImageName(origin), viewTransitionClass: "routed-image" } as React.CSSProperties)
          : undefined
      }
      className={cn("relative aspect-[5/4] w-full overflow-hidden rounded-lg bg-muted", className)}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- the record's own image, any origin
        <img src={image.src} alt={image.alt} className="absolute inset-0 size-full object-cover" />
      ) : name ? (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center text-5xl font-semibold text-muted-foreground"
        >
          {initialsOf(name)}
        </span>
      ) : null}
      {children}
    </div>
  )
}

export function RoutedDialogBody({ className, ...props }: React.ComponentProps<"div">) {
  const { mode } = React.useContext(FrameContext)
  return (
    <div
      data-slot="routed-dialog-body"
      className={cn(
        "flex flex-col gap-4",
        mode === "dialog" ? "min-h-0 flex-1 overflow-y-auto overscroll-contain py-4" : "flex-1 py-2",
        className,
      )}
      {...props}
    />
  )
}

/** Actions row; fixed at the bottom of the dialog or the page, clear of the home indicator on the Celular. */
export function RoutedDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  const { mode } = React.useContext(FrameContext)
  return (
    <div
      data-slot="routed-dialog-footer"
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-background p-4",
        mode === "dialog"
          ? "pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-4"
          : "sticky bottom-0 -mx-4 mt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:-mx-6 md:px-6",
        className,
      )}
      {...props}
    />
  )
}
