"use client"

import type { ReactNode } from "react"
import { useNavigationLoading } from "@/components/navigation-loading"
import { PageLoading } from "@/components/page-loading"
import { useLanguage } from "@/lib/i18n"

export function NavigationLoadingBoundary({ children }: { children: ReactNode }) {
  const { isPending, loadingPage } = useNavigationLoading()
  const { t } = useLanguage()

  return (
    <>
      <div data-page-scroll aria-label={t("layout.content")} tabIndex={0} className="h-full overflow-y-auto print:h-auto print:overflow-visible">
        {children}
      </div>
      {isPending && loadingPage && (
        <div className="absolute inset-0 z-50 overflow-y-auto">
          <PageLoading variant={loadingPage} />
        </div>
      )}
    </>
  )
}
