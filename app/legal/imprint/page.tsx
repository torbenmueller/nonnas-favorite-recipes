"use client"

import { LegalLayout } from "@/components/legal-layout"
import { useLanguage } from "@/lib/i18n"

export default function ImprintPage() {
  const { t } = useLanguage()

  return (
    <LegalLayout title={t("imprint.title")}>
      <h2 className="font-semibold mb-1">{t("imprint.responsible")}</h2>
      <p className="mb-4">Nonna&apos;s Favorite Recipes<br/>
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
    </LegalLayout>
  )
}
