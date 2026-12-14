import type { Metadata } from 'next'
import './globals.css'
import '@fontsource/lobster/index.css'
import '@fontsource-variable/playwrite-it-moderna'
import { ScrollToTopOnBack } from '@/components/scroll-to-top-on-navigation'
import { NavigationLoadingBoundary } from '@/components/navigation-loading-boundary'
import { NavigationLoadingProvider } from '@/components/navigation-loading'
import { PageShell } from '@/components/page-shell'
import { LanguageProvider } from '@/lib/i18n'

export const metadata: Metadata = {
  title: 'Nonna\'s Favorite Recipes',
  description: 'Discover authentic Italian recipes',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            if (["de", "it"].includes(window.localStorage.getItem("language"))) {
              document.documentElement.setAttribute("data-language-pending", "");
              window.setTimeout(function () {
                if (document.documentElement.hasAttribute("data-language-pending")) {
                  console.error("Language initialization timed out.");
                  document.documentElement.removeAttribute("data-language-pending");
                }
              }, 10000);
            }
          } catch (error) {
            console.error("Could not read the saved language:", error);
          }
        ` }} />
      </head>
      <body suppressHydrationWarning>
        <LanguageProvider>
          <NavigationLoadingProvider>
            <ScrollToTopOnBack />
            <PageShell>
              <NavigationLoadingBoundary>{children}</NavigationLoadingBoundary>
            </PageShell>
          </NavigationLoadingProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
