'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import BottomNav from '@/components/BottomNav'
import { FieldExecutiveWelcome } from '@/components/FieldExecutiveWelcome'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive, useUserRole } from '@/components/RoleGuard'
import { ThemedDropdown } from '@/components/ThemedDropdown'
import { normalizeUserRole } from '@/lib/api-client'
import {
  FieldExecutiveAssembliesError,
  fieldExecutiveAssembliesQueryOptions,
  getAssemblySlug,
} from '@/lib/field-executive-assemblies'
import {
  FieldExecutivePartyError,
  fieldExecutivePartyQueryOptions,
} from '@/lib/field-executive-party'
import { fieldExecutiveProfileQueryOptions } from '@/lib/field-executive-profile'
import {
  executiveDailyVisitsTrendQueryOptions,
  executiveWardVoterStatusCountsQueryOptions,
  FieldExecutiveReportError,
  fieldExecutiveVoterCountsQueryOptions,
} from '@/lib/field-executive-reports'
import { FieldExecutiveVotersError } from '@/lib/field-executive-voters'
import { statusColors } from '@/lib/voter-status'
import {
  Bell,
  Menu,
  Search,
  Users,
  MapPin,
  FileText,
  ShieldCheck,
  ArrowRight,
  X,
} from 'lucide-react'

