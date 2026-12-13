"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"

export function RecipeLayout({ children }: { children: ReactNode }) {
  const router = useRouter()

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-orange-50 via-yellow-50 to-amber-50">
      <div className="sticky top-0 z-40 print:hidden"><Header /></div>
      {children}
      <div className="print:hidden [&>footer]:mt-0">
        <Footer onCategorySelect={(category) => router.push(`/?category=${encodeURIComponent(category)}`)} />
      </div>
    </div>
  )
}
