'use client'

import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import {
  Search,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Building,
  Phone,
  Mail,
  Award,
  CheckCircle2,
  Users,
  Vote,
  Sparkles,
} from 'lucide-react'
import { wards, voters } from '@/lib/voters-data'
import { useLanguage } from '@/components/LanguageProvider'

export default function ProfilePage() {
  const { t } = useLanguage()
  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-24 text-[#282521] md:pb-12">
      {/* Header Banner in Orange Theme */}
      <header className="relative bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] pb-20 pt-6 text-white sm:pb-24 sm:pt-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,214,152,0.26),transparent_46%)]" />
        <div className="relative mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur transition hover:bg-white/25 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <ArrowLeft size={16} />
              <span>{t('Back to Search')}</span>
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur sm:text-xs">
              <ShieldCheck size={13} /> {t('Official Elector Officer')}
            </span>
          </div>

          {/* Profile Hero Avatar & Name */}
          <div className="mt-6 flex items-center gap-4 sm:gap-5">
            <div className="avatar avatar-peach grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-bold shadow-md ring-2 ring-white/30 sm:size-20 sm:text-2xl">
              RV
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Rajesh Varma</h1>
                <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                  {t('BLO Active')}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-white/90 sm:text-sm">{t('Booth Level Officer • ECI Designated')}</p>
              <p className="font-mono text-xs text-white/80">ID: BLO-2024-DEL08</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Card Container */}
      <div className="relative mx-auto -mt-10 max-w-4xl px-4 sm:-mt-12 sm:px-6">
        <div className="space-y-4">
          {/* Quick Statistics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8c857e]">{t('Assigned Ward')}</p>
              <p className="mt-1 text-base font-bold text-[#d95424] sm:text-lg">{t('Ward 08')}</p>
              <p className="text-[11px] text-[#79736d]">{t('Riverside Zone')}</p>
            </div>
            <div className="rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8c857e]">{t('Electors')}</p>
              <p className="mt-1 text-base font-bold text-[#282521] sm:text-lg">{voters.length}</p>
              <p className="text-[11px] text-[#79736d]">{t('Active Voters')}</p>
            </div>
            <div className="rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8c857e]">{t('Verification')}</p>
              <p className="mt-1 text-base font-bold text-emerald-700 sm:text-lg">100%</p>
              <p className="text-[11px] text-emerald-600">{t('All Verified')}</p>
            </div>
            <div className="rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8c857e]">{t('Booth Station')}</p>
              <p className="mt-1 text-base font-bold text-[#282521] sm:text-lg">PS-104</p>
              <p className="text-[11px] text-[#79736d]">{t('Govt. Sr. Sec.')}</p>
            </div>
          </div>

          {/* Officer Details Card */}
          <div className="rounded-2xl border border-[#ebe7e1] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-bold text-[#282521] sm:text-base">{t('Duty & Jurisdiction Details')}</h2>
            <dl className="mt-3 divide-y divide-[#f2efeb] text-xs sm:text-sm">
              <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#88817a]">{t('Assembly Constituency')}</dt>
                <dd className="font-semibold text-[#282521]">{t('AC-42 Riverside Central')}</dd>
              </div>
              <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#88817a]">{t('Polling Station Name')}</dt>
                <dd className="font-medium text-[#282521]">{t('Government Senior Secondary School, Room 4')}</dd>
              </div>
              <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#88817a]">{t('Official Phone')}</dt>
                <dd className="font-medium text-[#282521]">{t('+91 98112 ••••• (Helpline: 1950)')}</dd>
              </div>
              <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#88817a]">{t('Official Email')}</dt>
                <dd className="font-medium text-[#282521]">blo.riverside08@eci.gov.in</dd>
              </div>
              <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#88817a]">{t('Electoral Roll Revision Date')}</dt>
                <dd className="font-medium text-emerald-700">{t('Updated Today (Live Synced)')}</dd>
              </div>
            </dl>
          </div>

          {/* Quick Action Link back to Voter Directory */}
          <div className="rounded-2xl border border-[#ebe7e1] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#282521]">{t('Quick Actions')}</h3>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <Link
                href="/search"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d95424] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
              >
                <Search size={14} />
                <span>{t('Open Voter Search')}</span>
              </Link>
              <Link
                href="/search"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ebe7e1] bg-[#faf8f5] px-4 py-2.5 text-xs font-semibold text-[#5a534c] transition hover:border-[#d95424]/40 hover:text-[#d95424]"
              >
                <Users size={14} />
                <span>{t('View All {count} Voters', { count: voters.length })}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (Home, Report, Search, Help, Profile) */}
      <BottomNav currentTab="profile" />
    </main>
  )
}
