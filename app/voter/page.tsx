'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  Clock3,
  HeartPulse,
  Home,
  MapPin,
  Menu,
  Music2,
  Search,
  Trees,
  Trophy,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireVoter } from '@/components/RoleGuard'
import { getBackendUrl, getVoterAuthHeaders } from '@/lib/api-client'
import {
  visitVoterEvent,
  voterEventsPaginatedQueryOptions,
  voterMeQueryOptions,
} from '@/lib/voter-auth'

interface VoterEvent {
  id?: number | string
  day: string
  formattedDate?: string
  category: string
  title: string
  location: string
  time: string
  description: string
  artwork: string
  imageUrl?: string | null
  isVisited?: boolean
  categoryStyle: string
  icon: LucideIcon
}

const upcomingEvents: VoterEvent[] = [
  {
    day: '14',
    category: 'Sports',
    title: 'PCMC Olympiad – Badminton',
    location: 'PCMC Sports Complex, Nigdi',
    time: '9:00 AM – 5:00 PM',
    description: 'Join local players for a friendly community badminton tournament.',
    artwork: 'from-[#0c7272] via-[#198a80] to-[#a5d7c3]',
    categoryStyle: 'bg-[#e85b22]',
    icon: Trophy,
  },
  {
    day: '16',
    category: 'Health',
    title: 'Mega Blood Donation Camp',
    location: 'Yashwantrao Chavan Auditorium',
    time: '9:00 AM – 3:00 PM',
    description: 'Take part in a community blood donation drive and help save lives.',
    artwork: 'from-[#ffd5d1] via-[#f39a91] to-[#a91522]',
    categoryStyle: 'bg-[#dd3d32]',
    icon: HeartPulse,
  },
  {
    day: '18',
    category: 'Social',
    title: 'Swachh PCMC Abhiyan',
    location: 'Thergaon Chowk',
    time: '7:00 AM – 9:00 AM',
    description: 'Join neighbors for a morning clean-up and community care drive.',
    artwork: 'from-[#e8d18c] via-[#76a96a] to-[#257d69]',
    categoryStyle: 'bg-[#3d9862]',
    icon: Trees,
  },
  {
    day: '21',
    category: 'Cultural',
    title: 'Yuva Sanskritik Mahotsav',
    location: 'Morwadi Ground',
    time: '6:00 PM – 10:00 PM',
    description: 'Enjoy an evening of performances celebrating local arts and culture.',
    artwork: 'from-[#171c69] via-[#693795] to-[#dd5b8d]',
    categoryStyle: 'bg-[#793ac4]',
    icon: Music2,
  },
]

function AuthenticatedEventImage({ src, alt }: { src: string; alt: string }) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let createdUrl: string | null = null

    fetch(src, { headers: getVoterAuthHeaders() })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!active || !blob) return
        createdUrl = URL.createObjectURL(blob)
        setObjectUrl(createdUrl)
      })
      .catch(() => {})

    return () => {
      active = false
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [src])

  if (!objectUrl) return null
  return <img src={objectUrl} alt={alt} className="h-full w-full object-contain object-center" />
}

