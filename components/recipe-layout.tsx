"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { useLanguage } from "@/lib/i18n"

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

export function RecipeLoading() {
  const { t } = useLanguage()

  return (
    <RecipeLayout>
      <main className="flex flex-1 items-center justify-center px-4 py-8 text-center">
        <p role="status" className="flex items-center justify-center gap-2">
          {t("recipe.loading")}
          <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
        </p>
      </main>
    </RecipeLayout>
  )
}
