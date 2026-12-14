'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, MapPin, Search } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive } from '@/components/RoleGuard'
import { fieldExecutivePartyQueryOptions } from '@/lib/field-executive-party'

export default function WardsPage() {
  useRequireExecutive()
  const { t } = useLanguage()
  const [filter, setFilter] = useState('')
  const partyQuery = useQuery(fieldExecutivePartyQueryOptions)

  const wards = useMemo(() => {
    const list = partyQuery.data?.wards ?? []
    const q = filter.trim().toLowerCase()
    return list
      .map((ward) => {
        const wardNo =
          ward.wardNo !== undefined && ward.wardNo !== null ? String(ward.wardNo).trim() : ''
        const wardName = ward.wardName?.trim() || (wardNo ? `Ward ${wardNo}` : '')
        return { id: ward.id, wardNo, wardName }
      })
      .filter((w) => Boolean(w.wardName))
      .filter(
        (w) =>
          !q ||
          w.wardName.toLowerCase().includes(q) ||
          w.wardNo.toLowerCase().includes(q),
      )
  }, [partyQuery.data?.wards, filter])

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-14">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ebe7e1] bg-white px-3 py-2 text-xs font-semibold text-[#282521] shadow-sm transition hover:border-[#d95424]/40 hover:text-[#d95424]"
          >
            <ArrowLeft size={15} />
            <span>{t('Back')}</span>
          </Link>
          <h1 className="text-base font-bold text-[#282521]">{t('All Assigned Wards')}</h1>
          <div className="w-16" />
        </div>

        <div className="relative mt-4">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a9087]"
          />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t('Search ward name or number...')}
            className="h-11 w-full rounded-xl border border-[#e7e2dc] bg-white pl-10 pr-4 text-sm text-[#282521] shadow-sm outline-none focus:border-[#d95424]"
          />
        </div>

        {partyQuery.isLoading ? (
          <div className="mt-4 space-y-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-16 animate-pulse rounded-2xl bg-[#ece6df]" />
            ))}
          </div>
        ) : wards.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {wards.map((ward) => {
              const params = new URLSearchParams()
              if (ward.wardNo) params.set('wardNo', ward.wardNo)
              params.set('wardName', ward.wardName)
              return (
                <Link
                  key={String(ward.id ?? `${ward.wardNo}-${ward.wardName}`)}
                  href={`/search?${params.toString()}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm transition hover:border-[#d95424]/40 hover:shadow-md"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff3ec] text-[#d95424]">
                      <MapPin size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#282521]">
                        {ward.wardName}
                      </p>
                      {ward.wardNo && (
                        <p className="text-xs text-[#8b857e]">
                          {t('Ward No.')} {ward.wardNo}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowRight size={16} className="shrink-0 text-[#9a9087]" />
                </Link>
              )
            })}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-[#e7e2dc] bg-white px-4 py-10 text-center text-sm text-[#8b857e]">
            {t('No wards found.')}
          </p>
        )}
      </div>

      <BottomNav currentTab="search" />
    </main>
  )
}
