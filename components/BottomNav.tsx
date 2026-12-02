'use client'

import Link from 'next/link'
import { Home, FileText, Search, HelpCircle, User } from 'lucide-react'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'

export interface BottomNavProps {
  currentTab?: 'home' | 'report' | 'search' | 'help' | 'profile'
}

export default function BottomNav({ currentTab = 'home' }: BottomNavProps) {
  const { t } = useLanguage()

  return (
    <nav
      aria-label={t('Mobile navigation bar')}
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#f0ece7] bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1 backdrop-blur-md shadow-[0_-8px_24px_rgba(40,30,20,0.08)] md:hidden"
    >
      <LanguageSwitcher className="absolute -top-9 right-3 shadow-sm" />
      <div className="relative mx-auto flex h-14 max-w-md items-center justify-between px-2">
        {/* 1. Home Page Link */}
        <Link
          href="/"
          className={`flex flex-1 flex-col items-center justify-center gap-1 transition active:scale-95 ${
            currentTab === 'home' ? 'text-[#ea580c]' : 'text-[#8a837c] hover:text-[#ea580c]'
          }`}
        >
          <Home size={20} strokeWidth={currentTab === 'home' ? 2.4 : 1.9} />
          <span className={`text-[10px] sm:text-[11px] ${currentTab === 'home' ? 'font-bold text-[#ea580c]' : 'font-medium'}`}>
            {t('Home')}
          </span>
        </Link>

        {/* 2. Report Page Link */}
        <Link
          href="/report"
          className={`flex flex-1 flex-col items-center justify-center gap-1 transition active:scale-95 ${
            currentTab === 'report' ? 'text-[#ea580c]' : 'text-[#8a837c] hover:text-[#ea580c]'
          }`}
        >
          <FileText size={20} strokeWidth={currentTab === 'report' ? 2.4 : 1.9} />
          <span className={`text-[10px] sm:text-[11px] ${currentTab === 'report' ? 'font-bold text-[#ea580c]' : 'font-medium'}`}>
            {t('Report')}
          </span>
        </Link>

        {/* 3. Search Button at Centre (Raised floating button in orange theme) */}
        <div className="relative -top-5 flex flex-col items-center px-1">
          <Link
            href="/search"
            aria-label={t('Search voters')}
            className={`group relative grid size-[52px] place-items-center rounded-full bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] text-white shadow-[0_8px_20px_rgba(239,107,47,0.38)] ring-4 ring-white transition-all active:scale-95 ${
              currentTab === 'search' ? 'ring-[#fed7aa] scale-105' : ''
            }`}
          >
            <Search size={22} strokeWidth={2.5} className="transition-transform group-hover:scale-110" />
          </Link>
          <span
            className={`mt-0.5 text-[10px] sm:text-[11px] ${
              currentTab === 'search' ? 'font-bold text-[#ea580c]' : 'font-semibold text-[#817970]'
            }`}
          >
            {t('Search')}
          </span>
        </div>

        {/* 4. Help Page Link */}
        <Link
          href="/help"
          className={`flex flex-1 flex-col items-center justify-center gap-1 transition active:scale-95 ${
            currentTab === 'help' ? 'text-[#ea580c]' : 'text-[#8a837c] hover:text-[#ea580c]'
          }`}
        >
          <HelpCircle size={20} strokeWidth={currentTab === 'help' ? 2.4 : 1.9} />
          <span className={`text-[10px] sm:text-[11px] ${currentTab === 'help' ? 'font-bold text-[#ea580c]' : 'font-medium'}`}>
            {t('Help')}
          </span>
        </Link>

        {/* 5. Profile Page Link */}
        <Link
          href="/profile"
          className={`flex flex-1 flex-col items-center justify-center gap-1 transition active:scale-95 ${
            currentTab === 'profile' ? 'text-[#ea580c]' : 'text-[#8a837c] hover:text-[#ea580c]'
          }`}
        >
          <User size={20} strokeWidth={currentTab === 'profile' ? 2.4 : 1.9} />
          <span className={`text-[10px] sm:text-[11px] ${currentTab === 'profile' ? 'font-bold text-[#ea580c]' : 'font-medium'}`}>
            {t('Profile')}
          </span>
        </Link>
      </div>
    </nav>
  )
}
