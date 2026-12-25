'use client'

import { use, useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, ArrowLeft, ArrowRight, MapPin, Search, Users } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive } from '@/components/RoleGuard'
import {
  FieldExecutiveAssembliesError,
  fieldExecutiveAssembliesQueryOptions,
  fieldExecutiveAssemblyWardsQueryOptions,
  getAssemblySlug,
} from '@/lib/field-executive-assemblies'

export default function AssemblyWardsPage({
  params,
}: {
  params: Promise<{ constituency: string }>
}) {
  useRequireExecutive()
  const { constituency } = use(params)
  const { language, t } = useLanguage()
  const [filter, setFilter] = useState('')

  const slug = decodeURIComponent(constituency).trim().toLowerCase()
  const numericParam = /^\d+$/.test(slug) ? Number(slug) : null

  const assembliesQuery = useQuery(fieldExecutiveAssembliesQueryOptions())

  const matchedAssembly = useMemo(() => {
    const list = assembliesQuery.data ?? []
    return (
      list.find((item) => {
        if (numericParam !== null && item.id === numericParam) return true
        return (
          getAssemblySlug(item) === slug ||
          item.assemblyCode.trim().toLowerCase() === slug ||
          item.name.trim().toLowerCase() === slug
        )
      }) ?? null
    )
  }, [assembliesQuery.data, numericParam, slug])

  const assemblyId = matchedAssembly?.id ?? numericParam
  const wardsQuery = useQuery(fieldExecutiveAssemblyWardsQueryOptions(assemblyId))

  const assemblyName =
    wardsQuery.data?.assembly?.name ??
    matchedAssembly?.name ??
    constituency
  const pageTitle = assemblyName.toLowerCase().includes('assembly')
    ? assemblyName
    : `${assemblyName} ${t('Assembly Constituency')}`

  const numberLocale = language === 'mr' ? 'mr-IN' : 'en-IN'
  const formatCount = (value: number) => value.toLocaleString(numberLocale)

  const wards = useMemo(() => {
    const list = wardsQuery.data?.data ?? []
    const q = filter.trim().toLowerCase()
    if (!q) return list

    return list.filter(
      (ward) =>
        ward.wardName.toLowerCase().includes(q) ||
        (ward.wardNameMr?.toLowerCase().includes(q) ?? false) ||
        ward.wardNo.toLowerCase().includes(q) ||
        (ward.pollingBooth?.toLowerCase().includes(q) ?? false),
    )
  }, [wardsQuery.data?.data, filter])

  const activeError =
    assemblyId === null && assembliesQuery.isError
      ? assembliesQuery.error
      : wardsQuery.isError
        ? wardsQuery.error
        : null
  const isAuthError =
    activeError instanceof FieldExecutiveAssembliesError &&
    activeError.status === 401
  const isLoading =
    (assemblyId === null && assembliesQuery.isPending) ||
    (assemblyId !== null && wardsQuery.isPending)

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-16">
      <div className="mx-auto max-w-md bg-[#f8f7f5]">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-[#ebe5de] bg-white/95 px-3.5 py-3 pt-[max(env(safe-area-inset-top),12px)] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Link
              href="/assembly-constituency"
              aria-label={t('Back')}
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] transition hover:border-[#ea580c]/40 hover:bg-[#fff7f0]"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-[#282521]">
                {pageTitle}
              </h1>
              <p className="truncate text-[11px] text-[#7a746d]">
                {t('Select a ward to search voters')}
              </p>
            </div>
          </div>
        </header>

        <div className="space-y-3 px-3.5 pt-4">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a9087]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t('Search ward name or number...')}
              className="h-11 w-full rounded-xl border border-[#e7e2dc] bg-white pl-10 pr-4 text-sm text-[#282521] shadow-sm outline-none focus:border-[#ea580c]"
            />
          </div>

          {isLoading ? (
            <div className="space-y-2.5" role="status" aria-label={t('Loading...')}>
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-16 animate-pulse rounded-2xl bg-[#ece6df]"
                />
              ))}
            </div>
          ) : activeError ? (
            <div
              role="alert"
              className="flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50 px-4 py-8 text-center text-xs text-rose-700"
            >
              <AlertCircle size={24} className="mb-2 text-rose-600" aria-hidden="true" />
              <p className="font-semibold">{activeError.message}</p>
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
                  onClick={() => {
                    if (assemblyId === null) {
                      void assembliesQuery.refetch()
                    } else {
                      void wardsQuery.refetch()
                    }
                  }}
                  className="mt-3 inline-flex cursor-pointer items-center rounded-xl bg-[#ea580c] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#d94e04]"
                >
                  {t('Retry')}
                </button>
              )}
            </div>
          ) : wards.length > 0 ? (
            <div className="space-y-2.5">
              {wards.map((ward) => {
                const displayName =
                  language === 'mr' && ward.wardNameMr
                    ? ward.wardNameMr
                    : ward.wardName
                const searchParams = new URLSearchParams()
                searchParams.set('constituency', assemblyName)
                if (ward.wardNo) searchParams.set('wardNo', ward.wardNo)
                searchParams.set('wardName', ward.wardName)

                return (
                  <Link
                    key={ward.id}
                    href={`/search?${searchParams.toString()}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-sm transition hover:border-[#ea580c]/40 hover:bg-[#fffaf6]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff0e6] text-[#ea580c]">
                        <MapPin size={18} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#282521]">
                          {displayName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#7a746d]">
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
                    <ArrowRight
                      size={16}
                      className="shrink-0 text-[#9a9087]"
                      aria-hidden="true"
                    />
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#e7e2dc] bg-white px-4 py-10 text-center">
              <MapPin
                size={26}
                className="mx-auto text-[#c4bcb3]"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-bold text-[#282521]">
                {t('No wards found.')}
              </p>
            </div>
          )}
        </div>
      </div>

      <BottomNav currentTab="search" />
    </main>
  )
}
