"use client"

import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { scrollToTopOnNextNavigation } from "@/components/scroll-to-top-on-navigation"
import { BackNavigation } from "@/components/back-navigation"
import { useLanguage } from "@/lib/i18n"

export default function ImprintPage() {
  const router = useRouter()
  const { t } = useLanguage()

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-red-50 to-green-50">
      <Header />
      <main className="flex-1">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <BackNavigation onClick={() => {
            scrollToTopOnNextNavigation()
            router.back()
          }}>{t("legal.back")}</BackNavigation>
          
          <div className="bg-white rounded-lg shadow-md p-6 mt-6">
            <h1 className="text-3xl font-bold mb-6 text-gray-900">{t("imprint.title")}</h1>
            <div className="prose prose-orange max-w-none">
              <h2 className="font-semibold mb-1">{t("imprint.responsible")}</h2>
              <p className="mb-4">Nonna's Favorite Recipes<br/>
              Torben Jan Müller<br/>
              Am Hammershöfchen 23<br/>
              45219 Essen<br/>
              {t("imprint.country")}</p>

              <h2 className="font-semibold mb-1">{t("imprint.contact")}</h2>
              <p className="mb-4">{t("imprint.email")} <a className="link" href="mailto:info@nonnas-favorite-recipes.com">info@nonnas-favorite-recipes.com</a><br/>
              {t("imprint.phone")} +49 151 284 720 59</p>

              <h2 className="font-semibold mb-1">{t("imprint.responsibleRstv")}</h2>
              <p className="mb-4">Torben Jan Müller<br/>
              Am Hammershöfchen 23<br/>
              45219 Essen<br/>
              {t("imprint.country")}</p>

              <h2 className="font-semibold mb-1">{t("imprint.disclaimer")}</h2>
              <p className="mb-4">{t("imprint.disclaimerText")}</p>

              <h2 className="font-semibold mb-1">{t("imprint.externalLinks")}</h2>
              <p className="mb-4">{t("imprint.externalLinksText")}</p>

              <h2 className="font-semibold mb-1">{t("imprint.legalNotice")}</h2>
              <p>{t("imprint.notice.before")}<a className="link" href="https://www.impressum-generator.de" target="_blank" rel="noopener noreferrer">{t("imprint.notice.generator")}</a>{t("imprint.notice.middle")}<a className="link" href="https://www.impressum-generator.de" target="_blank" rel="noopener noreferrer">impressum-generator.de</a>{t("imprint.notice.and")}<a className="link" href="https://www.anwaltskanzlei-weiss.de" target="_blank" rel="noopener noreferrer">{t("imprint.notice.lawOffice")}</a>{t("imprint.notice.end")}</p>
            </div>
          </div>
        </div>
      </main>
      <Footer onCategorySelect={() => {}} />
    </div>
  )
}
