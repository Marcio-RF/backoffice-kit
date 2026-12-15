"use client"

import type * as React from "react"

import { useRoutedImageFlight } from "@/components/routed-dialog/routed-dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

/**
 * Pieces of the Ficha de registo (docs/padroes/ficha-de-registo.md): destaque, quadros de resumo,
 * Agora / A seguir, Linha do tempo and the sticky tabs. The content comes from the caller.
 */

/** The destaque: photo, name, signals, contact, note and up to three secondary actions. Put it in the page header. */
export function RecordHero({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="record-hero"
      className={cn("flex flex-col gap-4 md:flex-row md:items-start md:gap-6", className)}
      {...props}
    />
  )
}

/**
 * The big image of the destaque: 248px square on the desktop, a wide 4:3 strip on the Celular.
 * `data-record-id` and the slot are the hook for the card→page image flight.
 */
export function RecordHeroImage({
  recordId,
  src,
  alt,
  initials,
  children,
  className,
}: {
  recordId: string
  src: string | null
  alt: string
  initials: string
  /** Rendered over the image: "Add photo" when there is none. */
  children?: React.ReactNode
  className?: string
}) {
  const flight = useRoutedImageFlight()
  return (
    <div
      data-slot="record-hero-image"
      style={flight.style}
      data-record-id={recordId}
      data-initials={src ? undefined : ""}
      className={cn(
        "relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-muted md:aspect-square md:w-[248px]",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- the record's own image, any origin
        <img src={src} alt={alt} className="absolute inset-0 size-full object-cover" />
      ) : (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center text-6xl font-semibold text-muted-foreground"
        >
          {initials}
        </span>
      )}
      {children}
    </div>
  )
}

export function RecordHeroBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 flex-1 flex-col gap-3", className)} {...props} />
}

/** The name of the destaque: use it as the className of `RoutedDialogTitle`. */
export const recordHeroNameClass = "text-3xl leading-tight font-semibold md:text-[44px]"

export function RecordHeroNote({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="record-hero-note" className={cn("max-w-prose text-pretty", className)} {...props} />
}

export function RecordHeroActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="record-hero-actions" className={cn("flex flex-wrap gap-2", className)} {...props} />
}

/** The strip of 3 or 4 summary tiles: 4 on the desktop, 2 on the tablet, 1 on the Celular. */
export function RecordSummary({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="record-summary"
      className={cn("grid gap-3 md:grid-cols-2 lg:grid-cols-4", className)}
      {...props}
    />
  )
}

export function RecordSummaryTile({
  title,
  value,
  context,
  tone,
  children,
}: {
  title: string
  /** The number or short phrase. */
  value: React.ReactNode
  /** What explains it. */
  context: React.ReactNode
  tone?: "warning"
  children?: React.ReactNode
}) {
  return (
    <section data-slot="record-summary-tile" className="flex flex-col gap-1 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      <p
        data-slot="record-summary-value"
        className={cn("text-2xl font-semibold tabular-nums", tone === "warning" && "text-warning")}
      >
        {value}
      </p>
      <p
        data-slot="record-summary-context"
        className={cn("text-sm text-muted-foreground tabular-nums", tone === "warning" && "text-warning")}
      >
        {context}
      </p>
      {children}
    </section>
  )
}

/** "Now" and "Next", side by side: each only when it has something. On the Celular they come before the tiles. */
export function RecordAttention({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="record-attention"
      className={cn("grid gap-3 md:grid-cols-2", className)}
      {...props}
    />
  )
}

export function RecordAttentionList({
  slot,
  title,
  children,
}: {
  slot: "record-now" | "record-next"
  title: string
  children: React.ReactNode
}) {
  return (
    <section data-slot={slot} className="flex flex-col gap-2 rounded-xl border p-4">
      <h2 className="font-medium">{title}</h2>
      <ul className="flex flex-col divide-y">{children}</ul>
    </section>
  )
}

export function RecordAttentionRow({
  title,
  detail,
  action,
}: {
  title: React.ReactNode
  detail: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{title}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{detail}</span>
      </span>
      {action}
    </li>
  )
}

/** The tabs, stuck under the shell header on scroll. On the Celular they are a grid of 4 columns. */
export function RecordTabs({ defaultValue, className, ...props }: React.ComponentProps<typeof Tabs>) {
  return <Tabs data-slot="record-tabs" defaultValue={defaultValue} className={cn("gap-4", className)} {...props} />
}

export function RecordTabsList({ className, ...props }: React.ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      variant="line"
      className={cn(
        // top-12: right under the 48px header of the shell.
        "sticky top-12 z-[5] -mx-4 group-data-horizontal/tabs:h-auto w-[calc(100%+2rem)] justify-start gap-0 rounded-none border-b bg-background p-0 px-4 md:-mx-6 md:flex md:w-[calc(100%+3rem)] md:px-6",
        "grid grid-cols-4",
        className,
      )}
      {...props}
    />
  )
}

export function RecordTabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      className={cn(
        "h-11 rounded-none px-1 text-xs after:bottom-0! md:h-12 md:flex-none md:px-4 md:text-sm",
        className,
      )}
      {...props}
    />
  )
}

export function RecordTabsContent({ className, ...props }: React.ComponentProps<typeof TabsContent>) {
  // A tall minimum, so switching to a short tab does not pull the page up: the scroll stays.
  return <TabsContent className={cn("min-h-[70dvh]", className)} {...props} />
}

/** The log: one row per event, grouped by month, in a readable column. */
export function RecordTimeline({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="timeline"
      className={cn("mx-auto flex w-full max-w-[1120px] flex-col gap-6", className)}
      {...props}
    />
  )
}

export function RecordTimelineMonth({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">{label}</h3>
      <ol className="flex flex-col divide-y rounded-xl border">{children}</ol>
    </section>
  )
}
