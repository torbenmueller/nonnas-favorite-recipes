"use client"

import { LegalLayout } from "@/components/legal-layout"
import { useLanguage } from "@/lib/i18n"

export default function TermsAndConditionsPage() {
  const { t } = useLanguage()

  return (
    <LegalLayout title={t("terms.title")}>
      <h2 className="font-semibold mb-1">{t("terms.acceptance")}</h2>
      <p className="mb-4">{t("terms.acceptanceText")}</p>

      <h2 className="font-semibold mb-1">{t("terms.content")}</h2>
      <p className="mb-1">{t("terms.contentLead")}</p>
      <ul className="mb-4 list-disc list-inside">
        <li>{t("terms.contentView")}</li>
        <li>{t("terms.contentShare")}</li>
        <li>{t("terms.contentPrint")}</li>
      </ul>
      <p className="mb-1">{t("terms.contentNotAllowedLead")}</p>
      <ul className="mb-4 list-disc list-inside">
        <li>{t("terms.contentCopy")}</li>
        <li>{t("terms.contentCommercial")}</li>
        <li>{t("terms.contentModify")}</li>
      </ul>

      <h2 className="font-semibold mb-1">{t("terms.conduct")}</h2>
      <p className="mb-1">{t("terms.conductLead")}</p>
      <ul className="mb-4 list-disc list-inside">
        <li>{t("terms.conductLegal")}</li>
        <li>{t("terms.conductRespect")}</li>
        <li>{t("terms.conductContent")}</li>
      </ul>

      <h2 className="font-semibold mb-1">{t("terms.disclaimer")}</h2>
      <p className="mb-4">{t("terms.disclaimerText")}</p>

      <h2 className="font-semibold mb-1">{t("terms.changes")}</h2>
      <p className="mb-4">{t("terms.changesText")}</p>

      <h2 className="font-semibold mb-1">{t("terms.contact")}</h2>
      <p>{t("terms.contactText")}</p>
      <p>{t("terms.email")} <a className="link" href="mailto:info@nonnas-favorite-recipes.com">info@nonnas-favorite-recipes.com</a></p>
    </LegalLayout>
  )
}
