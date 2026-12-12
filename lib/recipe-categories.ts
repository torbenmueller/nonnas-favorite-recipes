import type { Language } from "@/lib/i18n"

export const recipeCategories = [
  { value: "Pasta", label: "footer.pastaRecipes", names: { en: "Pasta", de: "Pasta", it: "Pasta" } },
  { value: "Risotto", label: "footer.risottoRecipes", names: { en: "Risotto", de: "Risotto", it: "Risotto" } },
  { value: "Antipasti", label: "footer.antipastiRecipes", names: { en: "Antipasti", de: "Antipasti", it: "Antipasti" } },
  { value: "Soups", label: "footer.soups", names: { en: "Soups", de: "Suppen", it: "Zuppe" } },
  { value: "Desserts", label: "footer.desserts", names: { en: "Desserts", de: "Desserts", it: "Dolci" } },
] as const satisfies readonly {
  value: string
  label: string
  names: Record<Language, string>
}[]
