import { AppSidebar } from "@/components/shell/app-sidebar"
import { SiteHeader } from "@/components/shell/site-header"
import { SkipLink } from "@/components/shell/skip-link"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

// The shell stays static (prerendered). Reading the sidebar cookie here would make every
// route dynamic under cacheComponents, so the sidebar always starts open.
// `modal` is the `@modal` slot of @backoffice/routed-dialog, where intercepted routes open as a
// Dialog roteado: a page in the work area (the list in #main stays mounted, hidden) or a dialog.
// Without that block there is no slot, and nothing renders there.
export default function AppLayout(props: LayoutProps<"/">) {
  const { children, modal } = props as LayoutProps<"/"> & { modal?: React.ReactNode }
  return (
    <SidebarProvider>
      <SkipLink />
      <AppSidebar variant="inset" collapsible="icon" />
      <SidebarInset>
        <SiteHeader />
        <div id="main" className="flex flex-1 flex-col">
          {children}
        </div>
        {/* Inside the inset, under the header: the page presentation shows here, over the hidden #main. */}
        {modal}
      </SidebarInset>
    </SidebarProvider>
  )
}
