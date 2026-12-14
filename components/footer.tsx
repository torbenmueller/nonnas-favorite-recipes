import type { MouseEvent } from "react"
import { Mail, Phone, MapPin } from "lucide-react"
import Link from "next/link"
import type { StaticImageData } from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { format } from "date-fns"
import facebookIcon from "simple-icons/icons/facebook.svg"
import instagramIcon from "simple-icons/icons/instagram.svg"
import xIcon from "simple-icons/icons/x.svg"
import youtubeIcon from "simple-icons/icons/youtube.svg"
import { useNavigationLoading } from "@/components/navigation-loading"
import { scrollToTop, scrollToTopOnNextNavigation } from "@/components/scroll-to-top-on-navigation"
import { useLanguage } from "@/lib/i18n"
import { recipeCategories } from "@/lib/recipe-categories"

interface FooterProps {
  onCategorySelect: (category: string) => void
}

const quickLinks = [
  { category: "All", label: "footer.allRecipes" },
  { href: "/recipe/new", label: "footer.addRecipe" },
  ...recipeCategories.map(({ value, label }) => ({ category: value, label })),
] as const

function SocialIcon({ image }: { image: StaticImageData }) {
  const mask = `url("${image.src}") center / contain no-repeat`
  return <span aria-hidden="true" className="block h-5 w-5 bg-current" style={{ mask, WebkitMask: mask }} />
}

export function Footer({ onCategorySelect }: FooterProps) {
  const { t } = useLanguage()
  const currentYear = format(new Date(), 'yyyy')
  const pathname = usePathname()
  const router = useRouter()
  const { navigate } = useNavigationLoading()

  const selectCategory = (category: string) => {
    if (pathname === "/") {
      onCategorySelect(category)
      scrollToTop()
    } else {
      scrollToTopOnNextNavigation()
      router.push(`/?category=${encodeURIComponent(category)}`, { scroll: false })
    }
  }

  const openLegalPage = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (
      event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || pathname?.replace(/\/+$/, "") === href
    ) return

    event.preventDefault()
    navigate(href, "legal")
  }

  return (
    <footer className="bg-gradient-to-r from-amber-100 to-orange-200 border-t-2 border-orange-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap justify-between gap-8 [&>*]:basis-full md:[&>*]:basis-[calc(50%-1rem)] lg:[&>*]:basis-auto">
          {/* Brand Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 shrink-0 bg-gradient-to-r from-orange-600 to-red-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">N</span>
              </div>
              <h3 className="whitespace-nowrap text-xl font-bold text-gray-900">Nonna&apos;s Favorite Recipes</h3>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed lg:max-w-64">
              {t("footer.description")}
            </p>
            <div className="flex space-x-4">
              <Link href="https://www.facebook.com/profile.php?id=100071947813879" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-orange-600 transition-colors">
                <SocialIcon image={facebookIcon} />
                <span className="sr-only">Facebook</span>
              </Link>
              <Link href="https://www.instagram.com/steve_vaii73/" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-orange-600 transition-colors">
                <SocialIcon image={instagramIcon} />
                <span className="sr-only">Instagram</span>
              </Link>
              <Link href="https://x.com/TorbenJan" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-orange-600 transition-colors">
                <SocialIcon image={xIcon} />
                <span className="sr-only">X</span>
              </Link>
              <Link href="https://www.youtube.com/@torbenjanmuller1485" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-orange-600 transition-colors">
                <SocialIcon image={youtubeIcon} />
                <span className="sr-only">YouTube</span>
              </Link>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900">{t("footer.quickLinks")}</h4>
            <ul className="space-y-2">
              {quickLinks.map((link) => {
                const category = "category" in link ? link.category : undefined
                return (
                  <li key={link.label}>
                    <Link
                      href={"href" in link ? link.href : "/"}
                      className="text-gray-600 hover:text-orange-600 transition-colors text-sm"
                      onClick={category === undefined ? undefined : (e) => {
                        e.preventDefault()
                        selectCategory(category)
                      }}
                    >
                      {t(link.label)}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900">{t("footer.contact")}</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-orange-600" />
                <span className="text-gray-600 hover:text-orange-600 transition-colors text-sm"><a href="mailto:info@nonnas-favorite-recipes.com">info@nonnas-favorite-recipes.com</a></span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-orange-600" />
                <span className="text-gray-600 text-sm">+49 151 284 720 59</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-orange-600 mt-0.5" />
                <span className="text-gray-600 text-sm">
                  Am Hammershöfchen 23
                  <br />
                  45219 Essen
                  <br />
                  {t("footer.country")}
                </span>
              </div>
            </div>
          </div>

           {/* Legal Information */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-gray-900">{t("footer.legal")}</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/legal/image-credits" onClick={(event) => openLegalPage(event, "/legal/image-credits")} className="text-gray-600 hover:text-orange-600 transition-colors text-sm">
                  {t("footer.imageCredits")}
                </Link>
              </li>
              <li>
                <Link href="/legal/privacy-policy" onClick={(event) => openLegalPage(event, "/legal/privacy-policy")} className="text-gray-600 hover:text-orange-600 transition-colors text-sm">
                  {t("footer.privacy")}
                </Link>
              </li>
              <li>
                <Link href="/legal/terms-and-conditions" onClick={(event) => openLegalPage(event, "/legal/terms-and-conditions")} className="text-gray-600 hover:text-orange-600 transition-colors text-sm">
                  {t("footer.terms")}
                </Link>
              </li>
              <li>
                <Link href="/legal/imprint" onClick={(event) => openLegalPage(event, "/legal/imprint")} className="text-gray-600 hover:text-orange-600 transition-colors text-sm">
                  {t("footer.imprint")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-orange-300 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-center items-center gap-4">
            <div className="text-gray-600 text-sm">© {currentYear} Nonna&apos;s Favorite Recipes. {t("footer.allRights")}</div>
          </div>
        </div>
      </div>
    </footer>
  )
}
