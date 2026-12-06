'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { useLanguage } from '@/components/LanguageProvider'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function PwaInstallButton({ className = '' }: { className?: string }) {
  const { t } = useLanguage()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(true)
  const [isIos, setIsIos] = useState(false)
  const [showIosHint, setShowIosHint] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone) {
      setIsInstalled(true)
      return
    }

    setIsInstalled(false)
    setIsIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent))

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    function handleAppInstalled() {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  if (isInstalled || (!deferredPrompt && !isIos)) return null

  async function handleClick() {
    if (isIos) {
      setShowIosHint((prev) => !prev)
      return
    }
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setIsInstalled(true)
    }
    setDeferredPrompt(null)
  }

  return (
    <div className="inline-flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e7ddd4] bg-[#fff7f0] px-4 py-2.5 text-xs font-semibold text-[#d95424] transition hover:border-[#d95424] hover:bg-[#ffedd9] ${className}`}
      >
        <Download size={14} aria-hidden="true" />
        <span>{t('Download App')}</span>
      </button>
      {showIosHint && (
        <p className="text-[11px] text-[#6b7280]">
          {t('Tap Share and select "Add to Home Screen" to install.')}
        </p>
      )}
    </div>
  )
}
