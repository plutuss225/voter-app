'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, ArrowLeft, ArrowRight, MapPin, Users } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive } from '@/components/RoleGuard'
import {
  FieldExecutiveAssembliesError,
  fieldExecutiveAssembliesQueryOptions,
  getAssemblySlug,
} from '@/lib/field-executive-assemblies'

export default function AssemblyConstituencyPage() {
  useRequireExecutive()
  const { language, t } = useLanguage()
  const assembliesQuery = useQuery(fieldExecutiveAssembliesQueryOptions())

  const numberLocale = language === 'mr' ? 'mr-IN' : 'en-IN'
  const formatCount = (value: number) => value.toLocaleString(numberLocale)

  const assemblies = assembliesQuery.data ?? []
  const isAuthError =
    assembliesQuery.isError &&
    assembliesQuery.error instanceof FieldExecutiveAssembliesError &&
    assembliesQuery.error.status === 401

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-16">
      <div className="mx-auto max-w-md bg-[#f8f7f5]">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-[#ebe5de] bg-white/95 px-3.5 py-3 pt-[max(env(safe-area-inset-top),12px)] backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label={t('Back to Home')}
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#ebe5de] bg-white text-[#282521] transition hover:border-[#ea580c]/40 hover:bg-[#fff7f0]"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-[#282521]">
                {t('Assembly Constituency')}
              </h1>
              <p className="truncate text-[11px] text-[#7a746d]">
                {t('Select an assembly constituency to view its wards')}
              </p>
            </div>
          </div>
        </header>

        <div className="space-y-3 px-3.5 pt-4">
          {assembliesQuery.isPending ? (
            <div className="space-y-2.5" role="status" aria-label={t('Loading assemblies...')}>
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-2xl bg-[#ece6df]"
                />
              ))}
            </div>
          ) : assembliesQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50 px-4 py-8 text-center text-xs text-rose-700"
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
          ) : assemblies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#e7e2dc] bg-white px-4 py-10 text-center">
              <MapPin
                size={26}
                className="mx-auto text-[#c4bcb3]"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-bold text-[#282521]">
                {t('No assemblies found')}
              </p>
              <p className="mt-1 text-xs text-[#8b857e]">
                {t('No assembly constituencies are available for this account.')}
              </p>
            </div>
          ) : (
            assemblies.map((assembly) => (
              <Link
                key={assembly.id}
                href={`/assembly-constituency/${getAssemblySlug(assembly)}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-sm transition hover:border-[#ea580c]/40 hover:bg-[#fffaf6]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#fff0e6] text-[#ea580c]">
                    <MapPin size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#282521]">
                      {assembly.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#7a746d]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#ea580c]">
                        <Users size={13} aria-hidden="true" />
                        {formatCount(assembly.voterCount)} {t('Voters')}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span>
                        {formatCount(assembly.wardCount)} {t('Wards')}
                      </span>
                    </div>
                  </div>
                </div>
                <ArrowRight
                  size={18}
                  className="shrink-0 text-[#9a9087]"
                  aria-hidden="true"
                />
              </Link>
            ))
          )}
        </div>
      </div>

      <BottomNav />
    </main>
  )
}
