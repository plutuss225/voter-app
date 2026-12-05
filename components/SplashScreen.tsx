'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

const SPLASH_SESSION_KEY = 'vishwa-parv-splash-shown'
const SPLASH_DISPLAY_DURATION = 2000
const SPLASH_EXIT_DURATION = 1500
const SPLASH_FALLBACK_DURATION =
  SPLASH_DISPLAY_DURATION + SPLASH_EXIT_DURATION + 1000

export function SplashScreen() {
  const [isVisible, setIsVisible] = useState(true)
  const [isExiting, setIsExiting] = useState(false)
  const shouldShowIntro = useRef<boolean | null>(null)
  const prefersReducedMotion = useRef(false)
  const displayTimeout = useRef<number | null>(null)
  const fallbackTimeout = useRef<number | null>(null)

  useEffect(() => {
    if (shouldShowIntro.current === null) {
      shouldShowIntro.current = window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== 'true'

      if (shouldShowIntro.current) {
        window.sessionStorage.setItem(SPLASH_SESSION_KEY, 'true')
      }
    }

    if (!shouldShowIntro.current) {
      setIsVisible(false)
      return
    }

    prefersReducedMotion.current = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    displayTimeout.current = window.setTimeout(() => {
      if (prefersReducedMotion.current) {
        setIsVisible(false)
      } else {
        setIsExiting(true)
      }
    }, SPLASH_DISPLAY_DURATION)

    if (!prefersReducedMotion.current) {
      fallbackTimeout.current = window.setTimeout(
        () => setIsVisible(false),
        SPLASH_FALLBACK_DURATION,
      )
    }

    return () => {
      if (displayTimeout.current !== null) {
        window.clearTimeout(displayTimeout.current)
      }
      if (fallbackTimeout.current !== null) {
        window.clearTimeout(fallbackTimeout.current)
      }
    }
  }, [])

  if (!isVisible) return null

  function handleAnimationEnd(event: React.AnimationEvent<HTMLImageElement>) {
    if (
      event.animationName !== 'splash-logo-exit' ||
      prefersReducedMotion.current
    ) {
      return
    }

    if (fallbackTimeout.current !== null) {
      window.clearTimeout(fallbackTimeout.current)
      fallbackTimeout.current = null
    }
    setIsVisible(false)
  }

  return (
    <div className="splash-screen" role="status" aria-label="Vishwa-Parv">
      <Image
        src="/logo.jpeg"
        alt="Vishwa-Parv"
        width={395}
        height={350}
        preload
        unoptimized
        className={`splash-screen__logo${isExiting ? ' splash-screen__logo--exiting' : ''}`}
        onAnimationEnd={handleAnimationEnd}
      />
    </div>
  )
}
