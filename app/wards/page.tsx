'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQueries, useQuery } from '@tanstack/react-query'
import { AlertCircle, ArrowLeft, ArrowRight, MapPin, Search, Users } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive } from '@/components/RoleGuard'
import {
  FieldExecutiveAssembliesError,
  fieldExecutiveAssembliesQueryOptions,
  fieldExecutiveAssemblyWardsQueryOptions,
} from '@/lib/field-executive-assemblies'

export default function WardsPage() {
  useRequireExecutive()
  const { language, t } = useLanguage()
  const [filter, setFilter] = useState('')
  const [selectedAssemblyId, setSelectedAssemblyId] = useState<number | 'all'>('all')

  const numberLocale = language === 'mr' ? 'mr-IN' : 'en-IN'
  const formatCount = (value: number) => value.toLocaleString(numberLocale)

  const assembliesQuery = useQuery(fieldExecutiveAssembliesQueryOptions())
  const assemblies = assembliesQuery.data ?? []

  const wardQueries = useQueries({
    queries: assemblies.map((assembly) =>
      fieldExecutiveAssemblyWardsQueryOptions(assembly.id),
    ),
  })

  const visibleAssemblies = useMemo(() => {
    if (selectedAssemblyId === 'all') return assemblies
    return assemblies.filter((a) => a.id === selectedAssemblyId)
  }, [assemblies, selectedAssemblyId])

  const groupedWards = useMemo(() => {
    const q = filter.trim().toLowerCase()

    return visibleAssemblies.map((assembly) => {
      const idx = assemblies.findIndex((a) => a.id === assembly.id)
      const queryResult = wardQueries[idx]
      const rawWards = queryResult?.data?.data ?? []

      const filteredWards = q
        ? rawWards.filter(
            (ward) =>
              ward.wardName.toLowerCase().includes(q) ||
              (ward.wardNameMr?.toLowerCase().includes(q) ?? false) ||
              ward.wardNo.toLowerCase().includes(q) ||
              (ward.pollingBooth?.toLowerCase().includes(q) ?? false),
          )
        : rawWards

      return {
        assembly,
        wards: filteredWards,
        isPending: queryResult?.isPending ?? true,
        isError: queryResult?.isError ?? false,
        error: queryResult?.error ?? null,
        refetch: queryResult?.refetch,
      }
    })
  }, [visibleAssemblies, assemblies, wardQueries, filter])

  const isAuthError =
    assembliesQuery.isError &&
    assembliesQuery.error instanceof FieldExecutiveAssembliesError &&
    assembliesQuery.error.status === 401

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

        {/* Assembly Filter Tabs */}
        {assemblies.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedAssemblyId('all')}
              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedAssemblyId === 'all'
                  ? 'bg-[#ea580c] text-white shadow-sm'
                  : 'border border-[#e7e2dc] bg-white text-[#5a534c] hover:border-[#ea580c]/40'
              }`}
            >
              {t('All')}
            </button>
            {assemblies.map((assembly) => (
              <button
                key={assembly.id}
                type="button"
                onClick={() => setSelectedAssemblyId(assembly.id)}
                className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedAssemblyId === assembly.id
                    ? 'bg-[#ea580c] text-white shadow-sm'
                    : 'border border-[#e7e2dc] bg-white text-[#5a534c] hover:border-[#ea580c]/40'
                }`}
              >
                {assembly.name}
              </button>
            ))}
          </div>
        )}

        <div className="relative mt-3">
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

        {assembliesQuery.isPending ? (
          <div className="mt-4 space-y-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-16 animate-pulse rounded-2xl bg-[#ece6df]" />
            ))}
          </div>
        ) : assembliesQuery.isError ? (
          <div
            role="alert"
            className="mt-4 flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50 px-4 py-8 text-center text-xs text-rose-700"
          >
            <AlertCircle size={24} className="mb-2 text-rose-600" aria-hidden="true" />
            <p className="font-semibold">{assembliesQuery.error.message}</p>
            {isAuthError ? (
              <Link
                href="/login"
                className="mt-3 inline-flex items-center rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#d94e04]"
              >
                {t('Login')}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void assembliesQuery.refetch()}
                className="mt-3 inline-flex cursor-pointer items-center rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#d94e04]"
              >
                {t('Retry')}
              </button>
            )}
          </div>
        ) : groupedWards.length > 0 ? (
          <div className="mt-5 space-y-6">
            {groupedWards.map((group) => (
              <section key={group.assembly.id}>
                <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                  <h2 className="text-sm font-extrabold text-[#282521]">
                    {group.assembly.name}
                  </h2>
                  <span className="text-xs font-semibold text-[#ea580c]">
                    {formatCount(group.wards.length)} {t('Wards')}
                  </span>
                </div>

                {group.isPending ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="h-16 animate-pulse rounded-2xl bg-[#ece6df]" />
                    ))}
                  </div>
                ) : group.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                  >
                    <span>{group.error?.message ?? t('Could not load wards.')}</span>
                    {group.refetch && (
                      <button
                        type="button"
                        onClick={() => void group.refetch?.()}
                        className="shrink-0 cursor-pointer font-bold text-[#d95424] hover:underline"
                      >
                        {t('Retry')}
                      </button>
                    )}
                  </div>
                ) : group.wards.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {group.wards.map((ward) => {
                      const displayName =
                        language === 'mr' && ward.wardNameMr
                          ? ward.wardNameMr
                          : ward.wardName
                      const params = new URLSearchParams()
                      params.set('constituency', group.assembly.name)
                      if (ward.wardNo) params.set('wardNo', ward.wardNo)
                      params.set('wardName', ward.wardName)
                      return (
                        <Link
                          key={ward.id}
                          href={`/search?${params.toString()}`}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm transition hover:border-[#d95424]/40 hover:shadow-md"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff3ec] text-[#d95424]">
                              <MapPin size={18} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#282521]">
                                {displayName}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#8b857e]">
                                {ward.wardNo && (
                                  <span>
                                    {t('Ward No.')} {ward.wardNo}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 font-semibold text-[#ea580c]">
                                  <Users size={12} aria-hidden="true" />
                                  {formatCount(ward.voterCount)} {t('Voters')}
                                </span>
                              </div>
                            </div>
                          </div>
                          <ArrowRight size={16} className="shrink-0 text-[#9a9087]" />
                        </Link>
                      )
                    })}
                  </div>
                ) : (
                  <p className="rounded-2xl border border-dashed border-[#e7e2dc] bg-white px-4 py-6 text-center text-xs text-[#8b857e]">
                    {t('No wards found.')}
                  </p>
                )}
              </section>
            ))}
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
