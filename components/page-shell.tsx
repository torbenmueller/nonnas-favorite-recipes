"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { Header } from "@/components/header"

export function PageShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const recipePage = pathname?.replace(/\/+$/, "") === "/recipe"

  return (
    <div className="flex h-[100dvh] flex-col overflow-clip print:block print:h-auto print:overflow-visible">
      <div className={recipePage ? "shrink-0 print:hidden" : "shrink-0"}><Header /></div>
      <div className="relative min-h-0 flex-1 print:static">{children}</div>
    </div>
  )
}
