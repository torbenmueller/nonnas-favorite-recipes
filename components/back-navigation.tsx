import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"

export function BackNavigation({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-2 text-orange-700 underline">
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </button>
  )
}
