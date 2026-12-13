"use client"

import Link from 'next/link'
import Image from 'next/image'
import { useLanguage, type Language } from '@/lib/i18n'
import { LanguageFlag } from '@/components/language-flag'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', de: 'Deutsch', it: 'Italiano' }
const LANGUAGE_OPTIONS = ['en', 'de', 'it'] satisfies Language[]

function isLanguage(value: string): value is Language {
  return LANGUAGE_OPTIONS.some((languageOption) => languageOption === value)
}

export function Header() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <header className="sticky top-0 z-40 bg-red-700 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-4 md:py-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 md:gap-6">
          <div className="min-w-0">
            <Link href="/" className="flex items-center gap-3 sm:gap-4">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white rounded-full flex items-center justify-center shadow-md flex-shrink-0 overflow-hidden">
                <Image src="/images/Nonna.jpg" alt="Nonna" width={64} height={64} className="w-full h-full object-cover rounded-full" />
              </div>
              <h1 className="text-3xl sm:text-5xl lobster-regular">Nonna&apos;s Favorite Recipes</h1>
            </Link>
          </div>
          
          <div className="flex flex-shrink-0 items-center">
            <div className="text-sm whitespace-nowrap">
              <Select
                value={language}
                onValueChange={(value) => {
                  if (isLanguage(value)) setLanguage(value)
                }}
              >
                <SelectTrigger
                  aria-label={t("language.label")}
                  className="form-control-focus form-control-focus-white w-auto border-white/40 bg-white text-gray-900"
                >
                  <SelectValue>
                    <span className="flex items-center gap-2">
                      <LanguageFlag language={language} />
                      {LANGUAGE_NAMES[language]}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGE_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      <span className="flex items-center gap-2">
                        <LanguageFlag language={value} />
                        {LANGUAGE_NAMES[value]}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
