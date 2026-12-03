'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/components/LanguageProvider'
import {
  FieldExecutivePartyError,
  fieldExecutivePartyQueryOptions,
} from '@/lib/field-executive-party'

function displayValue(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

function displayCount(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : value.toLocaleString()
}

export function FieldExecutiveParty() {
  const { t } = useLanguage()
  const partyQuery = useQuery(fieldExecutivePartyQueryOptions)

  if (partyQuery.isPending || (partyQuery.isFetching && !partyQuery.data)) {
    return (
      <section
        aria-label={t('Assigned Party')}
        role="status"
        className="rounded-2xl border border-[#ebe5de] bg-white p-4 text-sm text-[#79736d] shadow-sm"
      >
        {t('Loading assigned party and wards...')}
      </section>
    )
  }

  if (partyQuery.isError) {
    const sessionExpired =
      partyQuery.error instanceof FieldExecutivePartyError &&
      partyQuery.error.status === 401

    return (
      <section
        aria-label={t('Assigned Party')}
        className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-sm"
      >
        <p role="alert" className="text-sm text-[#6e6861]">
          {partyQuery.error.message}
        </p>
        {sessionExpired ? (
          <Link
            href="/login"
            className="mt-2 inline-flex text-sm font-semibold text-[#d95424] hover:underline"
          >
            {t('Login')}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => void partyQuery.refetch()}
            disabled={partyQuery.isFetching}
            className="mt-2 text-sm font-semibold text-[#d95424] hover:underline disabled:opacity-60"
          >
            {t('Retry')}
          </button>
        )}
      </section>
    )
  }

  const { party, wards } = partyQuery.data
  const partyDetails = [
    { label: t('Short Name'), value: party?.shortName },
    { label: t('Party Symbol'), value: party?.symbol },
    { label: t('Party Code'), value: party?.partyCode },
    {
      label: t('City / State'),
      value: [party?.city, party?.state].filter(Boolean).join(', '),
    },
  ]
  const partyStats = [
    { label: t('Ward Count'), value: party?.wardCount },
    { label: t('Family Count'), value: party?.familyCount },
    { label: t('Voter Count'), value: party?.voterCount },
    { label: t('Voted Count'), value: party?.votedCount },
  ]

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="assigned-party-heading"
        className="overflow-hidden rounded-2xl border border-[#ebe5de] bg-white shadow-sm"
      >
        <div className="bg-gradient-to-r from-[#f27b32] to-[#ea580c] px-4 py-3 text-white">
          <h2 id="assigned-party-heading" className="text-xs font-bold sm:text-sm">
            {t('Assigned Party')}
          </h2>
          {party ? (
            <p className="mt-1 text-base font-bold sm:text-lg">
              {displayValue(party.name)}
            </p>
          ) : (
            <p className="mt-1 text-sm font-medium">{t('No party is assigned to this account.')}</p>
          )}
        </div>

        {party && (
          <div className="space-y-4 p-4">
            <dl className="grid grid-cols-2 gap-3">
              {partyDetails.map((detail) => (
                <div key={detail.label} className="min-w-0">
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#8c857e]">
                    {detail.label}
                  </dt>
                  <dd className="mt-0.5 break-words text-xs font-semibold text-[#3b3631]">
                    {displayValue(detail.value)}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="grid grid-cols-2 gap-2.5">
              {partyStats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#f0ece7] bg-[#fffbf8] px-3 py-2.5"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8c857e]">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-base font-black text-[#d95424]">
                    {displayCount(stat.value)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section
        aria-labelledby="assigned-wards-heading"
        className="rounded-2xl border border-[#ebe5de] bg-white p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="assigned-wards-heading" className="text-sm font-bold text-[#282521]">
            {t('Assigned Wards')}
          </h2>
          <span className="rounded-full bg-[#fff0e6] px-2.5 py-1 text-xs font-bold text-[#d95424]">
            {displayCount(wards.length)}
          </span>
        </div>

        {wards.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[#fffbf8] px-3 py-4 text-sm text-[#79736d]">
            {t('No wards are assigned to this account.')}
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {wards.map((ward, index) => (
              <article
                key={ward.id ?? `${displayValue(ward.wardNo)}-${index}`}
                className="rounded-xl border border-[#f0ece7] bg-[#fffbf8] p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8c857e]">
                      {t('Ward Number')} {displayValue(ward.wardNo)}
                    </p>
                    <h3 className="mt-0.5 break-words text-sm font-bold text-[#282521]">
                      {displayValue(ward.wardName)}
                    </h3>
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#f0ece7] pt-3">
                  <div>
                    <dt className="text-[10px] text-[#8c857e]">{t('Polling Booth')}</dt>
                    <dd className="mt-0.5 break-words text-xs font-medium text-[#3b3631]">
                      {displayValue(ward.pollingBooth)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-[#8c857e]">{t('Constituency')}</dt>
                    <dd className="mt-0.5 break-words text-xs font-medium text-[#3b3631]">
                      {displayValue(ward.constituency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-[#8c857e]">{t('Pincode')}</dt>
                    <dd className="mt-0.5 text-xs font-medium text-[#3b3631]">
                      {displayValue(ward.pincode)}
                    </dd>
                  </div>
                </dl>

                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#f0ece7] pt-3 text-center">
                  {[
                    { label: t('Family Count'), value: ward.familyCount },
                    { label: t('Voter Count'), value: ward.voterCount },
                    { label: t('Voted Count'), value: ward.votedCount },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <dt className="text-[9px] font-semibold uppercase tracking-wide text-[#8c857e]">
                        {stat.label}
                      </dt>
                      <dd className="mt-0.5 text-xs font-bold text-[#d95424]">
                        {displayCount(stat.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
