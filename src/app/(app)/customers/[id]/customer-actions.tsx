"use client"

import { Camera, Mail, Plus } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/** The example has no customer form: "Edit" says so. A real project links to its edit route. */
const notInExample = () => toast.info("Editing customers is not part of this example")

export function AddPhotoButton({ label }: { label: string }) {
  return (
    <Button variant="secondary" size="sm" className="absolute inset-x-3 bottom-3" onClick={notInExample}>
      <Camera aria-hidden />
      {label}
    </Button>
  )
}

/** Up to three secondary actions in the destaque. */
export function HeroActions({ email, labels }: { email: string; labels: { copyEmail: string; addNote: string } }) {
  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          navigator.clipboard?.writeText(email)
          toast.success(`${email} copied`)
        }}
      >
        {labels.copyEmail}
      </Button>
      <Button variant="outline" onClick={() => toast.info("Notes are not part of this example")}>
        {labels.addNote}
      </Button>
    </>
  )
}

/** The everyday actions, in the fixed footer. */
export function FooterActions({ email, labels }: { email: string; labels: { email: string; edit: string; newOrder: string } }) {
  return (
    <>
      <Button variant="outline" asChild>
        <a href={`mailto:${email}`}>
          <Mail aria-hidden />
          {labels.email}
        </a>
      </Button>
      <Button variant="outline" onClick={notInExample}>
        {labels.edit}
      </Button>
      <Button asChild>
        <Link href="/orders/new">
          <Plus aria-hidden />
          {labels.newOrder}
        </Link>
      </Button>
    </>
  )
}

/** Button of a row of "Now": goes to the order that needs the attention. */
export function RowAction({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button asChild variant="outline" size="sm" className="shrink-0">
      <Link href={href}>{children}</Link>
    </Button>
  )
}
