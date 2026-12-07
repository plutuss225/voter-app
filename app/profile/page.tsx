'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import {
  Search,
  ArrowLeft,
  ShieldCheck,
  Users,
  LogOut,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import { PwaInstallButton } from '@/components/PwaInstallButton'
import { useUserRole } from '@/components/RoleGuard'
import { clearExecutiveAuthStorage, getUserRoleLabel } from '@/lib/api-client'
import {
  fieldExecutiveProfileQueryOptions,
  FieldExecutiveProfileError,
} from '@/lib/field-executive-profile'

function formatProfileDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

export default function ProfilePage() {
  const { t } = useLanguage()
  const router = useRouter()
  const queryClient = useQueryClient()
  const storedRole = useUserRole()
  const profileQuery = useQuery(fieldExecutiveProfileQueryOptions)

  function handleLogout() {
    clearExecutiveAuthStorage()
    queryClient.clear()
    router.replace('/login')
  }
  const profile = profileQuery.data
  const roleLabel = getUserRoleLabel(profile?.role ?? storedRole)
  const initials =
    profile?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'FE'
  const summaryItems = profile
    ? [
        { label: t('Executive ID'), value: profile.id?.toString() },
        { label: t('Role'), value: t(roleLabel) },
        { label: t('Party Code'), value: profile.partyCode },
        {
          label: t('Account Status'),
          value:
            profile.isActive === undefined
              ? undefined
              : t(profile.isActive ? 'Active' : 'Inactive'),
          isActive: profile.isActive,
        },
      ].filter(
        (item): item is { label: string; value: string; isActive?: boolean } =>
          Boolean(item.value),
      )
    : []
  const detailRows = profile
    ? [
        { label: t('Role'), value: t(roleLabel) },
        { label: t('Phone Number'), value: profile.phone },
        { label: t('Email Address'), value: profile.email },
        { label: t('Party'), value: profile.partyName },
        { label: t('Party ID'), value: profile.partyId?.toString() },
        { label: t('Party Code'), value: profile.partyCode },
        { label: t('Account Created'), value: formatProfileDate(profile.createdAt) },
        {
          label: t('Last Login'),
          value:
            profile.lastLoginAt === null
              ? t('Not recorded')
              : formatProfileDate(profile.lastLoginAt),
        },
      ].filter((item): item is { label: string; value: string } => Boolean(item.value))
    : []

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
              <ShieldCheck size={13} />
              {profile?.isActive === undefined
                ? t(roleLabel)
                : t(profile.isActive ? 'Active' : 'Inactive')}
            </span>
          </div>

          {/* Profile Hero Avatar & Name */}
          <div className="mt-6 flex items-center gap-4 sm:gap-5">
            <div className="avatar avatar-peach grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-bold shadow-md ring-2 ring-white/30 sm:size-20 sm:text-2xl">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {profile?.name || t(roleLabel)}
                </h1>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                  {t(roleLabel)}
                </span>
              </div>
              {profile?.partyName && (
                <p className="mt-0.5 text-xs text-white/90 sm:text-sm">{profile.partyName}</p>
              )}
              {profile?.id !== undefined && (
                <p className="font-mono text-xs text-white/80">
                  {t('Executive ID')}: {profile.id}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Card Container */}
      <div className="relative mx-auto -mt-10 max-w-4xl px-4 sm:-mt-12 sm:px-6">
        <div className="space-y-4">
          {(profileQuery.isPending || (profileQuery.isFetching && !profile)) && (
            <section
              role="status"
              className="rounded-2xl border border-[#ebe7e1] bg-white p-5 text-sm text-[#79736d] shadow-sm"
            >
              {t('Loading your Field Executive profile...')}
            </section>
          )}

          {profileQuery.isError && (
            <section
              role="alert"
              className="rounded-2xl border border-[#ebe7e1] bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-[#6e6861]">{profileQuery.error.message}</p>
              {profileQuery.error instanceof FieldExecutiveProfileError &&
              profileQuery.error.status === 401 ? (
                <Link
                  href="/login"
                  className="mt-3 inline-flex text-sm font-semibold text-[#d95424] hover:underline"
                >
                  {t('Login')}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => void profileQuery.refetch()}
                  disabled={profileQuery.isFetching}
                  className="mt-3 text-sm font-semibold text-[#d95424] hover:underline disabled:opacity-60"
                >
                  {t('Retry')}
                </button>
              )}
            </section>
          )}

          {profile && !profileQuery.isError && (
            <>
              {summaryItems.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {summaryItems.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#ebe7e1] bg-white p-4 shadow-sm"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8c857e]">
                        {item.label}
                      </p>
                      <p
                        className={`mt-1 break-words text-base font-bold sm:text-lg ${
                          item.isActive === undefined
                            ? 'text-[#d95424]'
                            : item.isActive
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {detailRows.length > 0 && (
                <div className="rounded-2xl border border-[#ebe7e1] bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="text-sm font-bold text-[#282521] sm:text-base">
                    {t('Field Executive Profile')}
                  </h2>
                  <dl className="mt-3 divide-y divide-[#f2efeb] text-xs sm:text-sm">
                    {detailRows.map((row) => (
                      <div
                        key={row.label}
                        className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <dt className="text-[#88817a]">{row.label}</dt>
                        <dd className="break-all font-medium text-[#282521] sm:text-right">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </>
          )}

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
                <span>{t('View Voter Directory')}</span>
              </Link>
              <PwaInstallButton />
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#f2c8bc] bg-[#fff5f2] px-4 py-2.5 text-xs font-semibold text-[#b93815] transition hover:border-[#d95424] hover:bg-[#ffe9e2]"
              >
                <LogOut size={14} />
                <span>{t('Logout')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (Home, Report, Search, Help, Profile) */}
      <BottomNav currentTab="profile" />
    </main>
  )
}
