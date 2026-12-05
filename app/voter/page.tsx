'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  Clock3,
  HeartPulse,
  MapPin,
  Music2,
  Trees,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useLanguage } from '@/components/LanguageProvider'

interface VoterEvent {
  day: string
  category: string
  title: string
  location: string
  time: string
  description: string
  artwork: string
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

export default function VoterHomePage() {
  const { t } = useLanguage()
  const [selectedEvent, setSelectedEvent] = useState<VoterEvent | null>(null)
  const [visitedEvents, setVisitedEvents] = useState<Record<string, boolean>>({})
  const [activeEventTab, setActiveEventTab] = useState<'upcoming' | 'visited'>('upcoming')
  const [showNotifications, setShowNotifications] = useState(false)
  const SelectedEventIcon = selectedEvent?.icon
  const visibleEvents = upcomingEvents.filter((event) =>
    activeEventTab === 'visited'
      ? visitedEvents[event.title]
      : !visitedEvents[event.title],
  )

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
              onClick={() => setShowNotifications((show) => !show)}
              aria-label={t('View notifications')}
              aria-expanded={showNotifications}
              className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] hover:border-[#ea580c]/40 hover:bg-[#fff7f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ea580c]"
            >
              <Bell size={18} aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#ea580c] ring-2 ring-white"
              />
            </button>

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

          {visibleEvents.length > 0 ? (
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
              className={`relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br ${selectedEvent.artwork}`}
            >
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
                  {selectedEvent.day} {t('Dec')}
                </p>
                <p className="flex items-center gap-2">
                  <Clock3 size={16} className="text-[#e95508]" aria-hidden="true" />
                  {t(selectedEvent.time)}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin size={16} className="text-[#e95508]" aria-hidden="true" />
                  {t(selectedEvent.location)}
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(visitedEvents[selectedEvent.title])}
                onClick={() =>
                  setVisitedEvents((current) => ({
                    ...current,
                    [selectedEvent.title]: true,
                  }))
                }
                className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f36d16] px-4 text-sm font-bold text-white transition hover:bg-[#df5b0d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f36d16] disabled:cursor-default disabled:bg-emerald-600"
              >
                {visitedEvents[selectedEvent.title] ? (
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
    </main>
  )
}
