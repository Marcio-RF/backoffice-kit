import { AlertTriangle, CreditCard, MessageSquare, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import {
  RecordAttention,
  RecordAttentionList,
  RecordAttentionRow,
  RecordHero,
  RecordHeroActions,
  RecordHeroBody,
  RecordHeroNote,
  RecordSummary,
  RecordSummaryTile,
  RecordTabs,
  RecordTabsContent,
  RecordTabsList,
  RecordTabsTrigger,
  RecordTimeline,
  RecordTimelineMonth,
  recordHeroImageClass,
  recordHeroNameClass,
} from "@/components/record-sheet/record-sheet"
import {
  RoutedDialogBody,
  RoutedDialogFooter,
  RoutedDialogHeader,
  RoutedDialogHighlight,
  RoutedDialogTitle,
} from "@/components/routed-dialog/routed-dialog"
import { readableColumn } from "@/components/shell/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Skeleton } from "@/components/ui/skeleton"
import { getCustomerRecord, type TimelineEvent } from "@/lib/data/customer-record"
import { referenceDate } from "@/lib/data/customers"
import { currency, statusMeta } from "@/lib/data/orders"
import { mergeLabels } from "@/lib/labels"
import { cn } from "@/lib/utils"

import { AddPhotoButton, FooterActions, HeroActions, RowAction } from "./customer-actions"

/** The visible texts of the Ficha, replaceable by the project. */
export type CustomerDetailLabels = {
  customerSince: (since: string) => string
  addPhoto: string
  copyEmail: string
  addNote: string
  footerEmail: string
  footerEdit: string
  footerNewOrder: string
  now: string
  next: string
  tabs: { timeline: string; items: string; purchases: string; payments: string; orders: string; messages: string; profile: string }
}

export const defaultCustomerDetailLabels: CustomerDetailLabels = {
  customerSince: (since) => `Customer since ${since}`,
  addPhoto: "Add photo",
  copyEmail: "Copy email",
  addNote: "Add note",
  footerEmail: "Email",
  footerEdit: "Edit",
  footerNewOrder: "New order",
  now: "Now",
  next: "Next",
  tabs: {
    timeline: "Timeline",
    items: "Items",
    purchases: "Purchases",
    payments: "Payments",
    orders: "Orders",
    messages: "Messages",
    profile: "Profile",
  },
}

const monthLong = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" })
const longDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
const dayMs = 24 * 3600 * 1000

const kindIcon = { order: ShoppingBag, payment: CreditCard, message: MessageSquare } as const

function groupByMonth(events: TimelineEvent[]) {
  const groups = new Map<string, TimelineEvent[]>()
  for (const e of events) {
    const label = monthLong.format(new Date(e.at))
    groups.set(label, [...(groups.get(label) ?? []), e])
  }
  return [...groups]
}

/** The Ficha de registo of a customer: the same content in the Dialog roteado and on the full page. */
export async function CustomerDetail({
  params,
  labels,
}: {
  params: Promise<{ id: string }>
  labels?: Partial<CustomerDetailLabels>
}) {
  const t = mergeLabels(defaultCustomerDetailLabels, labels)
  const { id } = await params
  const record = getCustomerRecord(decodeURIComponent(id))
  if (!record) notFound()
  const { customer, orders, items, installments, messages, events } = record

  const overdue = installments.filter((i) => i.state === "overdue")
  const upcoming = installments.filter((i) => i.state === "upcoming").slice(0, 3)
  const pending = orders.filter((o) => o.status === "pending")
  const inProgress = orders.filter((o) => o.status === "in_progress" || o.status === "confirmed").slice(0, 2)
  const toSettle = installments.filter((i) => i.state !== "paid").reduce((sum, i) => sum + i.amount, 0)
  const lastOrder = orders[0]
  const hasNow = overdue.length > 0 || pending.length > 0
  const hasNext = upcoming.length > 0 || inProgress.length > 0
  const inactive = referenceDate - new Date(customer.lastOrderAt).getTime() > 30 * dayMs

  return (
    <>
      <RoutedDialogHeader>
        <RecordHero>
          <RoutedDialogHighlight
            image={customer.photo ? { src: customer.photo, alt: `Photo of ${customer.name}` } : null}
            name={customer.name}
            className={recordHeroImageClass}
          >
            {customer.photo ? null : <AddPhotoButton label={t.addPhoto} />}
          </RoutedDialogHighlight>
          <RecordHeroBody>
            <RoutedDialogTitle className={recordHeroNameClass}>{customer.name}</RoutedDialogTitle>
            <div className="flex flex-wrap items-center gap-2">
              {customer.isNew ? <StatusBadge tone="info">New</StatusBadge> : null}
              {inactive ? <StatusBadge tone="warning">Inactive</StatusBadge> : <StatusBadge tone="success">Active</StatusBadge>}
              {customer.pending >= 3 ? <StatusBadge tone="warning">{customer.pending} pending</StatusBadge> : null}
              {customer.incomplete ? <StatusBadge tone="neutral">Incomplete profile</StatusBadge> : null}
            </div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <a href={`mailto:${customer.email}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline md:min-h-0">
                {customer.email}
              </a>
              <a href={`tel:${record.phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center tabular-nums underline-offset-4 hover:underline md:min-h-0">
                {record.phone}
              </a>
            </p>
            <p className="text-muted-foreground">{t.customerSince(record.since)}</p>
            <RecordHeroNote>{record.note}</RecordHeroNote>
            <RecordHeroActions>
              <HeroActions email={customer.email} labels={{ copyEmail: t.copyEmail, addNote: t.addNote }} />
            </RecordHeroActions>
          </RecordHeroBody>
        </RecordHero>
      </RoutedDialogHeader>

      <RoutedDialogBody className="gap-6">
        <div className="flex flex-col gap-6">
          {hasNow || hasNext ? (
            <RecordAttention className="order-first md:order-2">
              {hasNow ? (
                <RecordAttentionList kind="now" title={t.now}>
                  {overdue.map((i) => (
                    <RecordAttentionRow
                      key={i.id}
                      title={`${currency.format(i.amount)} overdue`}
                      detail={`Instalment ${i.number} of 3, due ${shortDate.format(new Date(i.dueAt))}`}
                      action={<RowAction href={`/orders/${i.orderId}?from=customer`}>Collect</RowAction>}
                    />
                  ))}
                  {pending.map((o) => (
                    <RecordAttentionRow
                      key={o.id}
                      title={`${o.id} is pending`}
                      detail={`${currency.format(o.amount)}, placed ${shortDate.format(new Date(o.createdAt))}`}
                      action={<RowAction href={`/orders/${o.id}?from=customer`}>Review</RowAction>}
                    />
                  ))}
                </RecordAttentionList>
              ) : null}
              {hasNext ? (
                <RecordAttentionList kind="next" title={t.next}>
                  {upcoming.map((i) => (
                    <RecordAttentionRow
                      key={i.id}
                      title={`${currency.format(i.amount)} due ${shortDate.format(new Date(i.dueAt))}`}
                      detail={`Instalment ${i.number} of 3, ${i.orderId}`}
                    />
                  ))}
                  {inProgress.map((o) => (
                    <RecordAttentionRow
                      key={o.id}
                      title={`${o.id} is ${statusMeta[o.status].label.toLowerCase()}`}
                      detail={currency.format(o.amount)}
                      action={<RowAction href={`/orders/${o.id}?from=customer`}>Open</RowAction>}
                    />
                  ))}
                </RecordAttentionList>
              ) : null}
            </RecordAttention>
          ) : null}

          <RecordSummary className="md:order-1">
            <RecordSummaryTile
              title="Purchases"
              value={currency.format(customer.spent)}
              context={`${customer.orders} orders, last on ${shortDate.format(new Date(lastOrder.createdAt))}`}
            />
            <RecordSummaryTile
              title="Taste"
              value={`Mostly ${record.channels[0].channel}`}
              context={[...new Set(items.slice(0, 6).map((i) => i.name))].slice(0, 2).join(", ") || "No items yet"}
            >
              <div aria-hidden className="mt-1 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
                {record.channels.map((c, i) => (
                  <span key={c.channel} className={i === 0 ? "bg-primary" : "bg-primary/40"} style={{ width: `${c.share * 100}%` }} />
                ))}
              </div>
            </RecordSummaryTile>
            <RecordSummaryTile
              title="Dates"
              value={`Since ${record.since}`}
              context={`Birthday ${record.birthday}`}
            />
            <RecordSummaryTile
              title="Credit"
              value={toSettle > 0 ? currency.format(toSettle) : "All settled"}
              tone={overdue.length ? "warning" : undefined}
              context={
                overdue.length ? (
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle aria-hidden className="size-4" />
                    {overdue.length} overdue
                  </span>
                ) : toSettle > 0 ? (
                  "Nothing overdue"
                ) : (
                  "No open instalments"
                )
              }
            />
          </RecordSummary>
        </div>

        <RecordTabs defaultValue="timeline">
          <RecordTabsList aria-label="Customer record">
            {(Object.keys(t.tabs) as (keyof typeof t.tabs)[]).map((key) => (
              <RecordTabsTrigger key={key} value={key}>
                {t.tabs[key]}
              </RecordTabsTrigger>
            ))}
          </RecordTabsList>

          <RecordTabsContent value="timeline">
            <RecordTimeline>
              {groupByMonth(events).map(([label, group]) => (
                <RecordTimelineMonth key={label} label={label}>
                  {group.map((e) => {
                    const Icon = kindIcon[e.kind]
                    return (
                      <li key={e.id} data-slot="timeline-row" className="relative">
                        <Link
                          href={e.href}
                          className="flex min-h-11 items-center gap-3 px-3 py-2 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                          <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="font-medium">{e.title}</span>
                            <span className="truncate text-sm text-muted-foreground">{e.detail}</span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end text-sm tabular-nums">
                            {e.amount !== undefined ? <span>{currency.format(e.amount)}</span> : null}
                            <time dateTime={e.at} className="text-muted-foreground">
                              {shortDate.format(new Date(e.at))}
                            </time>
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </RecordTimelineMonth>
              ))}
            </RecordTimeline>
          </RecordTabsContent>

          <RecordTabsContent value="items">
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 min-[1400px]:grid-cols-4">
              {items.slice(0, 12).map((item) => (
                <li key={item.id} className="flex flex-col gap-2 rounded-xl border p-3">
                  <div aria-hidden className="flex aspect-[4/3] items-center justify-center rounded-lg bg-muted text-4xl font-semibold text-muted-foreground">
                    {item.name[0]}
                  </div>
                  <p className="font-medium">{item.name}</p>
                  <p className="flex items-center justify-between gap-2 text-sm text-muted-foreground tabular-nums">
                    <span>{currency.format(item.price)}</span>
                    <Link href={`/orders/${item.orderId}?from=customer`} className="underline-offset-4 hover:underline">
                      {item.orderId}
                    </Link>
                  </p>
                  {item.offerAgain ? <StatusBadge tone="info" className="self-start">Offer again</StatusBadge> : null}
                </li>
              ))}
            </ul>
          </RecordTabsContent>

          <RecordTabsContent value="purchases">
            <ul className="grid gap-3 lg:grid-cols-2">
              {orders
                .filter((o) => o.status !== "cancelled")
                .slice(0, 8)
                .map((o) => (
                  <li key={o.id} className="flex flex-col gap-2 rounded-xl border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`/orders/${o.id}?from=customer`} className="font-mono text-sm font-medium underline-offset-4 hover:underline">
                        {o.id}
                      </Link>
                      <span className="tabular-nums">{currency.format(o.amount)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {longDate.format(new Date(o.createdAt))} · {items.filter((i) => i.orderId === o.id).length} items
                    </p>
                    <p className="text-sm">
                      {items
                        .filter((i) => i.orderId === o.id)
                        .map((i) => i.name)
                        .join(", ")}
                    </p>
                  </li>
                ))}
            </ul>
          </RecordTabsContent>

          <RecordTabsContent value="payments">
            {installments.length ? (
              <ul className="flex flex-col divide-y rounded-xl border">
                {installments.map((i) => (
                  <li key={i.id} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2">
                    <span className="flex flex-col">
                      <span className="font-medium tabular-nums">{currency.format(i.amount)}</span>
                      <span className="text-sm text-muted-foreground tabular-nums">
                        Instalment {i.number} of 3, {i.orderId}, due {longDate.format(new Date(i.dueAt))}
                      </span>
                    </span>
                    <StatusBadge tone={i.state === "paid" ? "success" : i.state === "overdue" ? "warning" : "neutral"}>
                      {i.state === "paid" ? "Paid" : i.state === "overdue" ? "Overdue" : "Upcoming"}
                    </StatusBadge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No instalments.</p>
            )}
          </RecordTabsContent>

          <RecordTabsContent value="orders">
            <ul className="flex flex-col divide-y rounded-xl border">
              {orders.map((o) => {
                const m = statusMeta[o.status]
                return (
                  <li key={o.id}>
                    <Link
                      href={`/orders/${o.id}?from=customer`}
                      className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="font-mono text-xs font-medium">{o.id}</span>
                        <span className="text-sm text-muted-foreground">{longDate.format(new Date(o.createdAt))}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-3">
                        <StatusBadge tone={m.tone}>{m.label}</StatusBadge>
                        <span className="tabular-nums">{currency.format(o.amount)}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </RecordTabsContent>

          <RecordTabsContent value="messages">
            <ul className={cn(readableColumn, "flex flex-col gap-2")}>
              {messages.map((m) => (
                <li key={m.id} className="flex flex-col gap-1 rounded-xl border p-3">
                  <p className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                    <span>{m.from === "customer" ? customer.name : "Store"}</span>
                    <time dateTime={m.at} className="tabular-nums">
                      {longDate.format(new Date(m.at))}
                    </time>
                  </p>
                  <p>{m.text}</p>
                </li>
              ))}
            </ul>
          </RecordTabsContent>

          <RecordTabsContent value="profile">
            <dl className="mx-auto grid max-w-[960px] grid-cols-[8rem_1fr] items-baseline gap-x-4 gap-y-3">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="truncate">{customer.email}</dd>
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="tabular-nums">{record.phone}</dd>
              <dt className="text-muted-foreground">Birthday</dt>
              <dd>{record.birthday}</dd>
              <dt className="text-muted-foreground">Channels</dt>
              <dd>{record.channels.map((c) => c.channel).join(", ")}</dd>
              <dt className="text-muted-foreground">History</dt>
              <dd>Profile created {record.since}</dd>
            </dl>
          </RecordTabsContent>
        </RecordTabs>
      </RoutedDialogBody>

      <RoutedDialogFooter>
        <FooterActions
          email={customer.email}
          labels={{ email: t.footerEmail, edit: t.footerEdit, newOrder: t.footerNewOrder }}
        />
      </RoutedDialogFooter>
    </>
  )
}

export function CustomerDetailSkeleton() {
  return (
    <RoutedDialogHeader>
      <div className="flex flex-col gap-4 md:flex-row md:gap-6">
        {/* The destaque is already there, with the card's image, for it to fly to. */}
        <RoutedDialogHighlight className={recordHeroImageClass} />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-full max-w-prose" />
        </div>
      </div>
    </RoutedDialogHeader>
  )
}
