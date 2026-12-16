'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'
import { ThemedDropdown } from '@/components/ThemedDropdown'
import { getStoredUserRole, normalizeUserRole } from '@/lib/api-client'
import { fieldExecutivePartyQueryOptions } from '@/lib/field-executive-party'
import { fieldExecutiveProfileQueryOptions } from '@/lib/field-executive-profile'
import {
  FieldExecutiveReportError,
  fieldExecutiveReportStatsQueryOptions,
  fieldExecutiveVisitsTrendQueryOptions,
  fieldExecutiveWardProgressQueryOptions,
} from '@/lib/field-executive-reports'

type Period = 'today' | 'week' | 'month'

interface MetricData {
  visited: number
  pending: number
  trendLabels: string[]
  trendValues: number[] // 0 to 100 relative or absolute visit counts
  hourlyLabels: string[]
  hourlyValues: number[]
}

const PERIOD_METRICS: Record<Period, MetricData> = {
  today: {
    visited: 85,
    pending: 35,
    trendLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    trendValues: [20, 32, 48, 85, 78],
    hourlyLabels: ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM'],
    hourlyValues: [14, 28, 18, 35, 22],
  },
  week: {
    visited: 580,
    pending: 270,
    trendLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    trendValues: [55, 72, 88, 110, 135, 120, 95],
    hourlyLabels: ['Morning', 'Noon', 'Evening'],
    hourlyValues: [220, 140, 220],
  },
  month: {
    visited: 850,
    pending: 400,
    trendLabels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
    trendValues: [180, 240, 310, 420],
    hourlyLabels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    hourlyValues: [180, 240, 310, 420],
  },
}

interface WardOptionMeta {
  value: string
  wardName: string
  wardNo: string
  label: string
}

