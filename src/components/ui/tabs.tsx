"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list relative inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

type Marker = { left: number; top: number; width: number; height: number }

/**
 * The marker of the active tab: one element that slides from the old option to the new one, instead of
 * each tab drawing its own. It also tells the panel which side to enter from (`data-direction` on the tabs).
 */
function useTabsMarker(
  ref: React.RefObject<HTMLDivElement | null>,
  variant: "default" | "line"
) {
  const [marker, setMarker] = React.useState<Marker | null>(null)
  const [ready, setReady] = React.useState(false)
  const last = React.useRef<Marker | null>(null)
  React.useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const measure = () => {
      const tab = list.querySelector<HTMLElement>("[role=tab][data-state=active]")
      if (!tab) return setMarker(null)
      const vertical = list.parentElement?.getAttribute("data-orientation") === "vertical"
      let next: Marker = {
        left: tab.offsetLeft,
        top: tab.offsetTop,
        width: tab.offsetWidth,
        height: tab.offsetHeight,
      }
      // The line marker is a bar beside the tab, as the tab itself draws it without JS.
      if (variant === "line")
        next = vertical
          ? { ...next, left: next.left + next.width + 2, width: 2 }
          : {
              ...next,
              // Over the bottom border of a list that has one; below the tab otherwise.
              top: next.top + next.height + (parseFloat(getComputedStyle(list).borderBottomWidth) > 0 ? -2 : 3),
              height: 2,
            }
      const before = last.current
      if (before && (before.left !== next.left || before.top !== next.top)) {
        const forward = vertical ? next.top > before.top : next.left > before.left
        // The tabs root, whatever block wraps it (it may bring its own data-slot).
        list.parentElement?.setAttribute("data-direction", forward ? "forward" : "back")
      }
      last.current = next
      setMarker((m) =>
        m && m.left === next.left && m.top === next.top && m.width === next.width && m.height === next.height
          ? m
          : next
      )
    }
    measure()
    const mutations = new MutationObserver(measure)
    mutations.observe(list, { attributes: true, attributeFilter: ["data-state"], subtree: true })
    const sizes = new ResizeObserver(measure)
    sizes.observe(list)
    // The first place is taken, not travelled to.
    const frame = requestAnimationFrame(() => setReady(true))
    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      sizes.disconnect()
    }
  }, [ref, variant])
  return { marker, ready }
}

function TabsList({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { marker, ready } = useTabsMarker(ref, variant ?? "default")
  return (
    <TabsPrimitive.List
      ref={ref}
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    >
      {marker ? (
        <span
          aria-hidden
          data-slot="tabs-indicator"
          className={cn(
            "pointer-events-none absolute z-0",
            variant === "line"
              ? "bg-foreground"
              : "rounded-md bg-background shadow-sm dark:border dark:border-input dark:bg-input/30",
            ready &&
              "transition-[left,top,width,height] duration-[280ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none motion-reduce:duration-0"
          )}
          style={marker}
        />
      ) : null}
      {children}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 dark:text-muted-foreground dark:hover:text-foreground z-10 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent",
        // The marker (`tabs-indicator`) draws the active option; the tab only changes its text.
        "data-active:text-foreground dark:data-active:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "flex-1 text-sm outline-none",
        // The panel enters from the side of the option chosen; reduced motion keeps only the fade.
        "group-data-[direction=forward]/tabs:animate-in group-data-[direction=forward]/tabs:fade-in group-data-[direction=forward]/tabs:duration-[280ms] motion-safe:group-data-[direction=forward]/tabs:slide-in-from-right-4",
        "group-data-[direction=back]/tabs:animate-in group-data-[direction=back]/tabs:fade-in group-data-[direction=back]/tabs:duration-[280ms] motion-safe:group-data-[direction=back]/tabs:slide-in-from-left-4",
        className
      )}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
