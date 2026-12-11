"use client"

import { Badge } from "@/components/ui/badge"
import { translateDifficulty, useLanguage } from "@/lib/i18n"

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
  className,
}: {
  category: string
  difficulty: string
  className: string
}) {
  const { t } = useLanguage()

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <Badge variant="outline" className="text-sm border-gray-800 bg-gray-200 text-gray-800">
        {category}
      </Badge>
      <Badge variant="outline" className={`text-sm ${getDifficultyColor(difficulty)}`}>
        {translateDifficulty(difficulty, t)}
      </Badge>
    </div>
  )
}
