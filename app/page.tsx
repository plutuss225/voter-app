'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import BottomNav from '@/components/BottomNav'
import { FieldExecutiveWelcome } from '@/components/FieldExecutiveWelcome'
import { useLanguage } from '@/components/LanguageProvider'
import {
  FieldExecutiveReportError,
  fieldExecutiveVoterCountsQueryOptions,
  type ExecutiveChartSegment,
} from '@/lib/field-executive-reports'
import {
  Bell,
  Users,
  Calendar,
  MapPin,
  Send,
  FileText,
  User,
  ShieldCheck,
  Search,
  Home,
  ArrowRight,
  X,
} from 'lucide-react'

function splitWardLabel(ward: string): [string, string] {
  if (ward.includes(' · ')) {
    const [first, ...rest] = ward.split(' · ')
    return [first.trim(), rest.join(' · ').trim()]
  }
  if (ward.includes(' - ')) {
    const [first, ...rest] = ward.split(' - ')
    return [first.trim(), rest.join(' - ').trim()]
  }
  return [ward, '']
}

const DEFAULT_CHART_SEGMENTS: ExecutiveChartSegment[] = [
  { key: 'green', label: 'Green', color: '#16a34a' },
  { key: 'yellow', label: 'Yellow', color: '#eab308' },
  { key: 'red', label: 'Red', color: '#ef4444' },
]