export default function HomePage() {
  useRequireExecutive()
  const { language, t } = useLanguage()
  const [showMenu, setShowMenu] = useState(false)
  const [showNotificationModal, setShowNotificationModal] = useState(false)
  const [showReportsModal, setShowReportsModal] = useState(false)
  const [selectedWard, setSelectedWard] = useState('')

  useEffect(() => {
    if (!showMenu) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowMenu(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [showMenu])

  const storedRole = useUserRole()
  const profileQuery = useQuery(fieldExecutiveProfileQueryOptions)
  const currentRole = normalizeUserRole(profileQuery.data?.role) ?? storedRole
  const isDailyTrendRole =
    currentRole === 'pr_office_executive' || currentRole === 'event_executive'

  const dailyTrendQuery = useQuery(executiveDailyVisitsTrendQueryOptions(isDailyTrendRole))
  const voterCountsQuery = useQuery(fieldExecutiveVoterCountsQueryOptions())
  const partyQuery = useQuery(fieldExecutivePartyQueryOptions)
  const assembliesQuery = useQuery(fieldExecutiveAssembliesQueryOptions())

  const voterCountsData = voterCountsQuery.data
  const wardOptions = (partyQuery.data?.wards ?? []).flatMap((ward) => {
    const wardNo =
      ward.wardNo !== undefined && ward.wardNo !== null
        ? String(ward.wardNo).trim()
        : ''
    const wardName = ward.wardName?.trim() || (wardNo ? `Ward ${wardNo}` : '')
    if (!wardNo && !wardName) return []

    const wardContext = [
      ward.pollingBooth?.trim(),
      ward.constituency?.trim(),
      ward.city?.trim(),
    ]
      .filter((value): value is string => Boolean(value))
      .join(' · ')

    return [{
      value: String(ward.id ?? `${wardNo}::${wardName}`),
      label: wardName,
      wardNo,
      wardName,
      voterCount: ward.voterCount,
      context: wardContext,
    }]
  })
  const selectedWardOption =
    wardOptions.find((ward) => ward.value === selectedWard) ?? wardOptions[0]
  const wardVoterStatusQuery = useQuery(
    executiveWardVoterStatusCountsQueryOptions({
      wardNo: selectedWardOption?.wardNo,
      wardName: selectedWardOption?.wardName,
    }),
  )
  const wardVoterStatus = wardVoterStatusQuery.data
  const assemblyConstituencies = assembliesQuery.data ?? []
  const isAssembliesAuthError =
    assembliesQuery.isError &&
    assembliesQuery.error instanceof FieldExecutiveAssembliesError &&
    assembliesQuery.error.status === 401
  const totalVotersCount = voterCountsData?.totalVotersCount
  const visitedVotersCount = voterCountsData?.visitedVotersCount
  const supportsPercent = voterCountsData?.supportsPercent
  const chartMax = Math.max(
    5,
    ...statusColors.map((color) => wardVoterStatus?.colorCounts[color.id] ?? 0),
  )
  const chartWidth = 360
  const chartHeight = 210
  const plotLeft = 44
  const plotRight = 354
  const plotTop = 24
  const plotBottom = 142
  const plotHeight = plotBottom - plotTop
  const groupWidth = (plotRight - plotLeft) / statusColors.length
  const chartTickFractions = [1, 0.75, 0.5, 0.25, 0]
  const numberLocale = language === 'mr' ? 'mr-IN' : 'en-IN'
  const formatCount = (value: number) => value.toLocaleString(numberLocale)
  const isPartyAuthError =
    partyQuery.isError &&
    partyQuery.error instanceof FieldExecutivePartyError &&
    partyQuery.error.status === 401
  const isWardVoterStatusAuthError =
    wardVoterStatusQuery.isError &&
    wardVoterStatusQuery.error instanceof FieldExecutiveVotersError &&
    wardVoterStatusQuery.error.status === 401
  const isDailyTrendAuthError =
    dailyTrendQuery.isError &&
    dailyTrendQuery.error instanceof FieldExecutiveReportError &&
    dailyTrendQuery.error.status === 401
  const dailyTrend = dailyTrendQuery.data
  const dailyTrendItems = dailyTrend?.trend ?? []
  const dailyTrendMax = Math.max(5, ...dailyTrendItems.map((item) => item.count))
  const dailyTrendGroupWidth =
    dailyTrendItems.length > 0 ? (plotRight - plotLeft) / dailyTrendItems.length : plotRight - plotLeft
  const dailyTrendPoints = dailyTrendItems.map((item, index) => {
    const x = plotLeft + dailyTrendGroupWidth * (index + 0.5)
    const height = (item.count / dailyTrendMax) * plotHeight
    const y = plotBottom - height
    return { ...item, x, y, height }
  })

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-16">
      {/* Mobile Shell Container - Edge to edge hero, centered max-w-md on desktop */}
      <div className="relative mx-auto max-w-md bg-[#f8f7f5]">
        {/* Mobile Top Navbar overlaid on Hero Image: Organization logo (left) + Hamburger menu (right) */}
        <header className="absolute inset-x-0 top-0 z-30 px-3 pt-[max(env(safe-area-inset-top),8px)] sm:px-3.5 sm:pt-2.5">
          <div>
            <nav
              aria-label={t('Mobile navigation bar')}
              className="flex items-center justify-between rounded-2xl border border-white/80 bg-white/90 p-1.5 shadow-sm backdrop-blur-md"
            >
              <Link
                href="/"
                aria-label={t('Shivsena')}
                className="flex min-w-0 items-center gap-2 rounded-xl py-1 pl-1 pr-2"
              >
                <Image
                  src="/shivsenaLogo.png"
                  alt=""
                  width={64}
                  height={64}
                  className="size-12 shrink-0 rounded-xl object-contain"
                />
                <span className="truncate text-sm font-bold leading-tight text-[#282521]">
                  {t('Shivsena')}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setShowMenu((open) => !open)}
                aria-label={t('Open menu')}
                aria-expanded={showMenu}
                aria-haspopup="dialog"
                className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] hover:border-[#ea580c]/40 hover:bg-[#fff7f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
            </nav>
          </div>
        </header>

        {/* 1. Hero Section: Full-width banner matching natural image aspect ratio */}
        <div className="relative z-0 w-full overflow-hidden bg-white">
          <div className="relative w-full pt-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/Hero.jpeg"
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

            {/* All Assembly Constituency Section */}
            <section aria-label={t('All Assembly Constituency')}>
              <div className="overflow-hidden rounded-2xl border border-[#ebe5de] bg-white shadow-sm">
                {/* Orange Card Header */}
                <div className="flex items-center justify-between bg-gradient-to-r from-[#f27b32] to-[#ea580c] px-4 py-2.5 text-white">
                  <div className="flex items-center gap-2">
                    <MapPin size={16} aria-hidden="true" />
                    <span className="text-xs font-bold sm:text-sm">
                      {t('All Assembly Constituency')}
                    </span>
                  </div>
                  <Link
                    href="/wards"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 hover:text-white sm:text-xs"
                  >
                    <span>{t('View All')}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                {/* Card Content */}
                {assembliesQuery.isPending ? (
                  <div className="divide-y divide-[#f0ece7]" role="status" aria-label={t('Loading assemblies...')}>
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 animate-pulse rounded-xl bg-[#f1ece6]" />
                          <div className="h-3.5 w-40 animate-pulse rounded bg-[#f1ece6]" />
                        </div>
                        <div className="h-6 w-20 animate-pulse rounded-lg bg-[#f1ece6]" />
                      </div>
                    ))}
                  </div>
                ) : assembliesQuery.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 px-4 py-3.5 text-xs text-rose-700"
                  >
                    <span>{assembliesQuery.error.message}</span>
                    {isAssembliesAuthError ? (
                      <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                        {t('Login')}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void assembliesQuery.refetch()}
                        className="shrink-0 cursor-pointer font-bold text-[#d95424] hover:underline"
                      >
                        {t('Retry')}
                      </button>
                    )}
                  </div>
                ) : assemblyConstituencies.length === 0 ? (
                  <p className="px-4 py-4 text-center text-xs text-[#7a746d]">
                    {t('No assemblies found')}
                  </p>
                ) : (
                  <div className="divide-y divide-[#f0ece7]">
                    {assemblyConstituencies.map((constituency) => (
                      <Link
                        key={constituency.id}
                        href={`/assembly-constituency/${getAssemblySlug(constituency)}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#fff7f0]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#fff0e6] text-[#ea580c]">
                            <MapPin size={15} aria-hidden="true" />
                          </div>
                          <span className="truncate text-xs font-bold text-[#282521] sm:text-sm">
                            {constituency.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#f8f5f1] px-2.5 py-1.5">
                          <Users size={13} className="text-[#ea580c]" aria-hidden="true" />
                          <span className="text-xs font-extrabold text-[#282521]">
                            {formatCount(constituency.voterCount)}
                          </span>
                          <span className="text-[11px] font-medium text-[#7a746d]">
                            {t('Voters')}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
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

            {isDailyTrendRole ? (
              <section
                aria-labelledby="daily-visits-trend-heading"
                className="overflow-hidden rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2
                      id="daily-visits-trend-heading"
                      className="text-sm font-bold tracking-tight text-[#282521] sm:text-base"
                    >
                      {currentRole === 'pr_office_executive'
                        ? t('PR Office Visits Trend')
                        : t('Event Visits Trend')}
                    </h2>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#817970] sm:text-xs">
                      {currentRole === 'pr_office_executive'
                        ? t('Day-wise PR office visits (Sun – Sat)')
                        : t('Day-wise event visits (Sun – Sat)')}
                    </p>
                  </div>
                  <Link
                    href="/visits"
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#f0dfd2] bg-[#fff7f0] px-3 py-1.5 text-xs font-semibold text-[#d95424] transition hover:bg-[#ffe9dc] sm:text-sm"
                  >
                    <span>{t('View Details')}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>

                <div className="mt-3 w-full">
                  {dailyTrendQuery.isPending ? (
                    <div
                      role="status"
                      aria-label={t('Loading daily visit trend')}
                      className="h-[180px] w-full animate-pulse rounded-xl bg-[#f5f2ed]"
                    />
                  ) : dailyTrendQuery.isError ? (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
                    >
                      <span>{dailyTrendQuery.error.message}</span>
                      {isDailyTrendAuthError ? (
                        <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                          {t('Login')}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void dailyTrendQuery.refetch()}
                          className="shrink-0 font-bold text-[#d95424] hover:underline"
                        >
                          {t('Retry')}
                        </button>
                      )}
                    </div>
                  ) : (
                    <svg
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="block h-auto w-full"
                      role="img"
                      aria-labelledby="daily-visits-trend-svg-title"
                      aria-describedby="daily-visits-trend-svg-description"
                    >
                      <title id="daily-visits-trend-svg-title">
                        {currentRole === 'pr_office_executive'
                          ? t('PR Office Visits Trend')
                          : t('Event Visits Trend')}
                      </title>
                      <desc id="daily-visits-trend-svg-description">
                        {currentRole === 'pr_office_executive'
                          ? t('Day-wise PR office visits (Sun – Sat)')
                          : t('Day-wise event visits (Sun – Sat)')}
                      </desc>

                      {chartTickFractions.map((fraction) => {
                        const tick = Math.round(dailyTrendMax * fraction)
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
                              className="fill-[#9a938b] text-[10px]"
                            >
                              {formatCount(tick)}
                            </text>
                          </g>
                        )
                      })}

                      <text
                        x={12}
                        y={(plotTop + plotBottom) / 2}
                        textAnchor="middle"
                        transform={`rotate(-90 12 ${(plotTop + plotBottom) / 2})`}
                        className="fill-[#79736d] text-[10px] font-semibold"
                      >
                        {t('Number of Visits')}
                      </text>

                      {dailyTrendPoints.map((point) => (
                        <g key={point.day}>
                          {point.count > 0 && (
                            <rect
                              x={point.x - Math.min(28, dailyTrendGroupWidth * 0.5) / 2}
                              y={point.y}
                              width={Math.min(28, dailyTrendGroupWidth * 0.5)}
                              height={point.height}
                              rx="4"
                              fill="#fed7aa"
                            >
                              <title>
                                {`${t(point.day)}: ${formatCount(point.count)}`}
                              </title>
                            </rect>
                          )}
                          <text
                            x={point.x}
                            y={plotBottom + 18}
                            textAnchor="middle"
                            className="fill-[#344054] text-[10px] font-semibold"
                          >
                            {t(point.shortDay)}
                          </text>
                        </g>
                      ))}

                      {dailyTrendPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#ea580c"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={dailyTrendPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                        />
                      )}

                      {dailyTrendPoints.map((point) => (
                        <g key={`${point.day}-dot`}>
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="3.5"
                            fill="#ea580c"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          >
                            <title>
                              {`${t(point.day)}: ${formatCount(point.count)}`}
                            </title>
                          </circle>
                          <text
                            x={point.x}
                            y={Math.max(12, point.y - 7)}
                            textAnchor="middle"
                            className="fill-[#282521] text-[9px] font-bold"
                          >
                            {formatCount(point.count)}
                          </text>
                        </g>
                      ))}
                    </svg>
                  )}
                </div>

                {dailyTrend && (
                  <div
                    aria-live="polite"
                    className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fae4d4] bg-[#fff7f0] px-3 py-2.5"
                  >
                    <p className="text-xs font-semibold text-[#5f5952]">{t('Total Visits')}</p>
                    <strong className="text-sm text-[#282521]">
                      {formatCount(dailyTrend.totalVisits)}
                    </strong>
                  </div>
                )}
              </section>
            ) : (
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
                    {t('Voter count by color in selected ward')}
                  </p>
                </div>
                <ThemedDropdown
                  label={t('Select Ward')}
                  placeholder={t('Select Ward')}
                  value={selectedWardOption?.value ?? ''}
                  options={wardOptions.map((ward) => ({
                    value: ward.value,
                    label: ward.label,
                    dotClass: 'bg-[#ea580c]',
                  }))}
                  onChange={setSelectedWard}
                  disabled={partyQuery.isPending || partyQuery.isError || wardOptions.length === 0}
                  containerClassName="w-full sm:w-48"
                  triggerClassName="w-full justify-between"
                  menuClassName="w-56"
                />
              </div>

              {partyQuery.isError && (
                <div
                  role="alert"
                  className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
                >
                  <span>{partyQuery.error.message}</span>
                  {isPartyAuthError ? (
                    <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                      {t('Login')}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void partyQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  )}
                </div>
              )}

              <div className="mt-3 w-full">
                {partyQuery.isPending ? (
                  <div
                    role="status"
                    aria-label={t('Loading ward-wise voter status')}
                    className="h-[180px] w-full animate-pulse rounded-xl bg-[#f5f2ed]"
                  />
                ) : partyQuery.isError ? null : wardOptions.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8a837c]">
                    {t('No wards are assigned to this account.')}
                  </p>
                ) : wardVoterStatusQuery.isPending ? (
                  <div
                    role="status"
                    aria-label={t('Loading ward-wise voter status')}
                    className="h-[180px] w-full animate-pulse rounded-xl bg-[#f5f2ed]"
                  />
                ) : wardVoterStatusQuery.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
                  >
                    <span>{wardVoterStatusQuery.error.message}</span>
                    {isWardVoterStatusAuthError ? (
                      <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                        {t('Login')}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void wardVoterStatusQuery.refetch()}
                        className="shrink-0 font-bold text-[#d95424] hover:underline"
                      >
                        {t('Retry')}
                      </button>
                    )}
                  </div>
                ) : !wardVoterStatus || wardVoterStatus.totalVoters === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8a837c]">
                    {t('No voter records found for this ward.')}
                  </p>
                ) : (
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="block h-auto w-full"
                    role="img"
                    aria-labelledby="ward-voter-status-svg-title"
                    aria-describedby="ward-voter-status-svg-description"
                  >
                    <title id="ward-voter-status-svg-title">{t('Ward-wise Voter Status')}</title>
                    <desc id="ward-voter-status-svg-description">
                      {t('Voter count by color in selected ward')}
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
                            className="fill-[#9a938b] text-[10px]"
                          >
                            {formatCount(tick)}
                          </text>
                        </g>
                      )
                    })}

                    <text
                      x={12}
                      y={(plotTop + plotBottom) / 2}
                      textAnchor="middle"
                      transform={`rotate(-90 12 ${(plotTop + plotBottom) / 2})`}
                      className="fill-[#79736d] text-[10px] font-semibold"
                    >
                      {t('Number of Voters')}
                    </text>

                    {statusColors.map((color, index) => {
                      const centerX = plotLeft + groupWidth * (index + 0.5)
                      const value = wardVoterStatus.colorCounts[color.id] ?? 0
                      const height = (value / chartMax) * plotHeight
                      const y = plotBottom - height
                      return (
                        <g key={color.id}>
                          {value > 0 && (
                            <rect
                              x={centerX - Math.min(36, groupWidth * 0.55) / 2}
                              y={y}
                              width={Math.min(36, groupWidth * 0.55)}
                              height={height}
                              rx="4"
                              fill={color.hex}
                              stroke={color.id === 'white' ? '#a8a29e' : 'none'}
                              strokeWidth={color.id === 'white' ? 1 : 0}
                            >
                              <title>
                                {t('{status}: {count}', {
                                  status: t(color.name),
                                  count: formatCount(value),
                                })}
                              </title>
                            </rect>
                          )}
                          <text
                            x={centerX - 2}
                            y={plotBottom + 17}
                            textAnchor="start"
                            transform={`rotate(45 ${centerX - 2} ${plotBottom + 17})`}
                            className="fill-[#344054] text-[9px] font-semibold"
                          >
                            {t(color.name)}
                          </text>
                        </g>
                      )
                    })}
                  </svg>
                )}
              </div>
              {wardVoterStatus && wardVoterStatus.totalVoters > 0 && (
                <div
                  aria-live="polite"
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fae4d4] bg-[#fff7f0] px-3 py-2.5"
                >
                  <p className="text-xs font-semibold text-[#5f5952]">
                    {t('Voters in selected ward')}
                  </p>
                  <strong className="text-sm text-[#282521]">
                    {formatCount(wardVoterStatus.totalVoters)}
                  </strong>
                </div>
              )}
              {wardVoterStatus && wardVoterStatus.unclassifiedVoters > 0 && (
                <p className="mt-2 border-t border-[#f0ece7] pt-2.5 text-[10px] leading-relaxed text-[#89837b]">
                  {t('{count} voters have no recognized status color and are not included.', {
                    count: formatCount(wardVoterStatus.unclassifiedVoters),
                  })}
                </p>
              )}
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Slide-in Right Side Drawer Menu */}
      <div
        aria-hidden={!showMenu}
        className={`fixed inset-0 z-50 transition-opacity duration-300 ease-out ${
          showMenu
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setShowMenu(false)}
          className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        />

        {/* Drawer Panel */}
        <aside
          role="dialog"
          aria-modal={showMenu}
          aria-label={t('Open menu')}
          className={`absolute inset-y-0 right-0 flex w-72 max-w-[82vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showMenu ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#f0ece7] px-4 py-3.5 pt-[max(env(safe-area-inset-top),14px)]">
            <div className="flex min-w-0 items-center gap-2">
              <Image
                src="/shivsenaLogo.png"
                alt=""
                width={40}
                height={40}
                className="size-9 shrink-0 rounded-lg object-contain"
              />
              <span className="truncate text-sm font-bold text-[#282521]">
                {t('Shivsena')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowMenu(false)}
              aria-label={t('Close')}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] transition hover:border-[#ea580c]/40 hover:bg-[#fff7f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label={t('Open menu')} className="flex-1 overflow-y-auto p-3">
            <div className="space-y-1">
              <Link
                href="/advance-search"
                tabIndex={showMenu ? 0 : -1}
                onClick={() => setShowMenu(false)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#282521] transition hover:bg-[#fff7f0] hover:text-[#ea580c]"
              >
                <Search size={18} className="shrink-0 text-[#ea580c]" aria-hidden="true" />
                <span>{t('Advance Search')}</span>
              </Link>
              <Link
                href="/assembly-constituency"
                tabIndex={showMenu ? 0 : -1}
                onClick={() => setShowMenu(false)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#282521] transition hover:bg-[#fff7f0] hover:text-[#ea580c]"
              >
                <MapPin size={18} className="shrink-0 text-[#ea580c]" aria-hidden="true" />
                <span>{t('Assembly Constituency')}</span>
              </Link>
            </div>

            <div className="my-2.5 border-t border-[#f0ece7]" role="separator" />

            <button
              type="button"
              tabIndex={showMenu ? 0 : -1}
              onClick={() => {
                setShowMenu(false)
                setShowNotificationModal(true)
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-[#282521] transition hover:bg-[#fff7f0] hover:text-[#ea580c]"
            >
              <span className="flex items-center gap-3">
                <Bell size={18} className="shrink-0 text-[#ea580c]" aria-hidden="true" />
                <span>{t('Notification')}</span>
              </span>
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full bg-[#ea580c]"
              />
            </button>
          </nav>
        </aside>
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
