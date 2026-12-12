"use client"

import { LegalLayout } from "@/components/legal-layout"
import { useLanguage } from "@/lib/i18n"

export default function PrivacyPolicyPage() {
  const { t } = useLanguage()

  return (
    <LegalLayout title={t("privacy.title")}>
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
    </LegalLayout>
  )
}
