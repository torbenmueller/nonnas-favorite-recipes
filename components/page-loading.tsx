"use client"

import { LoaderCircle } from "lucide-react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import type { LoadingPage } from "@/components/navigation-loading"
import { RecipeLayout } from "@/components/recipe-layout"
import { useLanguage } from "@/lib/i18n"

export function PageLoading({ variant }: { variant: LoadingPage }) {
  const { t } = useLanguage()
  const status = (
    <main className="flex flex-1 items-center justify-center px-4 py-8 text-center">
      <p role="status" className="flex items-center justify-center gap-2">
        {t(variant === "recipe" ? "recipe.loading" : "legal.loading")}
        <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin motion-reduce:animate-none" />
      </p>
    </main>
  )

  if (variant === "recipe") {
    return <RecipeLayout>{status}</RecipeLayout>
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-red-50 to-green-50">
      <Header />
      {status}
      <div className="[&>footer]:mt-0"><Footer onCategorySelect={() => {}} /></div>
    </div>
  )
}
