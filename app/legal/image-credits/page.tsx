"use client"

import { LegalLayout } from "@/components/legal-layout"
import { useLanguage } from "@/lib/i18n"

export default function ImageCreditsPage() {
  const { t } = useLanguage()

  return (
    <LegalLayout title={t("imageCredits.title")}>
      <h2 className="font-semibold mb-1">{t("imageCredits.ownPhotos")}</h2>
      <p>{t("imageCredits.ownPhotosText")}</p>
      <p className="mb-4">© Torben Jan Müller – {t("imageCredits.rightsReserved")}</p>

      <h2 className="font-semibold mb-1">{t("imageCredits.aiGeneratedImages")}</h2>
      <p className="mb-4">{t("imageCredits.aiGeneratedImagesText")}</p>

      <h2 className="font-semibold mb-1">{t("imageCredits.pixabay")}</h2>
      <p className="mb-1">{t("imageCredits.pixabayText")}</p>
      <ul className="mb-4 list-disc list-inside">
        <li>Bruschetta: <a className="link" href="https://pixabay.com/de/users/thorstenf-7677369/" target="_blank" rel="noopener noreferrer">© Thorsten Frenzel</a></li>
        <li>Risotto alla Milanese: <a className="link" href="https://pixabay.com/" target="_blank" rel="noopener noreferrer">© Pixabay</a></li>
        <li>Tiramisù: <a className="link" href="https://pixabay.com/de/users/tastylens-39583042/" target="_blank" rel="noopener noreferrer">© Tasty Lens</a></li>
      </ul>

      <h2 className="font-semibold mb-1">{t("imageCredits.envato")}</h2>
      <p className="mb-1">{t("imageCredits.envatoText")}</p>
      <ul className="mb-4 list-disc list-inside">
        <li>Seamless Pattern with Classical Italian Foods: <a className="link" href="https://graphicriver.net/user/onyxprj/portfolio" target="_blank" rel="noopener noreferrer">© ONYXprj</a></li>
      </ul>
    </LegalLayout>
  )
}
