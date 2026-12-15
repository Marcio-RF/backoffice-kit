import { cn } from "@/lib/utils"

export type Tone = "neutral" | "info" | "warning" | "success" | "danger"

const tones: Record<Tone, string> = {
  neutral: "bg-muted text-foreground [--dot:var(--muted-foreground)]",
  info: "bg-info/10 text-foreground [--dot:var(--info)]",
  warning: "bg-warning/10 text-foreground [--dot:var(--warning)]",
  success: "bg-success/10 text-foreground [--dot:var(--success)]",
  danger: "bg-destructive/10 text-foreground [--dot:var(--destructive)]",
}

/**
 * Status pill: tint + dot + text, so meaning never depends on colour alone.
 * The text stays `foreground` on every tone: the state colour on its own 10% tint
 * falls below AA (4.5:1) in light mode.
 */
export function StatusBadge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      data-slot="status-badge"
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-(--dot)" />
      {children}
    </span>
  )
}
