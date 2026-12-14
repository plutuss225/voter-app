'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/components/LanguageProvider'
import { useUserRole } from '@/components/RoleGuard'
import { getUserRoleLabel } from '@/lib/api-client'
import {
  fieldExecutiveProfileQueryOptions,
  FieldExecutiveProfileError,
} from '@/lib/field-executive-profile'

export function FieldExecutiveWelcome() {
  const { t } = useLanguage()
  const storedRole = useUserRole()
  const profileQuery = useQuery(fieldExecutiveProfileQueryOptions)
  const roleLabel = getUserRoleLabel(profileQuery.data?.role ?? storedRole)

  return (
    <section
      aria-label={t('Field Executive Profile')}
      className="rounded-2xl border border-[#ebe5de] bg-white p-3.5 shadow-sm sm:p-4"
    >
      {(profileQuery.isPending || (profileQuery.isFetching && !profileQuery.data)) && (
        <p role="status" className="text-sm text-[#79736d]">
          {t('Loading your Field Executive profile...')}
        </p>
      )}

      {profileQuery.isError && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p role="alert" className="text-sm text-[#6e6861]">
            {profileQuery.error.message}
          </p>
          {profileQuery.error instanceof FieldExecutiveProfileError &&
          profileQuery.error.status === 401 ? (
            <Link
              href="/login"
              className="shrink-0 text-sm font-semibold text-[#d95424] hover:underline"
            >
              {t('Login')}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => void profileQuery.refetch()}
              disabled={profileQuery.isFetching}
              className="shrink-0 text-left text-sm font-semibold text-[#d95424] hover:underline disabled:opacity-60 sm:text-right"
            >
              {t('Retry')}
            </button>
          )}
        </div>
      )}

      {profileQuery.data && !profileQuery.isError && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-bold text-[#282521]">
                {t('Welcome,')} {profileQuery.data.name ?? t(roleLabel)}
              </p>
              <span className="shrink-0 rounded-full bg-[#fff3ec] px-2 py-0.5 text-[11px] font-semibold text-[#d95424]">
                {t(roleLabel)}
              </span>
            </div>
            {(profileQuery.data.partyName || profileQuery.data.partyCode) && (
              <p className="mt-0.5 truncate text-xs text-[#79736d]">
                {[profileQuery.data.partyName, profileQuery.data.partyCode]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
          <Link
            href="/profile"
            className="shrink-0 text-sm font-semibold text-[#d95424] hover:underline"
          >
            {t('View Profile')}
          </Link>
        </div>
      )}
    </section>
  )
}
