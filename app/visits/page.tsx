'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Building,
  Calendar,
  CheckCircle2,
  MapPin,
  Phone,
  Search,
  User,
  X,
} from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive, useUserRole } from '@/components/RoleGuard'
import { normalizeUserRole } from '@/lib/api-client'
import { fieldExecutiveProfileQueryOptions } from '@/lib/field-executive-profile'
import {
  eventVisitsInfiniteQueryOptions,
  executiveEventsQueryOptions,
  prOfficeVisitsInfiniteQueryOptions,
} from '@/lib/field-executive-voters'

function displayValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const str = String(value).trim()
  return str === '' ? '—' : str
}

function formatIndianDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const raw = String(value).trim()
  if (!raw) return '—'
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw)
    ? raw.replace(' ', 'T')
    : raw
  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) return raw
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(parsed)
}

export default function VisitsListPage() {
  useRequireExecutive()
  const { t } = useLanguage()
  const storedRole = useUserRole()
  const profileQuery = useQuery(fieldExecutiveProfileQueryOptions)
  const currentRole = normalizeUserRole(profileQuery.data?.role) ?? storedRole

  const isPrRole = currentRole === 'pr_office_executive'
  const isEventRole = currentRole === 'event_executive'

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedEventId, setSelectedEventId] = useState('')
  const [dateMode, setDateMode] = useState<'single' | 'range'>('single')
  const [date, setDate] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search])

  const eventsQuery = useQuery(executiveEventsQueryOptions('', isEventRole))

  const prOfficeVisitsQuery = useInfiniteQuery(
    prOfficeVisitsInfiniteQueryOptions(
      {
        search: debouncedSearch,
        date: dateMode === 'single' ? date : undefined,
        startDate: dateMode === 'range' ? startDate : undefined,
        endDate: dateMode === 'range' ? endDate : undefined,
      },
      isPrRole,
    ),
  )

  const eventVisitsQuery = useInfiniteQuery(
    eventVisitsInfiniteQueryOptions(
      {
        search: debouncedSearch,
        eventId: selectedEventId || undefined,
        date: dateMode === 'single' ? date : undefined,
        startDate: dateMode === 'range' ? startDate : undefined,
        endDate: dateMode === 'range' ? endDate : undefined,
      },
      isEventRole,
    ),
  )

  const prVisits = prOfficeVisitsQuery.data?.pages.flatMap((page) => page.data) ?? []
  const prVisitsTotal =
    prOfficeVisitsQuery.data?.pages[0]?.pagination.total ?? prVisits.length

  const eventVisits = eventVisitsQuery.data?.pages.flatMap((page) => page.data) ?? []
  const eventVisitsTotal =
    eventVisitsQuery.data?.pages[0]?.pagination.total ?? eventVisits.length

  const activeTotal = isPrRole ? prVisitsTotal : eventVisitsTotal
  const hasFilters = Boolean(search || selectedEventId || date || startDate || endDate)

  const clearFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setSelectedEventId('')
    setDate('')
    setStartDate('')
    setEndDate('')
  }

  return (
    <div className="min-h-screen bg-[#f9f6f2] pb-24 text-[#282521]">
      {/* Top Hero Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#ea580c] via-[#d95424] to-[#b93e15] pb-16 pt-5 text-white sm:pb-20 sm:pt-7">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/25 sm:py-2 sm:text-sm"
            >
              <ArrowLeft size={15} />
              <span>{t('Back')}</span>
            </Link>
            <LanguageSwitcher onOrange />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                {isPrRole
                  ? t('PR Office Visitors')
                  : isEventRole
                    ? t('All Event Visits')
                    : t('Visits')}
              </h1>
              <p className="mt-1 text-xs text-white/85 sm:text-sm">
                {isPrRole
                  ? t('Search and filter voters who visited the PR office')
                  : isEventRole
                    ? t('Search and filter voters who attended events')
                    : t('View recorded visits')}
              </p>
            </div>
            {(isPrRole || isEventRole) && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold text-white backdrop-blur ring-1 ring-inset ring-white/30 sm:text-sm">
                {isPrRole ? <Building size={14} /> : <Calendar size={14} />}
                <span>
                  {activeTotal} {t('Visits')}
                </span>
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="relative mx-auto -mt-10 max-w-5xl px-3.5 sm:-mt-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-[0_12px_36px_rgba(54,42,30,0.06)] sm:rounded-3xl sm:p-6 md:p-8">
          {!isPrRole && !isEventRole ? (
            profileQuery.isPending ? (
              <div role="status" className="space-y-3">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-24 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7]"
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                <p className="text-sm font-semibold text-[#282521]">
                  {t('Visits list is available for PR Office and Event Executives only.')}
                </p>
                <Link
                  href="/"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#d95424] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#c34719]"
                >
                  <ArrowLeft size={14} />
                  <span>{t('Back to Home')}</span>
                </Link>
              </div>
            )
          ) : (
            <div className="space-y-5">
              {/* Search & Date Filter Bar */}
              <div className="min-w-0 overflow-hidden rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-3.5 sm:p-4">
                <div
                  className={`grid gap-3 ${
                    isEventRole ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
                  }`}
                >
                  <div className="relative min-w-0 sm:col-span-2">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a837c]"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={
                        isPrRole
                          ? t('Search by name, EPIC, mobile, ward, reason...')
                          : t('Search by voter, EPIC, mobile, event, ward...')
                      }
                      className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white py-2 pl-9 pr-3 text-xs text-[#282521] placeholder:text-[#9c958d] focus:border-[#d95424] focus:outline-none sm:text-sm"
                    />
                  </div>

                  {isEventRole && (
                    <div className="min-w-0">
                      <select
                        aria-label={t('Filter by event')}
                        value={selectedEventId}
                        onChange={(e) => setSelectedEventId(e.target.value)}
                        className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-2 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:text-sm"
                      >
                        <option value="">{t('All Events')}</option>
                        {(eventsQuery.data ?? []).map((ev) => (
                          <option key={ev.id} value={String(ev.id)}>
                            {ev.eventName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex min-w-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDateMode('single')}
                      className={`min-w-0 flex-1 truncate rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        dateMode === 'single'
                          ? 'bg-[#282521] text-white'
                          : 'border border-[#e3ddd5] bg-white text-[#6f6a64]'
                      }`}
                    >
                      {t('Single Date')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateMode('range')}
                      className={`min-w-0 flex-1 truncate rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        dateMode === 'range'
                          ? 'bg-[#282521] text-white'
                          : 'border border-[#e3ddd5] bg-white text-[#6f6a64]'
                      }`}
                    >
                      {t('Date Range')}
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  {dateMode === 'single' ? (
                    <input
                      type="date"
                      aria-label={t('Filter by date')}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:w-auto sm:text-sm"
                    />
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial">
                        <span className="shrink-0 text-xs font-medium text-[#7a746e]">
                          {t('From')}
                        </span>
                        <input
                          type="date"
                          aria-label={t('From date')}
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:w-auto sm:text-sm"
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial">
                        <span className="shrink-0 text-xs font-medium text-[#7a746e]">
                          {t('To')}
                        </span>
                        <input
                          type="date"
                          aria-label={t('To date')}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:w-auto sm:text-sm"
                        />
                      </div>
                    </>
                  )}

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs font-semibold text-[#d95424] transition hover:bg-[#fff7f0]"
                    >
                      <X size={13} />
                      {t('Clear Filters')}
                    </button>
                  )}
                </div>
              </div>

              {/* PR Office Visits List */}
              {isPrRole &&
                (prOfficeVisitsQuery.isPending ? (
                  <div role="status" className="space-y-3">
                    {[0, 1, 2].map((item) => (
                      <div
                        key={item}
                        className="h-24 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7]"
                      />
                    ))}
                  </div>
                ) : prOfficeVisitsQuery.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                  >
                    <span>{prOfficeVisitsQuery.error.message}</span>
                    <button
                      type="button"
                      onClick={() => void prOfficeVisitsQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  </div>
                ) : prVisits.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                    <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                      <Building size={21} />
                    </div>
                    <p className="text-sm font-semibold text-[#282521]">
                      {t('No PR office visits found')}
                    </p>
                    <p className="mt-1 text-xs text-[#89837b]">
                      {t('Try adjusting your search or date filter.')}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                      {prVisits.map((visit) => (
                        <article
                          key={visit.id}
                          className="min-w-0 overflow-hidden rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 transition hover:border-[#d95424]/40 sm:p-5"
                        >
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/voter/${visit.voterId}`}
                                className="block truncate text-sm font-bold text-[#282521] hover:text-[#d95424] hover:underline sm:text-base"
                              >
                                {displayValue(visit.fullName)}
                              </Link>
                              <p className="mt-0.5 truncate text-xs font-medium text-[#7a746e]">
                                {t('EPIC')}: {displayValue(visit.epicNumber)}
                                {visit.wardNo !== null && ` • ${t('Ward')} ${visit.wardNo}`}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2.5 py-0.5 text-[11px] font-bold text-[#c4491c]">
                              {visit.totalPrVisitCount} {t('Visits')}
                            </span>
                          </div>

                          <div className="mt-2.5 min-w-0 space-y-1 text-xs text-[#6f6a64]">
                            {visit.reason && (
                              <p className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg bg-white px-2.5 py-1 font-semibold text-[#282521] ring-1 ring-inset ring-[#e8e2da]">
                                <span className="break-words">{t(visit.reason)}</span>
                              </p>
                            )}
                            {visit.mobile && (
                              <p className="flex min-w-0 items-center gap-1.5">
                                <Phone size={13} className="shrink-0 text-[#8a837c]" />
                                <span className="truncate">{visit.mobile}</span>
                              </p>
                            )}
                            {visit.addressLine && (
                              <p className="flex min-w-0 items-center gap-1.5">
                                <MapPin size={13} className="shrink-0 text-[#8a837c]" />
                                <span className="truncate">{visit.addressLine}</span>
                              </p>
                            )}
                            {visit.executiveName && (
                              <p className="flex min-w-0 items-center gap-1.5">
                                <User size={13} className="shrink-0 text-[#8a837c]" />
                                <span className="truncate">{visit.executiveName}</span>
                              </p>
                            )}
                            {visit.visitedAt && (
                              <p className="flex min-w-0 items-center gap-1.5 font-medium text-emerald-700">
                                <CheckCircle2 size={13} className="shrink-0" />
                                <span className="truncate">
                                  {t('Visited on')}: {formatIndianDateTime(visit.visitedAt)}
                                </span>
                              </p>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>

                    {prOfficeVisitsQuery.hasNextPage && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => void prOfficeVisitsQuery.fetchNextPage()}
                          disabled={prOfficeVisitsQuery.isFetchingNextPage}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#e3ddd5] bg-white px-5 py-2.5 text-xs font-semibold text-[#282521] shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] disabled:opacity-50 sm:text-sm"
                        >
                          {prOfficeVisitsQuery.isFetchingNextPage ? t('Loading...') : t('Load More')}
                        </button>
                      </div>
                    )}
                  </>
                ))}

              {/* Event Visits List */}
              {isEventRole &&
                (eventVisitsQuery.isPending ? (
                  <div role="status" className="space-y-3">
                    {[0, 1, 2].map((item) => (
                      <div
                        key={item}
                        className="h-24 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7]"
                      />
                    ))}
                  </div>
                ) : eventVisitsQuery.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                  >
                    <span>{eventVisitsQuery.error.message}</span>
                    <button
                      type="button"
                      onClick={() => void eventVisitsQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  </div>
                ) : eventVisits.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                    <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                      <Calendar size={21} />
                    </div>
                    <p className="text-sm font-semibold text-[#282521]">
                      {t('No event visits found')}
                    </p>
                    <p className="mt-1 text-xs text-[#89837b]">
                      {t('Try adjusting your search or date filter.')}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                      {eventVisits.map((visit) => (
                        <article
                          key={visit.id}
                          className="min-w-0 overflow-hidden rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 transition hover:border-[#d95424]/40 sm:p-5"
                        >
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/voter/${visit.voterId}`}
                                className="block truncate text-sm font-bold text-[#282521] hover:text-[#d95424] hover:underline sm:text-base"
                              >
                                {displayValue(visit.fullName)}
                              </Link>
                              <p className="mt-0.5 truncate text-xs font-medium text-[#7a746e]">
                                {t('EPIC')}: {displayValue(visit.epicNumber)}
                                {visit.wardNo !== null && ` • ${t('Ward')} ${visit.wardNo}`}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2.5 py-0.5 text-[11px] font-bold text-[#c4491c]">
                              {visit.eventVisitCount} {t('Visits')}
                            </span>
                          </div>

                          <div className="mt-2.5 min-w-0 space-y-1 text-xs text-[#6f6a64]">
                            <p className="flex min-w-0 items-center gap-1.5 font-semibold text-[#282521]">
                              <Calendar size={13} className="shrink-0 text-[#d95424]" />
                              <span className="truncate">{visit.eventName}</span>
                            </p>
                            {(visit.place || visit.location) && (
                              <p className="flex min-w-0 items-center gap-1.5">
                                <MapPin size={13} className="shrink-0 text-[#8a837c]" />
                                <span className="truncate">
                                  {[visit.place, visit.location].filter(Boolean).join(' • ')}
                                </span>
                              </p>
                            )}
                            {visit.mobile && (
                              <p className="flex min-w-0 items-center gap-1.5">
                                <Phone size={13} className="shrink-0 text-[#8a837c]" />
                                <span className="truncate">{visit.mobile}</span>
                              </p>
                            )}
                            {visit.visitedAt && (
                              <p className="flex min-w-0 items-center gap-1.5 font-medium text-emerald-700">
                                <CheckCircle2 size={13} className="shrink-0" />
                                <span className="truncate">
                                  {t('Visited on')}: {formatIndianDateTime(visit.visitedAt)}
                                </span>
                              </p>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>

                    {eventVisitsQuery.hasNextPage && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => void eventVisitsQuery.fetchNextPage()}
                          disabled={eventVisitsQuery.isFetchingNextPage}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#e3ddd5] bg-white px-5 py-2.5 text-xs font-semibold text-[#282521] shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] disabled:opacity-50 sm:text-sm"
                        >
                          {eventVisitsQuery.isFetchingNextPage ? t('Loading...') : t('Load More')}
                        </button>
                      </div>
                    )}
                  </>
                ))}
            </div>
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