export default function ReportPage() {
  const { t } = useLanguage()
  const profileQuery = useQuery(fieldExecutiveProfileQueryOptions)
  const currentRole = normalizeUserRole(profileQuery.data?.role) ?? getStoredUserRole()
  const reportHeading =
    currentRole === 'pr_office_executive'
      ? t('PR Office Visit Report')
      : currentRole === 'event_executive'
        ? t('Event Visit Report')
        : t('Field Executive Report')
  const [period, setPeriod] = useState<Period>('today')
  const [activePoint, setActivePoint] = useState<number | null>(3) // Default highlighted Thu
  const [selectedWard, setSelectedWard] = useState('all')

  const partyQuery = useQuery(fieldExecutivePartyQueryOptions)

  const wardOptions = useMemo<WardOptionMeta[]>(() => {
    const assigned = partyQuery.data?.wards ?? []
    return assigned
      .map((ward) => {
        const wardNo =
          ward.wardNo !== undefined && ward.wardNo !== null ? String(ward.wardNo).trim() : ''
        const wardName =
          ward.wardName?.trim() || (wardNo ? `Ward ${wardNo}` : '')
        if (!wardName && !wardNo) return null
        const value = `${wardNo}::${wardName}`
        return {
          value,
          wardName,
          wardNo,
          label: wardName,
        }
      })
      .filter((item): item is WardOptionMeta => item !== null)
  }, [partyQuery.data?.wards])

  const selectedWardMeta = useMemo(
    () => wardOptions.find((option) => option.value === selectedWard) ?? null,
    [wardOptions, selectedWard],
  )

  const reportFilters = useMemo(
    () => ({
      ...(selectedWardMeta
        ? {
            wardName: selectedWardMeta.wardName,
            wardNo: selectedWardMeta.wardNo,
          }
        : {}),
      ...(currentRole === 'pr_office_executive'
        ? { visitType: 'pr_office' as const }
        : currentRole === 'event_executive'
          ? { visitType: 'event' as const }
          : {}),
    }),
    [selectedWardMeta, currentRole],
  )

  const statsQuery = useQuery(fieldExecutiveReportStatsQueryOptions(reportFilters))
  const visitsTrendQuery = useQuery(
    fieldExecutiveVisitsTrendQueryOptions(reportFilters),
  )
  const wardProgressQuery = useQuery(
    fieldExecutiveWardProgressQueryOptions(reportFilters),
  )

  const stats = statsQuery.data
  const areaProgress = visitsTrendQuery.data ?? []
  const wardProgress = wardProgressQuery.data ?? []
  const isStatsAuthError =
    statsQuery.isError &&
    statsQuery.error instanceof FieldExecutiveReportError &&
    statsQuery.error.status === 401
  const isVisitsTrendAuthError =
    visitsTrendQuery.isError &&
    visitsTrendQuery.error instanceof FieldExecutiveReportError &&
    visitsTrendQuery.error.status === 401
  const isWardProgressAuthError =
    wardProgressQuery.isError &&
    wardProgressQuery.error instanceof FieldExecutiveReportError &&
    wardProgressQuery.error.status === 401

  // Calculate SVG line coordinates for the Visit Trend chart from /api/field-executives/reports/visits-trend
  const svgWidth = 340
  const svgHeight = 110
  const paddingX = 22
  const paddingY = 16
  const innerWidth = svgWidth - paddingX * 2
  const innerHeight = svgHeight - paddingY * 2

  const maxVal = Math.max(...areaProgress.map((item) => item.visitedCount), 1) * 1.15
  const points = areaProgress.map((item, idx) => {
    const x =
      areaProgress.length === 1
        ? svgWidth / 2
        : paddingX + (idx / (areaProgress.length - 1)) * innerWidth
    const y = svgHeight - paddingY - (item.visitedCount / maxVal) * innerHeight
    return {
      x,
      y,
      val: item.visitedCount,
      label: item.name,
      shortLabel: item.name.split(',')[0].trim() || item.name,
    }
  })

  const safeActivePoint =
    points.length === 0
      ? null
      : activePoint !== null && activePoint < points.length
        ? activePoint
        : 0

  const linePointsStr = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const areaPathD =
    points.length > 0
      ? `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} ` +
        points
          .slice(1)
          .map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)},${svgHeight - 4} L ${points[0].x.toFixed(1)},${svgHeight - 4} Z`
      : ''

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#182230] md:pb-16">
      {/* Mobile Shell Container */}
      <div className="mx-auto max-w-md bg-[#f8f7f5]">
        {/* Top Header matching reference image */}
        <header className="px-4 pt-5 pb-3">
          <div className="flex items-center justify-between">
            {/* Filled Bar Chart Icon & Reports Title */}
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 24 24" className="size-6 fill-[#ea580c]" aria-hidden="true">
                <rect x="3.5" y="14" width="4" height="8" rx="2" />
                <rect x="10" y="8" width="4" height="14" rx="2" />
                <rect x="16.5" y="2" width="4" height="20" rx="2" />
              </svg>
              <h1 className="text-xl font-black tracking-tight text-[#101828]">{t('Reports')}</h1>
            </div>

            <ThemedDropdown
              label={t('Select Ward')}
              placeholder={t('Select Ward')}
              value={selectedWard}
              options={[
                { value: 'all', label: t('All Wards'), dotClass: 'bg-[#ea580c]' },
                ...wardOptions.map((ward) => ({
                  value: ward.value,
                  label: ward.label,
                  dotClass: 'bg-[#ea580c]',
                })),
              ]}
              onChange={setSelectedWard}
              containerClassName="w-40"
              triggerClassName="w-full justify-between"
              menuClassName="w-56"
            />
          </div>

          {/* Period Filter Pills (Today, This Week, This Month) */}
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPeriod('today')
                setActivePoint(3)
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                period === 'today'
                  ? 'bg-[#ea580c] text-white shadow-sm'
                  : 'bg-[#eeeaec] text-[#475467] hover:bg-[#e4dfe2]'
              }`}
            >
              {t('Today')}
            </button>

            <button
              type="button"
              onClick={() => {
                setPeriod('week')
                setActivePoint(4)
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                period === 'week'
                  ? 'bg-[#ea580c] text-white shadow-sm'
                  : 'bg-[#eeeaec] text-[#475467] hover:bg-[#e4dfe2]'
              }`}
            >
              {t('This Week')}
            </button>

            <button
              type="button"
              onClick={() => {
                setPeriod('month')
                setActivePoint(2)
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                period === 'month'
                  ? 'bg-[#ea580c] text-white shadow-sm'
                  : 'bg-[#eeeaec] text-[#475467] hover:bg-[#e4dfe2]'
              }`}
            >
              {t('This Month')}
            </button>
          </div>
        </header>

        <div className="space-y-4 px-4 pt-1">
          {/* 3 Metric Cards matching reference image */}
          <section className="grid grid-cols-3 gap-2.5 sm:gap-3" aria-label={t('Summary KPI Cards')}>
            {/* 1. Total Voters Card (Peach/Orange tint) */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#faeade] bg-[#fff8f2] px-2 py-3.5 text-center shadow-xs transition hover:shadow-sm">
              <div className="mb-2 grid size-9 place-items-center rounded-full bg-[#fde9d7]/70">
                <svg viewBox="0 0 24 24" className="size-5 fill-[#ea580c]" aria-hidden="true">
                  <circle cx="12" cy="7" r="3.2" />
                  <path d="M7 19c0-2.8 2.2-5 5-5s5 2.2 5 5v1H7v-1z" />
                  <circle cx="5" cy="8.8" r="2.4" />
                  <path d="M1.5 19c0-2 1.6-3.6 3.6-3.6.7 0 1.4.2 1.9.6-.5.9-.9 2-.9 3v1h-4.6v-1z" />
                  <circle cx="19" cy="8.8" r="2.4" />
                  <path d="M17.9 19c0-1-.4-2.1-.9-3 .5-.4 1.2-.6 1.9-.6 2 0 3.6 1.6 3.6 3.6v1h-4.6v-1z" />
                </svg>
              </div>
              <p className="text-lg font-black tracking-tight text-[#101828] sm:text-xl">
                {stats ? stats.totalVoters : '—'}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#667085]">{t('Total Voters')}</p>
            </div>

            {/* 2. Visited Card (Mint/Green tint) */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#dcf2e3] bg-[#f4fbf6] px-2 py-3.5 text-center shadow-xs transition hover:shadow-sm">
              <div className="mb-2 grid size-9 place-items-center rounded-full bg-[#d7f5e1]">
                <div className="grid size-6 place-items-center rounded-full bg-[#16a34a] text-white shadow-xs">
                  <svg viewBox="0 0 20 20" fill="none" className="size-3.5 stroke-white stroke-[3]" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="4.5 10.5 8 14 15.5 6.5" />
                  </svg>
                </div>
              </div>
              <p className="text-lg font-black tracking-tight text-[#101828] sm:text-xl">
                {stats ? stats.visitedVoters : '—'}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#667085]">{t('Visited')}</p>
            </div>

            {/* 3. Pending Card (Lavender/Purple tint) */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#ede4fb] bg-[#faf7fe] px-2 py-3.5 text-center shadow-xs transition hover:shadow-sm">
              <div className="mb-2 grid size-9 place-items-center rounded-full bg-[#eee5fc]">
                <div className="grid size-6 place-items-center rounded-full bg-[#8b5cf6] text-white shadow-xs">
                  <svg viewBox="0 0 20 20" fill="none" className="size-3.5 stroke-white stroke-[2.8]" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="10 5.5 10 10.2 13.5 12" />
                  </svg>
                </div>
              </div>
              <p className="text-lg font-black tracking-tight text-[#101828] sm:text-xl">
                {stats ? stats.pendingVoters : '—'}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#667085]">{t('Pending')}</p>
            </div>
          </section>
          {statsQuery.isPending && (
            <p role="status" className="-mt-2 text-[11px] text-[#8a837c]">
              {t('Loading report statistics...')}
            </p>
          )}
          {statsQuery.isError && (
            <div role="alert" className="-mt-1 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <span>{statsQuery.error.message}</span>
              {isStatsAuthError ? (
                <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                  {t('Login')}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => void statsQuery.refetch()}
                  className="shrink-0 font-bold text-[#d95424] hover:underline"
                >
                  {t('Retry')}
                </button>
              )}
            </div>
          )}

          {/* Visit Trend Line & Area Chart Card */}
          <section className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-xs" aria-label={t('Visit Trend Graph')}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="shrink-0 text-sm font-bold tracking-tight text-[#101828]">{t('Visit Trend')}</h2>
              {safeActivePoint !== null && points[safeActivePoint] && (
                <span className="truncate text-xs font-bold text-[#ea580c]">
                  {points[safeActivePoint].label}: {points[safeActivePoint].val} {t('visits')}
                </span>
              )}
            </div>

            {/* SVG Area & Line Chart */}
            <div className="relative mt-2 overflow-hidden rounded-xl border border-[#f0ece7] bg-[#faf8f5]/60 p-2">
              {visitsTrendQuery.isPending ? (
                <div className="h-[110px] w-full animate-pulse rounded-lg bg-[#f2eeea]" role="status" aria-label={t('Loading visit trend')} />
              ) : points.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8a837c]">
                  {t('No visit trend data available.')}
                </p>
              ) : (
                <>
                  <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto select-none overflow-visible">
                    <defs>
                      {/* Subtle orange gradient fill under curve */}
                      <linearGradient id="trendOrangeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ea580c" stopOpacity="0.25" />
                        <stop offset="85%" stopColor="#ea580c" stopOpacity="0.03" />
                        <stop offset="100%" stopColor="#ea580c" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal subtle grid lines */}
                    <line x1={paddingX} y1={25} x2={svgWidth - paddingX} y2={25} stroke="#ece7e1" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1={paddingX} y1={55} x2={svgWidth - paddingX} y2={55} stroke="#ece7e1" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1={paddingX} y1={85} x2={svgWidth - paddingX} y2={85} stroke="#ece7e1" strokeWidth="1" strokeDasharray="3 3" />

                    {/* Filled Gradient Area under line */}
                    {points.length > 1 && <path d={areaPathD} fill="url(#trendOrangeGrad)" />}

                    {/* Continuous Orange Line */}
                    {points.length > 1 && (
                      <polyline
                        points={linePointsStr}
                        fill="none"
                        stroke="#ea580c"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Clickable/Interactive Orange Circular Data Points */}
                    {points.map((pt, idx) => {
                      const isSelected = safeActivePoint === idx

                      return (
                        <g key={`${pt.label}-${idx}`} className="cursor-pointer" onClick={() => setActivePoint(idx)}>
                          {/* Invisible larger hit target */}
                          <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />

                          {/* Highlight pulse halo when active */}
                          {isSelected && (
                            <circle cx={pt.x} cy={pt.y} r="8" fill="#ea580c" fillOpacity="0.25" className="animate-pulse" />
                          )}

                          {/* Visible orange dot with white ring */}
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isSelected ? 5.5 : 4.5}
                            fill="#ea580c"
                            stroke="#ffffff"
                            strokeWidth="2"
                            className="transition-all"
                          />
                        </g>
                      )
                    })}
                  </svg>

                  {/* X-axis Labels */}
                  <div className="flex justify-between gap-1 px-2 pt-1.5 text-[10px] font-semibold text-[#667085]">
                    {points.map((pt, idx) => (
                      <button
                        key={`${pt.label}-${idx}`}
                        type="button"
                        onClick={() => setActivePoint(idx)}
                        title={pt.label}
                        className={`min-w-0 truncate transition ${safeActivePoint === idx ? 'font-bold text-[#ea580c]' : 'hover:text-[#101828]'}`}
                      >
                        {pt.shortLabel}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Area Wise Progress Section matching reference image */}
          <section className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-xs" aria-label={t('Area Wise Progress')}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-tight text-[#101828]">{t('Area Wise Progress')}</h2>
              <span className="text-[11px] font-semibold text-[#ea580c]">
                {areaProgress.length} {areaProgress.length === 1 ? t('Area') : t('Areas')}
              </span>
            </div>

            <div className="mt-3.5 space-y-4">
              {visitsTrendQuery.isPending ? (
                <div className="space-y-3" role="status" aria-label={t('Loading area progress')}>
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="space-y-1.5">
                      <div className="flex justify-between">
                        <div className="h-3 w-36 animate-pulse rounded bg-[#f2eeea]" />
                        <div className="h-3 w-8 animate-pulse rounded bg-[#f2eeea]" />
                      </div>
                      <div className="h-2 w-full animate-pulse rounded-full bg-[#f2eeea]" />
                    </div>
                  ))}
                </div>
              ) : visitsTrendQuery.isError ? (
                <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  <span>{visitsTrendQuery.error.message}</span>
                  {isVisitsTrendAuthError ? (
                    <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                      {t('Login')}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void visitsTrendQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  )}
                </div>
              ) : areaProgress.length === 0 ? (
                <p className="text-xs text-[#8a837c]">
                  {t('No area progress available.')}
                </p>
              ) : (
                areaProgress.map((area, index) => {
                  const clampedPercentage = Math.max(0, Math.min(100, area.percentage))

                  return (
                    <div key={`${area.name}-${index}`}>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#101828]">{area.name}</span>
                        <span className="text-[#101828]">{area.percentage}%</span>
                      </div>
                      {/* Orange Progress Bar */}
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#f2eeea]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f27b32] to-[#ea580c] transition-all duration-500"
                          style={{ width: `${clampedPercentage}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-[#8a837c]">
                        <span>
                          {area.visitedCount} {t('electors visited')}
                        </span>
                        <span>
                          {t('Target:')} {area.totalCount}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>

          {/* Ward Wise Progress Section */}
          <section className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-xs" aria-label={t('Ward Wise Progress')}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-tight text-[#101828]">{t('Ward Wise Progress')}</h2>
              <span className="text-[11px] font-semibold text-[#ea580c]">
                {wardProgress.length} {wardProgress.length === 1 ? t('Ward') : t('Wards')}
              </span>
            </div>

            <div className="mt-3.5 space-y-4">
              {wardProgressQuery.isPending ? (
                <div className="space-y-3" role="status" aria-label={t('Loading ward progress')}>
                  {[0, 1].map((item) => (
                    <div key={item} className="space-y-1.5">
                      <div className="flex justify-between">
                        <div className="h-3 w-36 animate-pulse rounded bg-[#f2eeea]" />
                        <div className="h-3 w-8 animate-pulse rounded bg-[#f2eeea]" />
                      </div>
                      <div className="h-2 w-full animate-pulse rounded-full bg-[#f2eeea]" />
                    </div>
                  ))}
                </div>
              ) : wardProgressQuery.isError ? (
                <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  <span>{wardProgressQuery.error.message}</span>
                  {isWardProgressAuthError ? (
                    <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                      {t('Login')}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void wardProgressQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  )}
                </div>
              ) : wardProgress.length === 0 ? (
                <p className="text-xs text-[#8a837c]">
                  {t('No ward progress available.')}
                </p>
              ) : (
                wardProgress.map((ward) => {
                  const clampedPercentage = Math.max(0, Math.min(100, ward.percentage))

                  return (
                    <div key={String(ward.wardId)}>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#101828]">{ward.wardName}</span>
                        <span className="text-[#101828]">{ward.percentage}%</span>
                      </div>
                      {/* Orange Progress Bar */}
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#f2eeea]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f27b32] to-[#ea580c] transition-all duration-500"
                          style={{ width: `${clampedPercentage}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-[#8a837c]">
                        <span>
                          {ward.visitedVoters} {t('visited')} · {ward.pendingVoters} {t('pending')}
                        </span>
                        <span>
                          {t('Total:')} {ward.totalVoters}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>
        </div>
      </div>

      {/* 5-Item Bottom Navigation Bar */}
      <BottomNav currentTab="report" />
    </main>
  )
}