export default function VoterHomePage() {
  useRequireVoter()
  const voterMeQuery = useQuery(voterMeQueryOptions)
  const { t } = useLanguage()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [selectedEvent, setSelectedEvent] = useState<VoterEvent | null>(null)
  const [visitedEvents, setVisitedEvents] = useState<Record<string, boolean>>({})
  const [activeEventTab, setActiveEventTab] = useState<'upcoming' | 'visited'>('upcoming')
  const [showMenu, setShowMenu] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const eventsQuery = useQuery(
    voterEventsPaginatedQueryOptions({
      search: debouncedSearch,
      fromDate,
      toDate,
      page,
      limit: 8,
    }),
  )

  const queryClient = useQueryClient()
  const visitMutation = useMutation({
    mutationFn: visitVoterEvent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['voter-events'] })
    },
  })
  const SelectedEventIcon = selectedEvent?.icon
  const backendEvents: VoterEvent[] = (eventsQuery.data?.data ?? []).map((ev) => {
    const rawEventDate = ev.eventDate?.trim() || ''
    const [dateSegment, timeSegment] = rawEventDate.includes(',')
      ? rawEventDate.split(',').map((part) => part.trim())
      : [rawEventDate, '']
    const parsedDate = rawEventDate ? new Date(rawEventDate) : null
    const isValidDate = Boolean(parsedDate && !Number.isNaN(parsedDate.getTime()))
    const formattedDate =
      dateSegment ||
      (isValidDate && parsedDate
        ? parsedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
        : '')
    const formattedTime =
      ev.startTime?.trim() ||
      timeSegment ||
      (isValidDate && parsedDate && rawEventDate.includes('T')
        ? parsedDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : '')
    const dayMatch = formattedDate.match(/\b(\d{1,2})\b/)
    const day =
      dayMatch?.[1]?.padStart(2, '0') ??
      (isValidDate && parsedDate ? String(parsedDate.getDate()).padStart(2, '0') : '—')

    return {
      id: ev.id,
      day,
      formattedDate,
      category: ev.category || 'Event',
      title: ev.title || ev.eventName || ev.name || 'Community Event',
      location: ev.location || 'Ward',
      time: formattedTime,
      description: ev.description || '',
      artwork: 'from-[#0c7272] via-[#198a80] to-[#a5d7c3]',
      imageUrl: ev.imageUrl
        ? ev.imageUrl.startsWith('http')
          ? ev.imageUrl
          : getBackendUrl(ev.imageUrl.replace(/^\/api/, ''))
        : null,
      isVisited: Boolean(ev.isVisited),
      categoryStyle: 'bg-[#e85b22]',
      icon: CalendarDays,
    }
  })
  const sourceEvents = backendEvents.length > 0 || debouncedSearch || fromDate || toDate ? backendEvents : upcomingEvents
  const visibleEvents = sourceEvents.filter((event) =>
    activeEventTab === 'visited'
      ? Boolean(event.isVisited || visitedEvents[event.title])
      : !event.isVisited && !visitedEvents[event.title],
  )
  const pagination = eventsQuery.data?.pagination

  return (
    <main className="min-h-dvh bg-[#faf8f6] px-2.5 py-2.5 text-[#172033] sm:px-4 sm:py-4">
      <div className="mx-auto max-w-[1440px]">
        <header className="relative z-20 mb-4">
          <nav
            aria-label={t('Mobile navigation bar')}
            className="relative flex items-center justify-between rounded-2xl border border-white/80 bg-white/90 p-1.5 shadow-sm backdrop-blur-md"
          >
            <Link
              href="/voter"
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
              onClick={() => {
                setShowMenu((show) => !show)
                setShowNotifications(false)
              }}
              aria-label={t('Open menu')}
              aria-expanded={showMenu}
              className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] hover:border-[#ea580c]/40 hover:bg-[#fff7f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-48 rounded-xl border border-[#ebe5de] bg-white p-1.5 text-sm shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#282521] transition hover:bg-[#fff7f0] hover:text-[#ea580c]"
                >
                  <Home size={15} aria-hidden="true" />
                  <span>{t('Home')}</span>
                </button>
                <Link
                  href="/voter/profile"
                  onClick={() => setShowMenu(false)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#282521] transition hover:bg-[#fff7f0] hover:text-[#ea580c]"
                >
                  <User size={15} aria-hidden="true" />
                  <span>{t('Profile')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false)
                    setShowNotifications(true)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#282521] transition hover:bg-[#fff7f0] hover:text-[#ea580c]"
                >
                  <Bell size={15} aria-hidden="true" />
                  <span>{t('Notification')}</span>
                </button>
              </div>
            )}

            {showNotifications && (
              <div
                role="status"
                className="absolute right-0 top-[calc(100%+8px)] z-30 w-72 rounded-xl border border-[#ebe5de] bg-white p-4 text-sm shadow-xl"
              >
                <p className="font-bold text-[#282521]">{t('Upcoming Events')}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#6b7280]">
                  {t('New community events are available to explore.')}
                </p>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="mt-3 text-xs font-semibold text-[#e95508] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
                >
                  {t('Close')}
                </button>
              </div>
            )}
          </nav>
        </header>

        <section id="events" aria-labelledby="events-heading" className="pb-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-[#fff0e4] text-[#f36d16]">
                <CalendarDays size={23} aria-hidden="true" />
              </div>
              <div>
                <h2 id="events-heading" className="text-lg font-extrabold tracking-tight sm:text-xl">
                  {t('Events')}
                </h2>
                <p className="text-xs text-[#6b7280]">
                  {t('Browse upcoming events or view the ones you have visited.')}
                </p>
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label={t('Event filters')}
            className="mb-4 grid w-full grid-cols-2 rounded-full bg-[#f0eff3] p-1"
          >
            <button
              type="button"
              aria-pressed={activeEventTab === 'upcoming'}
              onClick={() => setActiveEventTab('upcoming')}
              className={`min-h-10 rounded-full px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900] sm:px-6 sm:text-sm ${
                activeEventTab === 'upcoming'
                  ? 'bg-white text-[#e95508] shadow-sm'
                  : 'text-[#6b7280] hover:text-[#172033]'
              }`}
            >
              {t('Upcoming Events')}
            </button>
            <button
              type="button"
              aria-pressed={activeEventTab === 'visited'}
              onClick={() => setActiveEventTab('visited')}
              className={`min-h-10 rounded-full px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900] sm:px-6 sm:text-sm ${
                activeEventTab === 'visited'
                  ? 'bg-white text-[#e95508] shadow-sm'
                  : 'text-[#6b7280] hover:text-[#172033]'
              }`}
            >
              {t('Visited Events')}
            </button>
          </div>

          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9a9087]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Search events...')}
                className="h-9 w-full rounded-xl border border-[#e7e2dc] bg-white pl-9 pr-3 text-xs text-[#282521] outline-none focus:border-[#e85b22]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                }}
                aria-label={t('From date')}
                className="h-9 rounded-xl border border-[#e7e2dc] bg-white px-2.5 text-xs text-[#282521] outline-none focus:border-[#e85b22]"
              />
              <span className="text-xs text-[#9a9087]">–</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                }}
                aria-label={t('To date')}
                className="h-9 rounded-xl border border-[#e7e2dc] bg-white px-2.5 text-xs text-[#282521] outline-none focus:border-[#e85b22]"
              />
            </div>
          </div>

          {eventsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4" aria-busy="true">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-[#eee8e2] bg-white p-3 shadow-sm"
                >
                  <div className="h-24 w-full animate-pulse rounded-lg bg-[#ece6df]" />
                  <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-[#ece6df]" />
                  <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-[#f2ede7]" />
                </div>
              ))}
            </div>
          ) : visibleEvents.length > 0 ? (
            <div id="event-list" className="grid scroll-mt-4 grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
              {visibleEvents.map((event) => {
                const EventIcon = event.icon

                return (
                  <article
                    key={event.title}
                    className="overflow-hidden rounded-xl border border-[#eee8e2] bg-white shadow-[0_3px_12px_rgba(40,30,20,0.08)] transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div
                      className={`relative flex h-24 items-center justify-center overflow-hidden bg-gradient-to-br ${event.artwork}`}
                    >
                      {event.imageUrl ? (
                        <AuthenticatedEventImage src={event.imageUrl} alt={event.title} />
                      ) : null}
                      <div
                        aria-hidden="true"
                        className="absolute -left-5 -top-9 size-36 rounded-full border-[18px] border-white/10"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -bottom-12 -right-5 size-40 rounded-full bg-black/10"
                      />
                      <EventIcon
                        aria-hidden="true"
                        className="relative z-10 size-14 text-white drop-shadow-md"
                        strokeWidth={1.7}
                      />
                      <span
                        className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-sm ${event.categoryStyle}`}
                      >
                        {t(event.category)}
                      </span>
                      <div className="absolute left-2.5 top-2 grid size-10 place-content-center rounded-lg bg-white text-center shadow-md">
                        <span className="text-base font-black leading-none text-[#e95508]">{event.day}</span>
                        <span className="mt-0.5 text-[9px] font-bold leading-none text-[#6b7280]">
                          {t('Dec')}
                        </span>
                      </div>
                    </div>

                    <div className="p-3">
                      <h3 className="truncate text-[13px] font-extrabold text-[#172033]">
                        {t(event.title)}
                      </h3>
                      <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-[#5b6472]">
                        <MapPin size={12} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">{t(event.location)}</span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#5b6472]">
                        <Clock3 size={12} className="shrink-0" aria-hidden="true" />
                        {t(event.time)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(event)}
                        className="mt-2 inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-[#ff7900] px-2.5 text-[10px] font-semibold text-[#e95508] transition hover:bg-[#fff6ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900]"
                      >
                        {t('View Details')}
                        <ArrowRight size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p
              role="status"
              className="rounded-xl border border-dashed border-[#e7ddd4] bg-white px-4 py-10 text-center text-sm text-[#6b7280]"
            >
              {activeEventTab === 'visited'
                ? t('You have not marked any events as visited yet.')
                : t('There are no upcoming events right now.')}
            </p>
          )}
        </section>
      </div>

      {selectedEvent && SelectedEventIcon && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedEvent(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setSelectedEvent(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-details-title"
            aria-describedby="event-details-description"
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div
              className={`relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br ${selectedEvent.artwork}`}
            >
              {selectedEvent.imageUrl ? (
                <AuthenticatedEventImage src={selectedEvent.imageUrl} alt={selectedEvent.title} />
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute -left-5 -top-10 size-44 rounded-full border-[20px] border-white/10"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-16 -right-4 size-48 rounded-full bg-black/10"
                  />
                  <SelectedEventIcon
                    aria-hidden="true"
                    className="relative z-10 size-20 text-white drop-shadow-lg"
                    strokeWidth={1.5}
                  />
                </>
              )}
              <span
                className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold text-white ${selectedEvent.categoryStyle}`}
              >
                {t(selectedEvent.category)}
              </span>
              <button
                type="button"
                aria-label={t('Close event details')}
                onClick={() => setSelectedEvent(null)}
                className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/35 text-white transition hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="p-5">
              <h2 id="event-details-title" className="text-xl font-extrabold text-[#172033]">
                {t(selectedEvent.title)}
              </h2>
              <p
                id="event-details-description"
                className="mt-2 text-sm leading-relaxed text-[#5b6472]"
              >
                {t(selectedEvent.description)}
              </p>
              <div className="mt-4 space-y-2 border-t border-[#eee8e2] pt-4 text-sm text-[#4b5563]">
                <p className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-[#e95508]" aria-hidden="true" />
                  {selectedEvent.formattedDate || `${selectedEvent.day} ${t('Dec')}`}
                </p>
                {selectedEvent.time ? (
                  <p className="flex items-center gap-2">
                    <Clock3 size={16} className="text-[#e95508]" aria-hidden="true" />
                    {t(selectedEvent.time)}
                  </p>
                ) : null}
                <p className="flex items-center gap-2">
                  <MapPin size={16} className="text-[#e95508]" aria-hidden="true" />
                  {t(selectedEvent.location)}
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(selectedEvent.isVisited || visitedEvents[selectedEvent.title]) || visitMutation.isPending}
                onClick={() => {
                  setVisitedEvents((current) => ({
                    ...current,
                    [selectedEvent.title]: true,
                  }))
                  if (selectedEvent.id !== undefined) {
                    visitMutation.mutate(selectedEvent.id)
                  }
                }}
                className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f36d16] px-4 text-sm font-bold text-white transition hover:bg-[#df5b0d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f36d16] disabled:cursor-default disabled:bg-emerald-600"
              >
                {selectedEvent.isVisited || visitedEvents[selectedEvent.title] ? (
                  <>
                    <Check size={17} aria-hidden="true" />
                    {t('Visited')}
                  </>
                ) : (
                  t('Mark as Visited')
                )}
              </button>
            </div>
          </section>
        </div>
      )}
      {showProfileModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProfileModal(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#eee8e2] pb-3">
              <h2 className="text-base font-extrabold text-[#172033]">{t('Profile')}</h2>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                aria-label={t('Close')}
                className="rounded-lg p-1 text-[#6b7280] hover:bg-[#faf8f6]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm text-[#374151]">
              <p>
                <span className="font-semibold text-[#172033]">{t('Name')}:</span>{' '}
                {voterMeQuery.data?.fullName || '—'}
              </p>
              <p>
                <span className="font-semibold text-[#172033]">{t('Voter ID')}:</span>{' '}
                {voterMeQuery.data?.epicNumber || '—'}
              </p>
              <p>
                <span className="font-semibold text-[#172033]">{t('Ward')}:</span>{' '}
                {voterMeQuery.data?.wardName || voterMeQuery.data?.wardNo || '—'}
              </p>
              <p>
                <span className="font-semibold text-[#172033]">{t('Party')}:</span>{' '}
                {voterMeQuery.data?.partyName || voterMeQuery.data?.partyCode || '—'}
              </p>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
