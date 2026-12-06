'use client'

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useLanguage } from '@/components/LanguageProvider'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'pwa-install-dismissed'

export function PwaInstallPrompt() {
  const { t } = useLanguage()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIos, setIsIos] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    if (isStandalone) return

    if (window.localStorage.getItem(DISMISS_KEY) === '1') return

    const ua = window.navigator.userAgent
    const iosDevice = /iphone|ipad|ipod/i.test(ua)
    setIsIos(iosDevice)

    const fallbackTimer = window.setTimeout(() => {
      setVisible(true)
    }, 800)

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
      setVisible(true)
    }

    function handleAppInstalled() {
      setVisible(false)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.clearTimeout(fallbackTimer)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  function handleDismiss() {
    window.localStorage.setItem(DISMISS_KEY, '1')
    setVisible(false)
  }

  async function handleInstall() {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setVisible(false)
    }
    setDeferredPrompt(null)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label={t('Install VoterApp')}
      className="print:hidden fixed inset-x-4 bottom-24 z-[75] mx-auto max-w-sm rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-2xl md:bottom-6 md:left-auto md:right-20"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff3ec] text-[#d95424]">
            <Download size={18} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#172033]">{t('Install VoterApp')}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#6b7280]">
              {isIos
                ? t('Tap Share and select "Add to Home Screen" to install.')
                : t('Install this app on your device for quick access.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t('Close')}
          className="rounded-lg p-1 text-[#7f786f] transition hover:bg-[#faf8f5] hover:text-[#282521]"
        >
          <X size={16} />
        </button>
      </div>

      {!isIos && deferredPrompt ? (
        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-xl px-3 py-2 text-xs font-semibold text-[#6b7280] transition hover:bg-[#faf8f5]"
          >
            {t('Later')}
          </button>
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d95424] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#c34719]"
          >
            <Download size={14} aria-hidden="true" />
            <span>{t('Install')}</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
