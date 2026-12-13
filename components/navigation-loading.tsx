"use client"

import { createContext, useContext, useState, useTransition, type ReactNode } from "react"
import { useRouter } from "next/navigation"

export type LoadingPage = "recipe" | "legal"

interface NavigationLoadingContextValue {
  isPending: boolean
  loadingPage: LoadingPage | null
  navigate: (href: string, page: LoadingPage) => void
}

const NavigationLoadingContext = createContext<NavigationLoadingContextValue | null>(null)

export function NavigationLoadingProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [loadingPage, setLoadingPage] = useState<LoadingPage | null>(null)
  const [isPending, startTransition] = useTransition()

  const navigate = (href: string, page: LoadingPage) => {
    setLoadingPage(page)
    startTransition(() => router.push(href))
  }

  return (
    <NavigationLoadingContext.Provider value={{ isPending, loadingPage, navigate }}>
      {children}
    </NavigationLoadingContext.Provider>
  )
}

export function useNavigationLoading() {
  const context = useContext(NavigationLoadingContext)
  if (!context) {
    throw new Error("useNavigationLoading must be used within a NavigationLoadingProvider")
  }
  return context
}
