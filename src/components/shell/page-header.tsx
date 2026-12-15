import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/** The readable column: centred, up to ~1.120px. For lists meant to be read (logs, timelines) and `PageContainer width="readable"`. */
export const readableColumn = "mx-auto w-full max-w-[1120px]"

/**
 * The page's content area. `"full"` (default) uses the whole workspace beside the sidebar
 * (ADR 0003); `"readable"` keeps a centred column of up to ~1.120px, for reading lists
 * such as logs and timelines.
 */
export function PageContainer({
  children,
  className,
  width = "full",
}: {
  children: React.ReactNode
  className?: string
  width?: "full" | "readable"
}) {
  return (
    <div
      data-slot="page-container"
      data-width={width}
      className={cn(
        "flex w-full flex-1 flex-col gap-6 p-4 md:p-6",
        width === "readable" && readableColumn,
        className,
      )}
    >
      {children}
    </div>
  )
}
