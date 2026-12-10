"use client"

import { useState, useEffect, useRef, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Clock, Dices, Search, Send, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Footer } from "@/components/footer"
import { Header } from '@/components/header'
import Image from "next/image"

import { CardImage } from "@/components/ui/card-image"
import { RecipeLoading } from "@/components/recipe-layout"
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { getRecipeTranslation, getRecipes, type Recipe } from "@/lib/recipes"
import { useLanguage } from "@/lib/i18n"

export default function HomePage() {
  const { language, t } = useLanguage()
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [searchQuery, setSearchQuery] = useState("")
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [page, setPage] = useState(1)
  const [openingRecipe, startOpeningRecipe] = useTransition()
  const recipeGridRef = useRef<HTMLDivElement>(null)
  const itemsPerPage = 12
  const categories = ["All", ...new Set(recipes.map((recipe) => recipe.category))]

  useEffect(() => {
    let active = true
    const category = new URLSearchParams(window.location.search).get("category")
    if (category) setSelectedCategory(category)
    getRecipes().then((items) => {
      if (active) setRecipes(items)
    }).catch((err) => {
      console.error("Could not load recipes:", err)
      if (active) setError(true)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    setPage(1)
  }, [language])

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category)
    setPage(1)
  }

  // Filter recipes based on category and search
  const filteredRecipes = recipes.filter((recipe: Recipe) => {
    const matchesCategory = selectedCategory === "All" || recipe.category === selectedCategory
    const matchesSearch = getRecipeTranslation(recipe, language).title.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const totalPages = Math.ceil(filteredRecipes.length / itemsPerPage)
  const currentPage = Math.min(page, Math.max(totalPages, 1))
  const paginatedRecipes = filteredRecipes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )
  const firstPageNumber = Math.max(1, Math.min(currentPage - 2, totalPages - 4))
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstPageNumber + index
  )

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    recipeGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const getDifficultyColor = (difficulty: string) => {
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

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case "Easy":
        return t("difficulty.easy")
      case "Medium":
        return t("difficulty.medium")
      case "Hard":
        return t("difficulty.hard")
      default:
        return difficulty
    }
  }

  const getCategoryLabel = (category: string) => {
    const recipe = recipes.find((item) => item.category === category)
    return recipe ? getRecipeTranslation(recipe, language).category : category
  }

  const openRecipe = (id: Recipe["id"]) => {
    startOpeningRecipe(() => router.push(`/recipe/?id=${id}`))
  }

  const handleRandomRecipe = () => {
    if (recipes.length === 0) return
    const randomRecipe = recipes[Math.floor(Math.random() * recipes.length)]
    openRecipe(randomRecipe.id)
  }

  if (openingRecipe) {
    return <div className="fixed inset-0 z-50 overflow-y-auto"><RecipeLoading /></div>
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-yellow-50 to-amber-50">
      <Header />

      <div className="bg-image border-b-2 border-orange-300">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="md:w-1/2 w-full">
              <span className="text-lg text-gray-600">{t("home.eyebrow")}</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
                {t("home.title")}
                <span className="whitespace-nowrap">
                  {t("home.italy")}
                  <Image src="/images/it.svg" alt="Italian flag" width={32} height={32} className="relative top-px inline-block align-baseline ml-2" />
                </span>
              </h2>
              <p className="text-xl text-gray-900 max-w-2xl mb-8">
                {t("home.description")}
              </p>
              <h1 className="text-2xl sm:text-3xl text-orange-600 benvenuti mb-4 playwrite-it-moderna">Buon appetito!</h1>
            </div>
            <div className="md:w-1/2 w-full flex justify-center">
              <img src="/images/italian_family.jpg" alt="Italian Family" />
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="recipe-search" className="sr-only">{t("home.search")}</label>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              id="recipe-search"
              type="search"
              placeholder={t("home.search")}
              value={searchQuery}
              onChange={(event) => { setSearchQuery(event.target.value); setPage(1) }}
              className="w-full bg-white pl-10"
            />
          </div>
          <Select value={selectedCategory} onValueChange={handleCategorySelect}>
            <SelectTrigger aria-label={t("home.category.filter")} className="w-full bg-white sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category === "All" ? t("home.category.all") : getCategoryLabel(category)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {recipes.length > 0 && (
            <Button
              type="button"
              onClick={handleRandomRecipe}
              className="bg-green-600 text-white hover:bg-green-700 [&_svg]:size-6"
            >
              <Dices className="mr-2" />
              {t("home.random")}
            </Button>
          )}
        </div>

        {/* Recipe Grid */}
        {loading && <p role="status" className="sr-only">{t("home.loading")}</p>}
        <div ref={recipeGridRef} aria-busy={loading} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading && Array.from({ length: itemsPerPage }, (_, index) => (
            <Card key={`skeleton-${index}`} aria-hidden="true" className="overflow-hidden">
              <Skeleton className="aspect-[16/9] w-full rounded-none motion-reduce:animate-none" />
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <Skeleton className="h-6 w-20 motion-reduce:animate-none" />
                  <Skeleton className="h-6 w-16 motion-reduce:animate-none" />
                </div>
                <Skeleton className="h-6 w-3/4 mb-2 motion-reduce:animate-none" />
                <div className="h-[3.75rem] mb-4 space-y-2">
                  <Skeleton className="h-4 w-full motion-reduce:animate-none" />
                  <Skeleton className="h-4 w-5/6 motion-reduce:animate-none" />
                </div>
                <Skeleton className="h-5 w-1/2 motion-reduce:animate-none" />
              </CardContent>
              <CardFooter className="p-4 pt-0">
                <Skeleton className="h-10 w-full motion-reduce:animate-none" />
              </CardFooter>
            </Card>
          ))}
          
          {paginatedRecipes.map((recipe: Recipe) => {
            const content = getRecipeTranslation(recipe, language)
            return (
            <Card key={recipe.id} className="group overflow-hidden hover:shadow-lg transition-shadow">
              <CardHeader className="p-0">
              <CardImage src={recipe.image} alt={content.title} className="[&>img]:transition-transform [&>img]:duration-300 motion-safe:group-hover:[&>img]:scale-105" />
              </CardHeader>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <Badge variant="outline" className="text-sm border-gray-800 bg-gray-200 text-gray-800">
                  {content.category}
                  </Badge>
                  <Badge variant="outline" className={`text-sm ${getDifficultyColor(recipe.difficulty)}`}>{getDifficultyLabel(recipe.difficulty)}</Badge>
                </div>
              <CardTitle className="text-xl mb-2">{content.title}</CardTitle>
              <p className="text-gray-700 text-sm leading-5 h-[3.75rem] line-clamp-3 mb-4">{content.description}</p>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{recipe.cookTime} {t("home.minutes")}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{recipe.servings} {t("home.servings")}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-4 pt-0">
                <Button asChild className="w-full gradient-button gradient-amber-orange">
                  <Link
                    href={`/recipe/?id=${recipe.id}`}
                    onClick={(event) => {
                      if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                        event.preventDefault()
                        openRecipe(recipe.id)
                      }
                    }}
                  >
                    {t("home.viewRecipe")}
                  </Link>
                </Button>
              </CardFooter>
            </Card>
            )
          })}
        </div>
        {totalPages > 1 && (
          <div className="mt-8">
            <Pagination aria-label={t("home.pagination")}>
              <PaginationContent className="flex-wrap justify-center">
                <PaginationItem>
                  <Button type="button" variant="outline" disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)}>
                    {t("home.previousPage")}
                  </Button>
                </PaginationItem>
                {pageNumbers.map((pageNumber) => (
                  <PaginationItem key={pageNumber}>
                    <Button
                      type="button"
                      size="icon"
                      variant={pageNumber === currentPage ? "default" : "outline"}
                      aria-label={`${t("home.page")} ${pageNumber}`}
                      aria-current={pageNumber === currentPage ? "page" : undefined}
                      onClick={() => handlePageChange(pageNumber)}
                    >
                      {pageNumber}
                    </Button>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <Button type="button" variant="outline" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                    {t("home.nextPage")}
                  </Button>
                </PaginationItem>
              </PaginationContent>
            </Pagination>
            <p role="status" className="mt-2 text-center text-sm text-gray-600">
              {t("home.page")} {currentPage} {t("home.of")} {totalPages}
            </p>
          </div>
        )}
        {error && <p role="alert" className="text-center text-red-700 py-8">{t("home.loadError")}</p>}
        {!loading && !error && paginatedRecipes.length === 0 && (
          <div className="col-span-full text-center py-12">
            <p className="text-gray-600">{t("home.noResults")}</p>
          </div>
        )}
        <section aria-labelledby="newsletter-heading" className="mt-12">
          <Card className="grid overflow-hidden border-orange-300 bg-orange-500 md:grid-cols-2">
            <div className="grid min-w-0 grid-cols-1 gap-6 p-6 sm:p-8 lg:p-12">
              <div className="space-y-2">
                <h2 id="newsletter-heading" className="playwrite-it-moderna flex flex-wrap items-center gap-2 sm:gap-3 text-2xl min-[320px]:text-3xl sm:text-4xl lg:text-5xl font-bold text-black mb-3">
                  {t("footer.newsletter")}
                  <Send aria-hidden="true" className="h-7 w-7 min-[320px]:h-8 min-[320px]:w-8 lg:h-10 lg:w-10 flex-shrink-0" />
                </h2>
                <p className="text-black text-lg">{t("footer.newsletterDescription")}</p>
              </div>
              <form
                action="https://nonnas-favorite-recipes.us6.list-manage.com/subscribe/post?u=ab34b074927fdf20b97be28b5&amp;id=7f2ddad826&amp;f_id=001d5ee0f0"
                method="post"
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col gap-3"
              >
                <label htmlFor="newsletter-email" className="sr-only">{t("footer.emailAddress")}</label>
                <input
                  id="newsletter-email"
                  type="email"
                  name="EMAIL"
                  placeholder={t("footer.emailPlaceholder")}
                  autoComplete="email"
                  required
                  onInvalid={(event) => {
                    const input = event.currentTarget
                    input.setCustomValidity(t(input.validity.valueMissing ? "footer.emailRequired" : "footer.emailInvalid"))
                  }}
                  onInput={(event) => event.currentTarget.setCustomValidity("")}
                  className="w-full px-3 py-2 border border-orange-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <label className="flex items-start gap-2 text-black">
                  <input
                    type="checkbox"
                    required
                    onInvalid={(event) => event.currentTarget.setCustomValidity(t("footer.consentRequired"))}
                    onChange={(event) => event.currentTarget.setCustomValidity("")}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-green-600"
                  />
                  <p className="text-sm">
                    {t("footer.newsletterConsent")}
                  </p>
                </label>
                <button type="submit" className="w-fit bg-white hover:bg-green-600 text-black hover:text-white transition-colors duration-200 py-2 px-4 rounded-md">
                  {t("footer.subscribe")}
                </button>
                <div aria-hidden="true" className="absolute -left-[5000px]">
                  <input type="text" name="b_ab34b074927fdf20b97be28b5_7f2ddad826" tabIndex={-1} autoComplete="off" />
                </div>
              </form>
              <div>
                <p className="text-sm text-black mb-2">{t("footer.mailchimpNotice")}</p>
                <a href="http://eepurl.com/C8gAUoCryu" target="_blank" rel="noopener noreferrer" className="inline-block max-w-full">
                  <img src="https://digitalasset.intuit.com/render/content/dam/intuit/mc-fe/en_us/images/intuit-mc-rewards-text-dark.svg" alt="Intuit Mailchimp" width={220} height={40} className="h-auto max-w-full" />
                </a>
              </div>
            </div>
            <div className="relative min-h-56">
              <Image
                src="/images/italian_nonna.jpg"
                alt=""
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </Card>
        </section>
      </main>
      <Footer onCategorySelect={handleCategorySelect} />
    </div>
  )
}
