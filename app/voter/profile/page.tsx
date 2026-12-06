'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import { useLanguage } from '@/components/LanguageProvider'
import { PwaInstallButton } from '@/components/PwaInstallButton'
import { useRequireVoter } from '@/components/RoleGuard'
import { logoutVoter, voterMeQueryOptions } from '@/lib/voter-auth'

export default function VoterProfilePage() {
  useRequireVoter()
  const { t } = useLanguage()
  const router = useRouter()
  const queryClient = useQueryClient()
  const voterQuery = useQuery(voterMeQueryOptions)
  const voter = voterQuery.data

  function handleLogout() {
    logoutVoter()
    queryClient.clear()
    router.replace('/login')
  }

  const details = [
    { label: t('Full Name'), value: voter?.fullName },
    { label: t('Voter ID'), value: voter?.epicNumber },
    { label: t('Voter Record ID'), value: voter?.id !== undefined ? String(voter.id) : undefined },
    { label: t('Ward Number'), value: voter?.wardNo },
    { label: t('Ward Name'), value: voter?.wardName },
    { label: t('Party Name'), value: voter?.partyName },
  ].filter((item) => Boolean(item.value))

  return (
    <main className="min-h-dvh bg-[#faf8f6] px-4 py-6 text-[#172033]">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/voter"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ebe5de] bg-white px-3 py-2 text-xs font-semibold text-[#282521] shadow-sm transition hover:border-[#ea580c]/40 hover:text-[#ea580c]"
          >
            <ArrowLeft size={15} />
            <span>{t('Back')}</span>
          </Link>
          <h1 className="text-base font-extrabold text-[#172033]">{t('Voter Profile')}</h1>
          <div className="w-16" />
        </div>

        <section className="rounded-2xl border border-[#eee8e2] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#fff3ec] text-[#ea580c]">
              <UserRound size={26} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold text-[#172033]">
                {voter?.fullName || t('Voter')}
              </h2>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#059669]">
                <ShieldCheck size={14} />
                <span>{voter?.epicNumber || '—'}</span>
              </p>
            </div>
          </div>

          {voterQuery.isLoading ? (
            <div className="mt-5 space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-10 animate-pulse rounded-xl bg-[#f3eee8]" />
              ))}
            </div>
          ) : (
            <dl className="mt-5 divide-y divide-[#f2ede7] rounded-xl border border-[#f2ede7] bg-[#fcfbfa] px-4">
              {details.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <dt className="text-xs font-medium text-[#6b7280]">{item.label}</dt>
                  <dd className="text-right font-semibold text-[#172033]">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <PwaInstallButton className="mt-4 w-full min-h-11 text-sm font-bold" />

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#f2c8bc] bg-[#fff5f2] px-4 text-sm font-bold text-[#b93815] transition hover:border-[#d95424] hover:bg-[#ffe9e2]"
          >
            <LogOut size={16} />
            <span>{t('Logout')}</span>
          </button>
        </section>
      </div>
    </main>
  )
}
