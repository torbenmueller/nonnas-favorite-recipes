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
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-4 relative">
              <div className="absolute w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md flex-shrink-0 overflow-hidden">
                <Image src="/images/Nonna.jpg" alt="Nonna" width={16} height={16} className="w-16 h-16 object-cover rounded-full" />
              </div>
              <div className="ml-[80px]">
                <div className="flex items-center gap-4">
                  <h1 className="text-5xl lobster-regular">Nonna's Favorite Recipes</h1>
                </div>
              </div>
            </Link>
          </div>
          
          <div className="flex items-center">
            <div className="text-sm whitespace-nowrap">
              <Select
                value={language}
                onValueChange={(value) => {
                  if (isLanguage(value)) setLanguage(value)
                }}
              >
                <SelectTrigger
                  aria-label={t("language.label")}
                  className="w-auto border-white/40 bg-white text-gray-900"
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
