'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  UserRound,
} from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { useLanguage } from '@/components/LanguageProvider'
import { useRequireExecutive } from '@/components/RoleGuard'
import { fieldExecutivePartyQueryOptions } from '@/lib/field-executive-party'
import {
  fetchExecutiveVotersPage,
  FieldExecutiveVotersError,
  INITIAL_VOTERS_LIMIT,
  type ExecutiveVoter,
} from '@/lib/field-executive-voters'

interface AdvanceSearchFilters {
  name: string
  middleName: string
  surname: string
  voterId: string
  address: string
  age: string
  ward: string
}

const EMPTY_FILTERS: AdvanceSearchFilters = {
  name: '',
  middleName: '',
  surname: '',
  voterId: '',
  address: '',
  age: '',
  ward: '',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'V'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

function matchesFilters(voter: ExecutiveVoter, filters: AdvanceSearchFilters): boolean {
  const fullName = voter.fullName.trim().toLowerCase()
  const nameTokens = [
    filters.name.trim().toLowerCase(),
    filters.middleName.trim().toLowerCase(),
    filters.surname.trim().toLowerCase(),
  ].filter(Boolean)

  for (const token of nameTokens) {
    if (!fullName.includes(token)) {
      return false
    }
  }

  const voterId = filters.voterId.trim().toLowerCase()
  if (voterId && !(voter.epicNumber ?? '').toLowerCase().includes(voterId)) {
    return false
  }

  const address = filters.address.trim().toLowerCase()
  if (address) {
    const combinedAddress = [
      voter.villageLocal,
      voter.family?.addressLine,
      voter.family?.houseNo,
      voter.family?.pollingBooth,
      voter.family?.city,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    if (!combinedAddress.includes(address)) {
      return false
    }
  }

  const age = filters.age.trim()
  if (age) {
    const parsedAge = Number(age)
    if (!Number.isNaN(parsedAge) && voter.age !== parsedAge) {
      return false
    }
  }

  const ward = filters.ward.trim().toLowerCase()
  if (ward) {
    const wardNo = (voter.wardNo ?? '').toLowerCase()
    const wardName = (voter.wardName ?? '').toLowerCase()
    if (!wardNo.includes(ward) && !wardName.includes(ward)) {
      return false
    }
  }

  return true
}

function buildSearchTerm(filters: AdvanceSearchFilters): string {
  if (filters.voterId.trim()) return filters.voterId.trim()

  const nameParts = [
    filters.name.trim(),
    filters.middleName.trim(),
    filters.surname.trim(),
  ].filter(Boolean)
  if (nameParts.length > 0) return nameParts.join(' ')

  if (filters.address.trim()) return filters.address.trim()
  return ''
}

export default function AdvanceSearchPage() {
  useRequireExecutive()
  const { t } = useLanguage()

  const [filters, setFilters] = useState<AdvanceSearchFilters>(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState<AdvanceSearchFilters | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [results, setResults] = useState<ExecutiveVoter[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [isAuthError, setIsAuthError] = useState(false)
  const [pageInfo, setPageInfo] = useState<{
    nextPage: number
    nextOffset: number
    hasMore: boolean
  } | null>(null)

  const partyQuery = useQuery(fieldExecutivePartyQueryOptions)
  const wardOptions = (partyQuery.data?.wards ?? []).flatMap((ward) => {
    const wardNo =
      ward.wardNo !== undefined && ward.wardNo !== null
        ? String(ward.wardNo).trim()
        : ''
    const wardName = ward.wardName?.trim() || (wardNo ? `Ward ${wardNo}` : '')
    if (!wardNo && !wardName) return []
    return {
      value: wardNo || wardName,
      label: wardNo && wardName && !wardName.includes(wardNo)
        ? `Ward ${wardNo} - ${wardName}`
        : wardName,
    }
  })

  function updateField<K extends keyof AdvanceSearchFilters>(
    key: K,
    value: AdvanceSearchFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value }))
    if (validationError) setValidationError(null)
  }

  async function runSearch(
    targetFilters: AdvanceSearchFilters,
    page = 1,
    offset = 0,
    append = false,
  ) {
    if (append) {
      setIsLoadingMore(true)
    } else {
      setIsSearching(true)
      setSearchError(null)
      setIsAuthError(false)
    }

    try {
      const wardInput = targetFilters.ward.trim()
      const isNumericWard = /^\d+$/.test(wardInput)
      const response = await fetchExecutiveVotersPage(
        {
          wardNo: isNumericWard ? wardInput : undefined,
          wardName: wardInput && !isNumericWard ? wardInput : undefined,
          search: buildSearchTerm(targetFilters) || undefined,
          area: targetFilters.address.trim() || undefined,
        },
        { page, offset, limit: INITIAL_VOTERS_LIMIT },
      )

      const filteredBatch = response.data.filter((voter) =>
        matchesFilters(voter, targetFilters),
      )

      setResults((current) => (append ? [...current, ...filteredBatch] : filteredBatch))
      setPageInfo({
        nextPage: response.pagination.nextPage ?? page + 1,
        nextOffset:
          response.pagination.nextOffset ?? offset + response.data.length,
        hasMore: response.pagination.hasMore,
      })
    } catch (error) {
      if (error instanceof FieldExecutiveVotersError && error.status === 401) {
        setIsAuthError(true)
      }
      setSearchError(
        error instanceof Error
          ? error.message
          : t('Unable to search voters right now.'),
      )
      if (!append) {
        setResults([])
        setPageInfo(null)
      }
    } finally {
      setIsSearching(false)
      setIsLoadingMore(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const hasAnyValue = Object.values(filters).some((value) => value.trim() !== '')
    if (!hasAnyValue) {
      setValidationError(t('Please enter at least one search field.'))
      return
    }

    setAppliedFilters(filters)
    void runSearch(filters, 1, 0, false)
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS)
    setAppliedFilters(null)
    setValidationError(null)
    setResults([])
    setSearchError(null)
    setIsAuthError(false)
    setPageInfo(null)
  }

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
                {t('Advance Search')}
              </h1>
              <p className="truncate text-[11px] text-[#7a746d]">
                {t('Search voters using multiple details')}
              </p>
            </div>
          </div>
        </header>

        <div className="space-y-4 px-3.5 pt-4">
          {/* Search Form Card */}
          <form
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-2xl border border-[#ebe5de] bg-white shadow-sm"
          >
            <div className="flex items-center gap-2 bg-gradient-to-r from-[#f27b32] to-[#ea580c] px-4 py-2.5 text-white">
              <Search size={16} aria-hidden="true" />
              <span className="text-xs font-bold sm:text-sm">
                {t('Search Criteria')}
              </span>
            </div>

            <div className="space-y-3 p-4">
              {/* Name */}
              <div>
                <label
                  htmlFor="adv-name"
                  className="mb-1 block text-xs font-semibold text-[#4a443e]"
                >
                  {t('Name')}
                </label>
                <input
                  id="adv-name"
                  type="text"
                  value={filters.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder={t('Enter first name')}
                  className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm text-[#282521] outline-none transition placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                />
              </div>

              {/* Middle Name & Surname */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="adv-middle-name"
                    className="mb-1 block text-xs font-semibold text-[#4a443e]"
                  >
                    {t('Middle Name')}
                  </label>
                  <input
                    id="adv-middle-name"
                    type="text"
                    value={filters.middleName}
                    onChange={(e) => updateField('middleName', e.target.value)}
                    placeholder={t('Enter middle name')}
                    className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm text-[#282521] outline-none transition placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="adv-surname"
                    className="mb-1 block text-xs font-semibold text-[#4a443e]"
                  >
                    {t('Surname')}
                  </label>
                  <input
                    id="adv-surname"
                    type="text"
                    value={filters.surname}
                    onChange={(e) => updateField('surname', e.target.value)}
                    placeholder={t('Enter surname')}
                    className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm text-[#282521] outline-none transition placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                  />
                </div>
              </div>

              {/* Voter ID */}
              <div>
                <label
                  htmlFor="adv-voter-id"
                  className="mb-1 block text-xs font-semibold text-[#4a443e]"
                >
                  {t('Voter ID')}
                </label>
                <input
                  id="adv-voter-id"
                  type="text"
                  value={filters.voterId}
                  onChange={(e) => updateField('voterId', e.target.value.toUpperCase())}
                  placeholder={t('Enter EPIC / Voter ID')}
                  className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm uppercase text-[#282521] outline-none transition placeholder:normal-case placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                />
              </div>

              {/* Address */}
              <div>
                <label
                  htmlFor="adv-address"
                  className="mb-1 block text-xs font-semibold text-[#4a443e]"
                >
                  {t('Address')}
                </label>
                <input
                  id="adv-address"
                  type="text"
                  value={filters.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder={t('Enter area, lane, or address')}
                  className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm text-[#282521] outline-none transition placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                />
              </div>

              {/* Age & Ward */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="adv-age"
                    className="mb-1 block text-xs font-semibold text-[#4a443e]"
                  >
                    {t('Age')}
                  </label>
                  <input
                    id="adv-age"
                    type="number"
                    min={18}
                    max={120}
                    inputMode="numeric"
                    value={filters.age}
                    onChange={(e) => updateField('age', e.target.value)}
                    placeholder={t('Enter age')}
                    className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm text-[#282521] outline-none transition placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="adv-ward"
                    className="mb-1 block text-xs font-semibold text-[#4a443e]"
                  >
                    {t('Ward')}
                  </label>
                  <input
                    id="adv-ward"
                    type="text"
                    list={wardOptions.length > 0 ? 'adv-ward-options' : undefined}
                    value={filters.ward}
                    onChange={(e) => updateField('ward', e.target.value)}
                    placeholder={t('Enter or select ward')}
                    className="h-10 w-full rounded-xl border border-[#e5dfd7] bg-[#fcfbfa] px-3 text-sm text-[#282521] outline-none transition placeholder:text-[#a8a199] focus:border-[#ea580c] focus:bg-white focus:ring-2 focus:ring-[#ea580c]/15"
                  />
                  {wardOptions.length > 0 && (
                    <datalist id="adv-ward-options">
                      {wardOptions.map((option) => (
                        <option key={`${option.value}-${option.label}`} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </datalist>
                  )}
                </div>
              </div>

              {validationError && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {validationError}
                </p>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={isSearching}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f27b32] to-[#ea580c] px-4 text-sm font-bold text-white shadow-sm transition hover:from-[#e56d25] hover:to-[#da4e04] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSearching ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Search size={16} aria-hidden="true" />
                  )}
                  <span>{isSearching ? t('Searching...') : t('Search Voters')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e5dfd7] bg-white px-4 text-xs font-bold text-[#5a534c] transition hover:border-[#ea580c]/40 hover:bg-[#fff7f0] hover:text-[#ea580c]"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{t('Reset')}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Results Section */}
          {appliedFilters && (
            <section aria-label={t('Search Results')} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wide text-[#7a746d]">
                  {t('Search Results')}
                </h2>
                {!isSearching && !searchError && (
                  <span className="text-xs font-semibold text-[#ea580c]">
                    {results.length} {t('found')}
                  </span>
                )}
              </div>

              {isSearching ? (
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-[#ebe5de] bg-white px-4 py-10 text-xs font-semibold text-[#7a746d]"
                >
                  <Loader2 size={16} className="animate-spin text-[#ea580c]" aria-hidden="true" />
                  <span>{t('Searching voters...')}</span>
                </div>
              ) : searchError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p>{searchError}</p>
                    {isAuthError && (
                      <Link
                        href="/login"
                        className="mt-2 inline-block font-bold text-[#d95424] hover:underline"
                      >
                        {t('Login')}
                      </Link>
                    )}
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#dfd7ce] bg-white px-4 py-10 text-center">
                  <UserRound size={28} className="mx-auto text-[#b8b0a7]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-bold text-[#282521]">
                    {t('No matching voters found')}
                  </p>
                  <p className="mt-1 text-xs text-[#7a746d]">
                    {t('Try adjusting one or more search fields.')}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {results.map((voter) => (
                    <Link
                      key={voter.id}
                      href={`/voter/${encodeURIComponent(String(voter.id))}`}
                      className="flex items-center gap-3 rounded-2xl border border-[#ebe5de] bg-white p-3.5 shadow-xs transition hover:border-[#ea580c]/40 hover:bg-[#fffaf6]"
                    >
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff0e6] text-xs font-extrabold text-[#ea580c]">
                        {getInitials(voter.fullName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#282521]">
                          {voter.fullName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#7a746d]">
                          {voter.epicNumber && (
                            <span className="font-semibold text-[#554f49]">
                              {voter.epicNumber}
                            </span>
                          )}
                          {voter.age !== null && voter.age !== undefined && (
                            <span>
                              {t('Age')}: {voter.age}
                            </span>
                          )}
                          {(voter.wardName || voter.wardNo) && (
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin size={11} aria-hidden="true" />
                              {voter.wardName || `Ward ${voter.wardNo}`}
                            </span>
                          )}
                        </div>
                        {voter.villageLocal && (
                          <p className="mt-0.5 truncate text-[11px] text-[#8a837c]">
                            {voter.villageLocal}
                          </p>
                        )}
                      </div>
                      <ChevronRight
                        size={16}
                        className="shrink-0 text-[#b0a89f]"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}

                  {pageInfo?.hasMore && (
                    <button
                      type="button"
                      disabled={isLoadingMore}
                      onClick={() =>
                        void runSearch(
                          appliedFilters,
                          pageInfo.nextPage,
                          pageInfo.nextOffset,
                          true,
                        )
                      }
                      className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#e5dfd7] bg-white text-xs font-bold text-[#ea580c] transition hover:bg-[#fff7f0] disabled:opacity-60"
                    >
                      {isLoadingMore && (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      )}
                      <span>{isLoadingMore ? t('Loading...') : t('Load More')}</span>
                    </button>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <BottomNav />
    </main>
  )
}