export default function HomePage() {
  const { language, t } = useLanguage()
  const [showNotificationModal, setShowNotificationModal] = useState(false)
  const [showMapModal, setShowMapModal] = useState(false)
  const [showReportsModal, setShowReportsModal] = useState(false)
  const [selectedWard, setSelectedWard] = useState<string | null>(null)
  const selectedWardDetailsRef = useRef<HTMLDivElement>(null)

  const voterCountsQuery = useQuery(fieldExecutiveVoterCountsQueryOptions())

  useEffect(() => {
    if (selectedWard) {
      selectedWardDetailsRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' })
    }
  }, [selectedWard])

  const voterCountsData = voterCountsQuery.data
  const wardStatusCounts = voterCountsData?.wardStatusCounts ?? []
  const totalVotersCount = voterCountsData?.totalVotersCount
  const visitedVotersCount = voterCountsData?.visitedVotersCount
  const supportsPercent = voterCountsData?.supportsPercent
  const chartMax = Math.max(
    5,
    ...wardStatusCounts.map((count) => count.green + count.yellow + count.red),
  )
  const chartWidth = 640
  const chartHeight = 250
  const plotLeft = 52
  const plotRight = 620
  const plotTop = 34
  const plotBottom = 188
  const plotHeight = plotBottom - plotTop
  const groupWidth = (plotRight - plotLeft) / Math.max(wardStatusCounts.length, 1)
  const chartTickFractions = [1, 0.75, 0.5, 0.25, 0]
  const numberLocale = language === 'mr' ? 'mr-IN' : 'en-IN'
  const formatCount = (value: number) => value.toLocaleString(numberLocale)
  const chartSegments = voterCountsData?.chartSegments ?? DEFAULT_CHART_SEGMENTS
  const selectedWardCount = wardStatusCounts.find((count) => count.ward === selectedWard)
  const isVoterCountsAuthError =
    voterCountsQuery.isError &&
    voterCountsQuery.error instanceof FieldExecutiveReportError &&
    voterCountsQuery.error.status === 401

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-16">
      {/* Mobile Shell Container - Edge to edge hero, centered max-w-md on desktop */}
      <div className="mx-auto max-w-md bg-[#f8f7f5]">
        {/* 1. Hero Section: Full-width banner matching natural image aspect ratio */}
        <div className="relative z-0 w-full overflow-hidden bg-white">
          <div className="relative w-full">
            {/* Mobile Top Navbar inside Hero Image: Organization logo (left) + Notification bell (right) */}
            <header className="absolute inset-x-0 top-0 z-10 px-3 pt-[max(env(safe-area-inset-top),8px)] sm:px-3.5 sm:pt-2.5">
              <nav
                aria-label={t('Mobile navigation bar')}
                className="flex items-center justify-between rounded-2xl border border-white/80 bg-white/90 p-1.5 shadow-sm backdrop-blur-md"
              >
                <Link
                  href="/"
                  aria-label="Janta Vikas Party"
                  className="flex min-w-0 items-center gap-2 rounded-xl py-1 pl-1 pr-2"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fff0e6] text-[#ea580c]">
                    <svg viewBox="0 0 54 54" className="size-6" fill="none" aria-hidden="true">
                      <circle cx="27" cy="27" r="23" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="27" cy="27" r="19" stroke="currentColor" strokeWidth="0.9" />
                      <path
                        d="M17 33h20M19 31V21h16v10M22 21v10m5-10v10m5-10v10M16 35h22M21 18l6-5 6 5H21z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M24 36v5h6v-5M27 8v3"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <span className="truncate text-sm font-bold leading-tight text-[#282521]">
                    Janta Vikas Party
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => setShowNotificationModal(true)}
                  aria-label={t('View notifications')}
                  className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] hover:border-[#ea580c]/40 hover:bg-[#fff7f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
                >
                  <Bell size={18} aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#ea580c] ring-2 ring-white"
                  />
                </button>
              </nav>
            </header>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-card.jpg"
              alt={t('BJP Campaign Dashboard')}
              className="block h-auto w-full select-none"
            />
          </div>
        </div>

        {/* 2. Content Sheet: Static overlap over the bottom edge of the hero */}
        <div className="relative z-10 -mt-6 rounded-t-[32px] bg-[#f8f7f5] shadow-[0_-14px_40px_rgba(0,0,0,0.12)]">
          {/* Full Width KPI Card with Whole Top Corners Rounded */}
          <div className="w-full rounded-t-[32px] border-t border-[#eae5dd] bg-white px-3.5 pt-5 pb-4 shadow-sm sm:px-5">
            <div className="grid grid-cols-3 divide-x divide-[#f0ece7] text-center">
              {/* Total Voters - Filled Users Icon */}
              <Link href="/search" className="flex flex-col items-center px-2 hover:opacity-80">
                <div className="mb-1.5 grid size-8 place-items-center rounded-full bg-[#fef5e7]">
                  <svg viewBox="0 0 24 24" className="size-5 fill-[#f59e0b]" aria-hidden="true">
                    {/* Center person */}
                    <circle cx="12" cy="7" r="3.2" />
                    <path d="M7 19c0-2.8 2.2-5 5-5s5 2.2 5 5v1H7v-1z" />
                    {/* Left person */}
                    <circle cx="5" cy="8.8" r="2.4" />
                    <path d="M1.5 19c0-2 1.6-3.6 3.6-3.6.7 0 1.4.2 1.9.6-.5.9-.9 2-.9 3v1h-4.6v-1z" />
                    {/* Right person */}
                    <circle cx="19" cy="8.8" r="2.4" />
                    <path d="M17.9 19c0-1-.4-2.1-.9-3 .5-.4 1.2-.6 1.9-.6 2 0 3.6 1.6 3.6 3.6v1h-4.6v-1z" />
                  </svg>
                </div>
                <p className="text-base font-black tracking-tight text-[#282521] sm:text-lg">
                  {totalVotersCount !== undefined ? formatCount(totalVotersCount) : '—'}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#8a837c]">{t('Total Voters')}</p>
              </Link>

              {/* Visited - Filled Green Check Icon */}
              <Link href="/search" className="flex flex-col items-center px-2 hover:opacity-80">
                <div className="mb-1.5 grid size-8 place-items-center">
                  <div className="grid size-6 place-items-center rounded-full bg-[#16a34a] text-white shadow-xs ring-4 ring-[#e8f8ee]">
                    <svg viewBox="0 0 20 20" fill="none" className="size-3.5 stroke-white stroke-[3]" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="4.5 10.5 8 14 15.5 6.5" />
                    </svg>
                  </div>
                </div>
                <p className="text-base font-black tracking-tight text-[#282521] sm:text-lg">
                  {visitedVotersCount !== undefined ? formatCount(visitedVotersCount) : '—'}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#8a837c]">{t('Visited')}</p>
              </Link>

              {/* Supports - Filled Thumbs-Up Icon (in percentage) */}
              <div className="flex flex-col items-center px-2">
                <div className="mb-1.5 grid size-8 place-items-center rounded-full bg-[#fff0e6]">
                  <svg viewBox="0 0 24 24" className="size-5 fill-[#ea580c]" aria-hidden="true">
                    <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
                  </svg>
                </div>
                <p className="text-base font-black tracking-tight text-[#ea580c] sm:text-lg">
                  {supportsPercent !== undefined ? `${supportsPercent}%` : '—'}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#8a837c]">{t('Supports')}</p>
              </div>
            </div>
          </div>

          {/* Content Container Below KPI Card */}
          <div className="space-y-4 px-3.5 pt-3 sm:px-4">
            <FieldExecutiveWelcome />

            {/* Today's Plan Section */}
            <section aria-label={t("Today's campaign plan")}>
              <div className="overflow-hidden rounded-2xl border border-[#ebe5de] bg-white shadow-sm">
                {/* Orange Card Header */}
                <div className="flex items-center justify-between bg-gradient-to-r from-[#f27b32] to-[#ea580c] px-4 py-2.5 text-white">
                  <div className="flex items-center gap-2">
                    <Calendar size={16} />
                    <span className="text-xs font-bold sm:text-sm">{t("Today's Plan")}</span>
                  </div>
                  <Link
                    href="/search"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 hover:text-white sm:text-xs"
                  >
                    <span>{t('View All')}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {/* Card Content */}
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <MapPin size={16} className="shrink-0 text-[#ea580c]" />
                      <p className="text-xs font-bold text-[#282521] sm:text-sm">
                        {t('Ward - A, Shankar Nagar')}
                      </p>
                    </div>
                    <div className="mt-1 flex items-center gap-2 pl-5 text-[11px] text-[#7a746d]">
                      <Users size={12} />
                      <span>{t('50 Voters')}</span>
                      <span>•</span>
                      <span>{t('2.5 km away')}</span>
                    </div>
                  </div>

                  {/* Start Visit CTA Button */}
                  <Link
                    href="/search"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f27b32] to-[#ea580c] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-[#e56d25] hover:to-[#da4e04]"
                  >
                    <Send size={13} />
                    <span>{t('Start Visit')}</span>
                  </Link>
                </div>
              </div>
            </section>

            {/* Quick Actions Grid (4 Tiles: View Map, Reports, Notifications, Profile) */}
            <section aria-label={t('Quick campaign actions')}>
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-bold text-[#282521] sm:text-base">{t('Quick Actions')}</h2>
                <Link
                  href="/search"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#ea580c] hover:underline"
                >
                  <span>{t('View All')}</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2.5 sm:gap-3">
                {/* View Map */}
                <button
                  type="button"
                  onClick={() => setShowMapModal(true)}
                  className="flex flex-col items-center justify-center rounded-2xl border border-[#ebe5de] bg-[#fffbf8] p-3 text-center hover:border-[#ea580c]/50 hover:bg-[#fff7f0]"
                >
                  <div className="grid size-10 place-items-center rounded-xl bg-[#fff2e8] text-[#ea580c] shadow-sm">
                    <MapPin size={20} />
                  </div>
                  <span className="mt-1.5 text-[11px] font-semibold text-[#3b3631]">{t('View Map')}</span>
                </button>

                {/* Reports */}
                <Link
                  href="/report"
                  className="flex flex-col items-center justify-center rounded-2xl border border-[#ebe5de] bg-[#fdfcff] p-3 text-center hover:border-purple-300 hover:bg-[#f8f5fe]"
                >
                  <div className="grid size-10 place-items-center rounded-xl bg-[#f4effe] text-[#8b5cf6] shadow-sm">
                    <FileText size={20} />
                  </div>
                  <span className="mt-1.5 text-[11px] font-semibold text-[#3b3631]">{t('Reports')}</span>
                </Link>

                {/* Notifications */}
                <button
                  type="button"
                  onClick={() => setShowNotificationModal(true)}
                  className="relative flex flex-col items-center justify-center rounded-2xl border border-[#ebe5de] bg-[#fbfdff] p-3 text-center hover:border-blue-300 hover:bg-[#f3f8fe]"
                >
                  <div className="relative grid size-10 place-items-center rounded-xl bg-[#edf5ff] text-[#2563eb] shadow-sm">
                    <Bell size={20} />
                    <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                      3
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11px] font-semibold text-[#3b3631]">{t('Notifications')}</span>
                </button>

                {/* Profile */}
                <Link
                  href="/profile"
                  className="flex flex-col items-center justify-center rounded-2xl border border-[#ebe5de] bg-[#fafffb] p-3 text-center hover:border-emerald-300 hover:bg-[#f1faf4]"
                >
                  <div className="grid size-10 place-items-center rounded-xl bg-[#edf9f2] text-[#10b981] shadow-sm">
                    <User size={20} />
                  </div>
                  <span className="mt-1.5 text-[11px] font-semibold text-[#3b3631]">{t('Profile')}</span>
                </Link>
              </div>
            </section>

            {/* Bottom Motivation Banner: Indian Tricolor Wave */}
            <div className="overflow-hidden rounded-2xl border border-[#f0ece7] bg-gradient-to-r from-[#fff9f4] via-[#ffffff] to-[#fff6ef] p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ea580c] text-white shadow-sm">
                    <ShieldCheck size={20} />
                  </div>
                  <p className="text-xs font-bold leading-snug text-[#282521]">
                    {t("Let's work together for a better tomorrow")}
                  </p>
                </div>

                {/* Indian Flag Tricolor Wave Graphic */}
                <div className="flex shrink-0 flex-col gap-1">
                  <div className="h-1.5 w-12 rounded-full bg-[#ff9933]" />
                  <div className="h-1.5 w-10 rounded-full bg-white border border-[#e5e0d8]" />
                  <div className="h-1.5 w-14 rounded-full bg-[#138808]" />
                </div>
              </div>
            </div>

            <section
              aria-labelledby="ward-voter-status-heading"
              className="overflow-hidden rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2
                    id="ward-voter-status-heading"
                    className="text-sm font-bold tracking-tight text-[#282521] sm:text-base"
                  >
                    {t('Ward-wise Voter Status')}
                  </h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#817970] sm:text-xs">
                    {t('Green, Yellow and Red voters by ward')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-semibold text-[#5f5952] sm:justify-end">
                  {chartSegments.map((segment) => (
                    <span key={segment.key} className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="size-2.5 rounded-sm"
                        style={{ backgroundColor: segment.color }}
                      />
                      {t(segment.label)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-3 overflow-x-auto">
                {voterCountsQuery.isPending ? (
                  <div
                    role="status"
                    aria-label={t('Loading ward-wise voter status')}
                    className="h-[180px] w-full animate-pulse rounded-xl bg-[#f5f2ed]"
                  />
                ) : voterCountsQuery.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
                  >
                    <span>{voterCountsQuery.error.message}</span>
                    {isVoterCountsAuthError ? (
                      <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                        {t('Login')}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void voterCountsQuery.refetch()}
                        className="shrink-0 font-bold text-[#d95424] hover:underline"
                      >
                        {t('Retry')}
                      </button>
                    )}
                  </div>
                ) : wardStatusCounts.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8a837c]">
                    {t('No ward status data available.')}
                  </p>
                ) : (
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="h-auto min-w-[360px] w-full"
                    role="group"
                    aria-labelledby="ward-voter-status-svg-title"
                    aria-describedby="ward-voter-status-svg-description"
                  >
                    <title id="ward-voter-status-svg-title">{t('Ward-wise Voter Status')}</title>
                    <desc id="ward-voter-status-svg-description">
                      {t('Green, Yellow and Red voters by ward')}
                    </desc>

                    {chartTickFractions.map((fraction) => {
                      const tick = Math.round(chartMax * fraction)
                      const y = plotBottom - fraction * plotHeight
                      return (
                        <g key={fraction}>
                          <line
                            x1={plotLeft}
                            y1={y}
                            x2={plotRight}
                            y2={y}
                            stroke="#eee9e3"
                            strokeWidth="1"
                          />
                          <text
                            x={plotLeft - 8}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-[#9a938b] text-[14px]"
                          >
                            {formatCount(tick)}
                          </text>
                        </g>
                      )
                    })}

                    {wardStatusCounts.map((wardCount, index) => {
                      const centerX = plotLeft + groupWidth * (index + 0.5)
                      const barWidth = Math.min(42, groupWidth * 0.42)
                      let stackBottom = plotBottom

                      const barSegments = chartSegments.map((segment) => {
                        const value = wardCount[segment.key]
                        const height = (value / chartMax) * plotHeight
                        const y = stackBottom - height
                        stackBottom = y
                        return { ...segment, value, height, y }
                      })

                      const [wardName, wardArea] = splitWardLabel(wardCount.ward)

                      return (
                        <g
                          key={wardCount.ward}
                          role="button"
                          tabIndex={0}
                          aria-pressed={selectedWard === wardCount.ward}
                          aria-label={`${t('Select Ward')}: ${wardCount.ward}`}
                          className="cursor-pointer"
                          onClick={() => setSelectedWard(wardCount.ward)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              setSelectedWard(wardCount.ward)
                            }
                          }}
                        >
                          <rect
                            x={centerX - groupWidth / 2 + 3}
                            y={plotTop - 5}
                            width={groupWidth - 6}
                            height={plotBottom + 40 - plotTop}
                            rx="8"
                            fill="#fff3e9"
                            fillOpacity={selectedWard === wardCount.ward ? 0.8 : 0}
                            pointerEvents="all"
                          />
                          {barSegments.map((segment) =>
                            segment.value > 0 ? (
                              <rect
                                key={segment.key}
                                x={centerX - barWidth / 2}
                                y={segment.y}
                                width={barWidth}
                                height={segment.height}
                                rx="4"
                                fill={segment.color}
                              >
                                <title>
                                  {t('{status}: {count}', {
                                    status: t(segment.label),
                                    count: formatCount(segment.value),
                                  })}
                                </title>
                              </rect>
                            ) : null,
                          )}
                          <text
                            x={centerX}
                            y={plotBottom + 18}
                            textAnchor="middle"
                            className="fill-[#344054] text-[15px] font-bold"
                          >
                            {wardName}
                          </text>
                          {wardArea && (
                            <text
                              x={centerX}
                              y={plotBottom + 34}
                              textAnchor="middle"
                              className="fill-[#858078] text-[13px]"
                            >
                              {wardArea}
                            </text>
                          )}
                        </g>
                      )
                    })}
                  </svg>
                )}
              </div>
              {selectedWardCount && (
                <div
                  ref={selectedWardDetailsRef}
                  aria-live="polite"
                  className="mt-3 rounded-xl border border-[#fae4d4] bg-[#fff7f0] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-[#282521]">
                        {selectedWardCount.ward}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#79736d]">
                        {formatCount(
                          selectedWardCount.green +
                          selectedWardCount.yellow +
                          selectedWardCount.red,
                        )}{' '}
                        {t('Tracked Voters')}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={t('Close ward details')}
                      onClick={() => setSelectedWard(null)}
                      className="grid size-6 shrink-0 place-items-center rounded-full text-[#8a837c] hover:bg-white hover:text-[#282521] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#c8b9a8]"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {chartSegments.map((segment) => (
                      <div
                        key={segment.key}
                        className="flex items-center justify-between gap-1 rounded-lg bg-white/80 px-2 py-1.5 text-[10px]"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#5f5952]">
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-sm"
                            style={{ backgroundColor: segment.color }}
                          />
                          {t(segment.label)}
                        </span>
                        <strong className="text-[#282521]">
                          {formatCount(selectedWardCount[segment.key])}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-2 border-t border-[#f0ece7] pt-2.5 text-[10px] leading-relaxed text-[#89837b]">
                {t('Counts use saved voter statuses; other status colors are excluded.')}
              </p>
            </section>
          </div>
        </div>
      </div>

      {/* Notifications Modal */}
      {showNotificationModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          onClick={() => setShowNotificationModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#ebe5de] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#f0ece7] pb-3">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-[#ea580c]" />
                <h3 className="text-sm font-bold text-[#282521]">{t('Campaign Notifications')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNotificationModal(false)}
                className="grid size-7 place-items-center rounded-full text-[#7a746d] hover:bg-[#f5f2ed]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-xs text-[#554f49]">
              <div className="rounded-xl bg-[#fff7f0] p-3 border border-[#fae4d4]">
                <p className="font-bold text-[#ea580c]">{t('Ward - A Door-to-Door Drive')}</p>
                <p className="mt-0.5 text-[#79736d]">{t('Target 50 electors in Shankar Nagar today by 5 PM.')}</p>
              </div>
              <div className="rounded-xl bg-[#f5fbf7] p-3 border border-[#d2edd9]">
                <p className="font-bold text-emerald-700">{t('850 Voters Verified')}</p>
                <p className="mt-0.5 text-[#79736d]">{t('Ward 08 achieved 68% verification milestone!')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowNotificationModal(false)}
              className="mt-4 w-full rounded-xl bg-[#ea580c] py-2 text-xs font-semibold text-white hover:bg-[#d94e04]"
            >
              {t('Close')}
            </button>
          </div>
        </div>
      )}

      {/* View Map Modal */}
      {showMapModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          onClick={() => setShowMapModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#ebe5de] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#f0ece7] pb-3">
              <div className="flex items-center gap-2">
                <MapPin size={18} className="text-[#ea580c]" />
                <h3 className="text-sm font-bold text-[#282521]">{t('Ward Jurisdiction Map')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMapModal(false)}
                className="grid size-7 place-items-center rounded-full text-[#7a746d] hover:bg-[#f5f2ed]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-3 rounded-xl bg-[#fff6ee] p-4 text-center border border-[#fed7aa]">
              <div className="mb-2 grid size-12 mx-auto place-items-center rounded-2xl bg-[#ea580c] text-white">
                <MapPin size={24} />
              </div>
              <p className="font-bold text-[#282521]">{t('Ward 08 · Shankar Nagar / Riverside')}</p>
              <p className="mt-1 text-xs text-[#79736d]">
                {t('Booth PS-104 (Govt. Senior Secondary School) covers 1,250 registered electors.')}
              </p>
            </div>
            <Link
              href="/search"
              onClick={() => setShowMapModal(false)}
              className="mt-4 block w-full rounded-xl bg-[#ea580c] py-2 text-center text-xs font-semibold text-white hover:bg-[#d94e04]"
            >
              {t('Open Voter List for this Ward')}
            </Link>
          </div>
        </div>
      )}

      {/* Reports Modal */}
      {showReportsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          onClick={() => setShowReportsModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#ebe5de] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#f0ece7] pb-3">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-[#8b5cf6]" />
                <h3 className="text-sm font-bold text-[#282521]">{t('Voter Summary Report')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReportsModal(false)}
                className="grid size-7 place-items-center rounded-full text-[#7a746d] hover:bg-[#f5f2ed]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#f2efeb]">
                <span className="text-[#88817a]">{t('Total Registered Electors')}</span>
                <span className="font-bold text-[#282521]">1,250</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#f2efeb]">
                <span className="text-[#88817a]">{t('Verified Door-to-Door')}</span>
                <span className="font-bold text-emerald-700">850 (68%)</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#f2efeb]">
                <span className="text-[#88817a]">{t('Pending Field Visits')}</span>
                <span className="font-bold text-[#ea580c]">400 (32%)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReportsModal(false)}
              className="mt-4 w-full rounded-xl bg-[#ea580c] py-2 text-xs font-semibold text-white hover:bg-[#d94e04]"
            >
              {t('Done')}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar in Orange Theme (Home, Report, Search, Help, Profile) */}
      <BottomNav currentTab="home" />
    </main>
  )
}
