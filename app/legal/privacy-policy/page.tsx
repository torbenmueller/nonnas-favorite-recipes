"use client"

import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { scrollToTopOnNextNavigation } from "@/components/scroll-to-top-on-navigation"
import { BackNavigation } from "@/components/back-navigation"
import { useLanguage } from "@/lib/i18n"

export default function PrivacyPolicyPage() {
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
            <h1 className="text-3xl font-bold mb-6 text-gray-900">{t("privacy.title")}</h1>
            <div className="prose prose-orange max-w-none">
              <h2 className="font-semibold mb-1">{t("privacy.introduction")}</h2>
              <p className="mb-4">{t("privacy.introductionText")}</p>

              <h2 className="font-semibold mb-1">{t("privacy.collect")}</h2>
              <p className="mb-1">{t("privacy.collectLead")}</p>
              <ul className="mb-4 list-disc list-inside">
                <li>{t("privacy.collectNewsletter")}</li>
                <li>{t("privacy.collectReviews")}</li>
                <li>{t("privacy.collectContact")}</li>
              </ul>

              <h2 className="font-semibold mb-1">{t("privacy.languageStorage")}</h2>
              <p className="mb-4">{t("privacy.languageStorageText")}</p>

              <h2 className="font-semibold mb-1">{t("privacy.use")}</h2>
              <p className="mb-1">{t("privacy.useLead")}</p>
              <ul className="mb-4 list-disc list-inside">
                <li>{t("privacy.useNewsletter")}</li>
                <li>{t("privacy.useRespond")}</li>
                <li>{t("privacy.useImprove")}</li>
              </ul>

              <h2 className="font-semibold mb-1">{t("privacy.protection")}</h2>
              <p className="mb-4">{t("privacy.protectionText")}</p>

              <h2 className="font-semibold mb-1">{t("privacy.rights")}</h2>
              <p className="mb-1">{t("privacy.rightsLead")}</p>
              <ul className="mb-4 list-disc list-inside">
                <li>{t("privacy.rightsAccess")}</li>
                <li>{t("privacy.rightsCorrection")}</li>
                <li>{t("privacy.rightsDeletion")}</li>
              </ul>

              <h2 className="font-semibold mb-1">{t("privacy.updates")}</h2>
              <p className="mb-4">{t("privacy.updatesText")}</p>

              <h2 className="font-semibold mb-1">{t("privacy.contact")}</h2>
              <p>{t("privacy.contactText")}</p>
              <p>{t("privacy.email")} <a className="link" href="mailto:info@nonnas-favorite-recipes.com">info@nonnas-favorite-recipes.com</a></p>
            </div>
          </div>
        </div>
      </main>
      <Footer onCategorySelect={() => {}} />
    </div>
  )
}
