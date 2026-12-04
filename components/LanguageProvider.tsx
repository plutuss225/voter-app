'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { translate, type Language } from '@/lib/translations'

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  t: (text: string, values?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en')
  const queryClient = useQueryClient()

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem('app-language')
    if (savedLanguage === 'en' || savedLanguage === 'mr') {
      setLanguageState(savedLanguage)
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = useCallback(
    (nextLanguage: Language) => {
      window.localStorage.setItem('app-language', nextLanguage)
      setLanguageState(nextLanguage)
      void queryClient.invalidateQueries()
    },
    [queryClient],
  )

  const t = useCallback(
    (text: string, values?: Record<string, string | number>) =>
      translate(text, language, values),
    [language],
  )

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  )

  return (
    <LanguageContext.Provider value={value}>
      {children}
      <div className="print:hidden fixed bottom-20 left-4 z-[60] md:bottom-4 md:left-4">
        <LanguageSwitcher className="shadow-md" />
      </div>
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}

interface LanguageSwitcherProps {
  className?: string
  onOrange?: boolean
}

export function LanguageSwitcher({
  className = '',
  onOrange = false,
}: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage()
  const colors = onOrange
    ? 'border-white/30 bg-white/15 text-white'
    : 'border-[#e8e2db] bg-white text-[#5d554e]'
  const activeColors = onOrange
    ? 'bg-white text-[#d95424] shadow-sm'
    : 'bg-[#ea580c] text-white shadow-sm'

  return (
    <div
      role="group"
      aria-label={t('Select language')}
      className={`pointer-events-auto inline-flex h-7 items-center gap-0.5 rounded-full border p-0.5 text-[10px] font-semibold backdrop-blur ${colors} ${className}`}
    >
      <button
        type="button"
        aria-label={t('English')}
        aria-pressed={language === 'en'}
        onClick={() => setLanguage('en')}
        className={`h-full rounded-full px-2 transition ${language === 'en' ? activeColors : ''}`}
      >
        EN
      </button>
      <button
        type="button"
        aria-label={t('Marathi')}
        aria-pressed={language === 'mr'}
        onClick={() => setLanguage('mr')}
        className={`h-full rounded-full px-2 transition ${language === 'mr' ? activeColors : ''}`}
      >
        मराठी
      </button>
    </div>
  )
}
