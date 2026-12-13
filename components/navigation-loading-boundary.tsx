"use client"

import type { ReactNode } from "react"
import { useNavigationLoading } from "@/components/navigation-loading"
import { PageLoading } from "@/components/page-loading"

export function NavigationLoadingBoundary({ children }: { children: ReactNode }) {
  const { isPending, loadingPage } = useNavigationLoading()

  return (
    <>
      {children}
      {isPending && loadingPage && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <PageLoading variant={loadingPage} />
        </div>
      )}
    </>
  )
}
