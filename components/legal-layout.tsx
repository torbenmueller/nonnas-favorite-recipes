"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { BackNavigation } from "@/components/back-navigation"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { scrollToTopOnNextNavigation } from "@/components/scroll-to-top-on-navigation"
import { useLanguage } from "@/lib/i18n"

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter()
  const { t } = useLanguage()

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-red-50 to-green-50">
      <Header />
      <main className="flex-1">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <BackNavigation onClick={() => {
            scrollToTopOnNextNavigation()
            router.back()
          }}>{t("legal.back")}</BackNavigation>
          <div className="bg-white rounded-lg shadow-md p-6 mt-6">
            <h1 className="text-3xl font-bold mb-6 text-gray-900">{title}</h1>
            <div className="prose prose-orange max-w-none">{children}</div>
          </div>
        </div>
      </main>
      <Footer onCategorySelect={() => {}} />
    </div>
  )
}
