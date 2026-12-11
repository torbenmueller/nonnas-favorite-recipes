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
			<h1 className="text-3xl font-bold mb-6 text-gray-900">{t("imageCredits.title")}</h1>
			<div className="prose prose-orange max-w-none">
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
			</div>
		  </div>
		</div>
	  </main>
	  <Footer onCategorySelect={() => {}} />
	</div>
  )
}
