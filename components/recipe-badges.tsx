"use client"

import { Badge } from "@/components/ui/badge"
import { translateDifficulty, useLanguage } from "@/lib/i18n"
import { Clock } from "lucide-react"

function getDifficultyColor(difficulty: string) {
  switch (difficulty) {
    case "Easy":
      return "bg-emerald-100 text-emerald-800 border-emerald-800"
    case "Medium":
      return "bg-amber-100 text-amber-800 border-amber-800"
    case "Hard":
      return "bg-red-100 text-red-800 border-red-800"
    default:
      return "bg-gray-100 text-gray-800 border-gray-800"
  }
}

export function RecipeBadges({
  category,
  difficulty,
  cookTime,
  className,
}: {
  category: string
  difficulty: string
  cookTime: number
  className: string
}) {
  const { t } = useLanguage()

  return (
    <div className={`flex flex-wrap items-center gap-2 sm:gap-3 ${className}`}>
      <Badge variant="outline" className="text-xs sm:text-sm border-gray-800 bg-gray-200 text-gray-800">
        {category}
      </Badge>
      <Badge variant="outline" className={`text-xs sm:text-sm ${getDifficultyColor(difficulty)}`}>
        {translateDifficulty(difficulty, t)}
      </Badge>
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs sm:text-sm text-gray-700">
        <Clock aria-hidden="true" className="h-4 w-4" />
        {cookTime} {t("recipe.minutes")}
      </span>
    </div>
  )
}
