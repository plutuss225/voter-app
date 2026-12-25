'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import BottomNav from '@/components/BottomNav'
import {
  ChevronDown,
  Search,
  Users,
  MapPin,
  X,
  ChevronRight,
  UserRound,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { useLanguage } from '@/components/LanguageProvider'
import {
  FieldExecutiveAssembliesError,
  fieldExecutiveAssembliesQueryOptions,
  fieldExecutiveAssemblyWardsQueryOptions,
  getAssemblySlug,
} from '@/lib/field-executive-assemblies'
import { fieldExecutiveWardProgressQueryOptions } from '@/lib/field-executive-reports'
import {
  fieldExecutiveVotersInfiniteQueryOptions,
  FieldExecutiveVotersError,
  type ExecutiveVoter,
} from '@/lib/field-executive-voters'
import { primaryStatusColors, statusColors } from '@/lib/voter-status'

const AVATAR_TONES = ['peach', 'lavender', 'mint', 'blue', 'yellow', 'rose'] as const

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'V'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

type PrimaryStatusColorId = 'green' | 'red' | 'yellow' | 'white'

function resolvePrimaryStatusColorId(
  voter: Pick<ExecutiveVoter, 'id' | 'status' | 'colorCode'>,
): PrimaryStatusColorId | null {
  switch (voter.status?.trim().toLowerCase()) {
    case 'loyal':
    case 'green':
      return 'green'
    case 'opponent':
    case 'opposition':
    case 'opposition voter':
    case 'red':
      return 'red'
    case 'doubted':
    case 'neutral':
    case 'yellow':
      return 'yellow'
    case 'other':
    case 'white':
      return 'white'
  }

  const normalizedColor = voter.colorCode?.trim().toLowerCase()
  if (
    normalizedColor === 'green' ||
    normalizedColor === 'red' ||
    normalizedColor === 'yellow' ||
    normalizedColor === 'white'
  ) {
    return normalizedColor
  }

  if (typeof window !== 'undefined' && voter.id !== undefined && voter.id !== null) {
    const saved = window.localStorage.getItem(`voter_status_${voter.id}`)
    if (saved === 'green' || saved === 'red' || saved === 'yellow' || saved === 'white') {
      return saved
    }
  }

  return null
}

function getAvatarTone(voter: ExecutiveVoter): (typeof AVATAR_TONES)[number] {
  switch (resolvePrimaryStatusColorId(voter)) {
    case 'green':
      return 'mint'
    case 'yellow':
      return 'yellow'
    case 'red':
      return 'rose'
    default:
      return 'peach'
  }
}

function getStatusColorDotClass(voter: ExecutiveVoter): string | null {
  const normalizeColorId = (value: string | null | undefined) => {
    const normalized = value?.trim().toLowerCase()
    return normalized === 'chocolate' ? 'chocolaty' : normalized
  }
  const apiColorId = normalizeColorId(voter.colorCode)
  const apiColor = statusColors.find((item) => item.id === apiColorId)
  if (apiColor) return apiColor.dotClass

  const apiStatusColor = statusColors.find(
    (item) => item.id === voter.status?.trim().toLowerCase(),
  )
  if (apiStatusColor) return apiStatusColor.dotClass

  if (typeof window !== 'undefined' && voter.id !== undefined && voter.id !== null) {
    const savedStatusColorId = normalizeColorId(
      window.localStorage.getItem(`voter_status_${voter.id}`),
    )
    const savedAdditionalColorId = normalizeColorId(
      window.localStorage.getItem(`voter_additional_status_${voter.id}`),
    )
    const savedColor =
      statusColors.find((item) => item.id === savedStatusColorId) ??
      statusColors.find((item) => item.id === savedAdditionalColorId)
    if (savedColor) return savedColor.dotClass
  }

  const primaryColorId = resolvePrimaryStatusColorId(voter)
  const primaryColor = primaryStatusColors.find((item) => item.id === primaryColorId)
  if (primaryColor) return primaryColor.dotClass

  return null
}

const ASSEMBLY_STORAGE_KEY = 'selected-assembly-constituency'

const ASSEMBLY_CONSTITUENCIES = [
  { key: 'Maval', label: 'Maval Assembly Constituency' },
  { key: 'Pimpri', label: 'Pimpri Assembly Constituency' },
  { key: 'Chinchwad', label: 'Chinchwad Assembly Constituency' },
] as const

export default function SearchPage() {
  const { language, t } = useLanguage()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedConstituency, setSelectedConstituency] = useState('')
  const [requestedWard, setRequestedWard] = useState<{
    wardNo: string | null
    wardName: string | null
  } | null>(null)
  const [urlWard, setUrlWard] = useState<{
    wardNo: string | null
    wardName: string | null
  } | null>(null)

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const initialQuery = searchParams.get('q')?.trim()
    if (initialQuery) {
      setQuery(initialQuery)
      setDebouncedQuery(initialQuery)
    }
    const constituency = searchParams.get('constituency')?.trim()
    if (constituency) {
      setSelectedConstituency(constituency)
      window.localStorage.setItem(ASSEMBLY_STORAGE_KEY, constituency)
    } else {
      const savedConstituency = window.localStorage.getItem(ASSEMBLY_STORAGE_KEY)?.trim()
      if (savedConstituency) {
        setSelectedConstituency(savedConstituency)
      }
    }
    const wardNo = searchParams.get('wardNo')
    const wardName = searchParams.get('wardName')
    if (wardNo || wardName) {
      setRequestedWard({ wardNo, wardName })
      setUrlWard({ wardNo, wardName })
    }
  }, [])
  const [selectedWardName, setSelectedWardName] = useState('')
  const [wardOpen, setWardOpen] = useState(false)
  const [wardDropdownQuery, setWardDropdownQuery] = useState('')
  const [ageFilter, setAgeFilter] = useState<'all' | '18-25' | '26-40' | '41-60' | '60+'>('all')
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female' | 'other'>('all')
  const [areaFilter, setAreaFilter] = useState<string>('all')
  const [sortOrder, setSortOrder] = useState<'default' | 'az' | 'za'>('default')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const assembliesQuery = useQuery(fieldExecutiveAssembliesQueryOptions())

  const matchedAssembly = useMemo(() => {
    const list = assembliesQuery.data ?? []
    if (list.length === 0) return null
    if (!selectedConstituency) return list[0]
    const needle = selectedConstituency.trim().toLowerCase()
    return (
      list.find(
        (item) =>
          getAssemblySlug(item) === needle ||
          item.assemblyCode.trim().toLowerCase() === needle ||
          item.name.trim().toLowerCase() === needle ||
          String(item.id) === needle,
      ) ?? list[0]
    )
  }, [assembliesQuery.data, selectedConstituency])

  const assemblyWardsQuery = useQuery(
    fieldExecutiveAssemblyWardsQueryOptions(matchedAssembly?.id ?? null),
  )

  const assignedWards = useMemo(() => {
    const wards = assemblyWardsQuery.data?.data ?? []
    return wards
      .map((ward) => {
        const wardName =
          language === 'mr' && ward.wardNameMr
            ? ward.wardNameMr
            : ward.wardName?.trim() ||
              (ward.wardNo ? `Ward ${ward.wardNo}` : '')
        return {
          ...ward,
          resolvedWardName: wardName,
        }
      })
      .filter((ward) => Boolean(ward.resolvedWardName))
  }, [assemblyWardsQuery.data?.data, language])

  const filteredDropdownWards = useMemo(() => {
    const q = wardDropdownQuery.trim().toLowerCase()
    if (!q) return assignedWards
    return assignedWards.filter(
      (item) =>
        item.resolvedWardName.toLowerCase().includes(q) ||
        item.wardNo.toLowerCase().includes(q) ||
        (item.wardNameMr?.toLowerCase().includes(q) ?? false) ||
        (item.pollingBooth?.toLowerCase().includes(q) ?? false),
    )
  }, [assignedWards, wardDropdownQuery])

  const wardsLoading =
    assembliesQuery.isPending ||
    (matchedAssembly !== null && assemblyWardsQuery.isPending)

  const selectedConstituencyShortLabel = useMemo(() => {
    if (!selectedConstituency) return ''
    const match = ASSEMBLY_CONSTITUENCIES.find(
      (item) => item.key.toLowerCase() === selectedConstituency.toLowerCase(),
    )
    return match ? match.key : selectedConstituency
  }, [selectedConstituency])

  const selectedConstituencyLabel = useMemo(() => {
    if (!selectedConstituency) return ''
    const match = ASSEMBLY_CONSTITUENCIES.find(
      (item) => item.key.toLowerCase() === selectedConstituency.toLowerCase(),
    )
    return match ? match.label : `${selectedConstituency} Assembly Constituency`
  }, [selectedConstituency])

  useEffect(() => {
    if (!requestedWard || assignedWards.length === 0) return

    const ward = assignedWards.find((item) =>
      requestedWard.wardNo
        ? String(item.wardNo ?? '').trim() === requestedWard.wardNo
        : item.resolvedWardName === requestedWard.wardName,
    )
    if (ward) setSelectedWardName(ward.resolvedWardName)
    setRequestedWard(null)
  }, [assignedWards, requestedWard])

  const activeWardName = useMemo(() => {
    if (
      selectedWardName &&
      assignedWards.some((ward) => ward.resolvedWardName === selectedWardName)
    ) {
      return selectedWardName
    }
    return assignedWards[0]?.resolvedWardName ?? urlWard?.wardName?.trim() ?? ''
  }, [assignedWards, selectedWardName, urlWard?.wardName])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 350)

    return () => window.clearTimeout(timer)
  }, [query])

  const activeWard = useMemo(
    () => assignedWards.find((ward) => ward.resolvedWardName === activeWardName),
    [assignedWards, activeWardName],
  )

  const resolvedWardNo =
    activeWard?.wardNo !== undefined &&
    activeWard?.wardNo !== null &&
    String(activeWard.wardNo).trim() !== ''
      ? String(activeWard.wardNo).trim()
      : urlWard?.wardNo?.trim() || undefined

  const wardProgressQuery = useQuery(
    fieldExecutiveWardProgressQueryOptions({
      wardNo: resolvedWardNo,
      wardName: activeWardName,
    }),
  )

  const votersQuery = useInfiniteQuery(
    fieldExecutiveVotersInfiniteQueryOptions({
      wardNo: resolvedWardNo,
      wardName: activeWardName,
      search: debouncedQuery,
      area: areaFilter !== 'all' ? areaFilter : undefined,
    }),
  )

  const voters = useMemo(() => {
    const seen = new Set<string>()
    const list: ExecutiveVoter[] = []

    for (const page of votersQuery.data?.pages ?? []) {
      for (const voter of page.data) {
        const key = String(voter.id ?? voter.epicNumber ?? '')
        if (!key || seen.has(key)) continue
        seen.add(key)
        list.push(voter)
      }
    }

    const filtered = list.filter((voter) => {
      if (ageFilter !== 'all') {
        const age = typeof voter.age === 'number' ? voter.age : Number(voter.age)
        if (Number.isNaN(age)) return false
        if (ageFilter === '18-25' && (age < 18 || age > 25)) return false
        if (ageFilter === '26-40' && (age < 26 || age > 40)) return false
        if (ageFilter === '41-60' && (age < 41 || age > 60)) return false
        if (ageFilter === '60+' && age <= 60) return false
      }

      if (genderFilter !== 'all') {
        const g = String(voter.gender ?? '').trim().toLowerCase()
        if (genderFilter === 'male' && g !== 'male' && g !== 'm' && g !== 'पुरुष') return false
        if (genderFilter === 'female' && g !== 'female' && g !== 'f' && g !== 'स्त्री' && g !== 'महिला') return false
        if (genderFilter === 'other' && (g === 'male' || g === 'm' || g === 'female' || g === 'f' || g === 'पुरुष' || g === 'स्त्री' || g === 'महिला' || !g)) return false
      }

      return true
    })

    if (sortOrder === 'az') {
      filtered.sort((a, b) => (a.fullName ?? '').localeCompare(b.fullName ?? ''))
    } else if (sortOrder === 'za') {
      filtered.sort((a, b) => (b.fullName ?? '').localeCompare(a.fullName ?? ''))
    }

    return filtered
  }, [votersQuery.data?.pages, ageFilter, genderFilter, areaFilter, sortOrder])

const DEFAULT_VILLAGE_LOCAL_AREAS = [
  'आकुर्डी',
  'काळेवाडी',
  'कासारवाडी',
  'खराळवाडी',
  'चिंचवड',
  'चिंचवडगाव',
  'निगडी',
  'पिंपरी',
  'पिंपरी कँप',
  'पिंपरी वाघेरे',
  'पिंपळे गुरव',
  'पिंपळेसौदागर',
  'प्रेमलोक पार्क दळवीनगर',
  'भोसरी',
  'वाल्हेकरवाडी',
  'विजयनगर काळेवाडी',
  'शाहु नगर',
  'संत तुकाराम नगर',
  'संभाजी नगर',
] as const

  const areaOptions = useMemo(() => {
    const areas = new Set<string>(DEFAULT_VILLAGE_LOCAL_AREAS)
    for (const page of votersQuery.data?.pages ?? []) {
      for (const voter of page.data) {
        const area = (voter.villageLocal ?? voter.family?.addressLine ?? '').trim()
        if (area) areas.add(area)
      }
    }
    return Array.from(areas).sort((a, b) => a.localeCompare(b))
  }, [votersQuery.data?.pages])

  const { hasNextPage, isFetchingNextPage, isFetching, fetchNextPage } = votersQuery

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || !hasNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage && !isFetching) {
          void fetchNextPage()
        }
      },
      { rootMargin: '200px 0px' },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isFetching, fetchNextPage])

  const totalCount =
    votersQuery.data?.pages[0]?.pagination.total ?? voters.length

  const isAuthError =
    (assembliesQuery.isError &&
      assembliesQuery.error instanceof FieldExecutiveAssembliesError &&
      assembliesQuery.error.status === 401) ||
    (assemblyWardsQuery.isError &&
      assemblyWardsQuery.error instanceof FieldExecutiveAssembliesError &&
      assemblyWardsQuery.error.status === 401) ||
    (votersQuery.isError &&
      votersQuery.error instanceof FieldExecutiveVotersError &&
      votersQuery.error.status === 401)

  const activeErrorMessage = assembliesQuery.isError
    ? assembliesQuery.error.message
    : assemblyWardsQuery.isError
      ? assemblyWardsQuery.error.message
      : votersQuery.isError
        ? votersQuery.error.message
        : null

  const isInitialLoading =
    votersQuery.isPending ||
    (votersQuery.isFetching && !votersQuery.data && !votersQuery.isError)

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setDebouncedQuery(query.trim())
  }

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-14">
      <header className="relative overflow-visible bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,214,152,0.26),transparent_46%)]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="flex h-[76px] items-center justify-between gap-2 border-b border-white/20">
            <div className="min-w-0">
              {selectedConstituencyShortLabel ? (
                <span className="truncate text-sm font-bold text-white sm:text-base">
                  {t(selectedConstituencyShortLabel)}
                </span>
              ) : null}
            </div>
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setWardOpen(!wardOpen)}
                aria-expanded={wardOpen}
                disabled={assignedWards.length === 0}
                className="flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <MapPin size={16} strokeWidth={2.2} />
                <span>
                  {activeWardName
                    ? activeWardName
                    : wardsLoading
                      ? t('Loading...')
                      : t('No ward assigned')}
                </span>
                <ChevronDown size={15} className={`transition ${wardOpen ? 'rotate-180' : ''}`} />
              </button>
              {wardOpen && assignedWards.length > 0 && (
                <div className="absolute right-0 top-[calc(100%+8px)] z-30 flex w-72 max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-xl border border-black/10 bg-white text-[#282521] shadow-2xl">
                  <div className="border-b border-[#f0ede8] p-2">
                    <div className="relative">
                      <Search
                        size={14}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9a9087]"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={wardDropdownQuery}
                        onChange={(e) => setWardDropdownQuery(e.target.value)}
                        placeholder={t('Search ward name or number...')}
                        className="h-9 w-full rounded-lg border border-[#e7e2dc] bg-[#fcfbfa] pl-8 pr-3 text-xs text-[#282521] outline-none focus:border-[#d95424] focus:bg-white"
                      />
                    </div>
                    <p className="mt-1.5 px-1 text-[11px] font-medium text-[#8b857e]">
                      {filteredDropdownWards.length} / {assignedWards.length} {t('Wards')}
                    </p>
                  </div>

                  <div className="max-h-[55vh] overflow-y-auto p-1.5">
                    {filteredDropdownWards.length > 0 ? (
                      filteredDropdownWards.map((item) => (
                        <button
                          key={String(item.id ?? item.resolvedWardName)}
                          type="button"
                          onClick={() => {
                            setSelectedWardName(item.resolvedWardName)
                            setUrlWard({
                              wardNo: String(item.wardNo ?? '').trim() || null,
                              wardName: item.resolvedWardName,
                            })
                            const searchParams = new URLSearchParams(window.location.search)
                            const wardNo = String(item.wardNo ?? '').trim()
                            if (wardNo) {
                              searchParams.set('wardNo', wardNo)
                              searchParams.delete('wardName')
                            } else {
                              searchParams.delete('wardNo')
                              searchParams.set('wardName', item.resolvedWardName)
                            }
                            const queryString = searchParams.toString()
                            router.replace(queryString ? `/search?${queryString}` : '/search', {
                              scroll: false,
                            })
                            setWardDropdownQuery('')
                            setWardOpen(false)
                          }}
                          className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition hover:bg-orange-50 ${
                            activeWardName === item.resolvedWardName
                              ? 'bg-orange-50/70 font-semibold text-[#d95424]'
                              : ''
                          }`}
                        >
                          {item.resolvedWardName}
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-4 text-center text-xs text-[#8b857e]">
                        {t('No wards found.')}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-[#f0ede8] bg-[#fcfbfa] p-1.5">
                    <Link
                      href={
                        matchedAssembly
                          ? `/assembly-constituency/${getAssemblySlug(matchedAssembly)}`
                          : '/wards'
                      }
                      onClick={() => {
                        setWardDropdownQuery('')
                        setWardOpen(false)
                      }}
                      className="flex w-full items-center justify-center rounded-lg px-3 py-2 text-xs font-semibold text-[#d95424] transition hover:bg-[#fff7f0]"
                    >
                      {t('View All Wards')}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="absolute -bottom-7 left-5 right-5 z-10 mx-auto max-w-6xl sm:left-8 sm:right-8">
            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className="flex h-[58px] items-center gap-2.5 rounded-2xl border border-black/[0.04] bg-white pl-4 pr-2 text-[#79736d] shadow-[0_10px_28px_rgba(85,49,23,0.12)] sm:gap-3 sm:pl-5 sm:pr-2.5"
            >
              <Search size={19} className="shrink-0 text-[#d96932]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search by voter name, EPIC, mobile, or address...')}
                aria-label={t('Search voters by name or voter ID')}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#282521] outline-none placeholder:text-[#aaa39c] sm:text-[15px]"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t('Clear search')}
                  onClick={() => {
                    setQuery('')
                    setDebouncedQuery('')
                  }}
                  className="rounded-md p-1 text-[#8f8982] hover:bg-[#f4f1ed]"
                >
                  <X size={16} />
                </button>
              )}
              <button
                type="submit"
                className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#d95424] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] active:scale-[0.98] sm:px-5 sm:text-sm"
              >
                {t('Search')}
              </button>
            </form>
          </div>
        </div>
      </header>
      <section id="voter-list" className="mx-auto max-w-6xl px-5 pb-14 pt-[68px] sm:px-8 sm:pt-[76px]">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.025em]">
              {selectedConstituencyLabel
                ? t(selectedConstituencyLabel)
                : t('Registered voters')}
            </h2>
            <p className="mt-1 text-sm text-[#8b857e]">
              {activeWardName
                ? t('{count} voters in {ward}', {
                    count: totalCount,
                    ward: activeWardName,
                  })
                : selectedConstituencyLabel
                  ? t('No wards assigned in {constituency}', {
                      constituency: t(selectedConstituencyLabel),
                    })
                  : t('Select a ward to view voter records')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t('Filter by age')}
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value as typeof ageFilter)}
              className="h-9 rounded-xl border border-[#e7e2dc] bg-white px-3 text-xs font-medium text-[#282521] outline-none focus:border-[#d95424]"
            >
              <option value="all">{t('All Ages')}</option>
              <option value="18-25">18–25</option>
              <option value="26-40">26–40</option>
              <option value="41-60">41–60</option>
              <option value="60+">60+</option>
            </select>
            <select
              aria-label={t('Filter by gender')}
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as typeof genderFilter)}
              className="h-9 rounded-xl border border-[#e7e2dc] bg-white px-3 text-xs font-medium text-[#282521] outline-none focus:border-[#d95424]"
            >
              <option value="all">{t('All Genders')}</option>
              <option value="male">{t('Male')}</option>
              <option value="female">{t('Female')}</option>
              <option value="other">{t('Other')}</option>
            </select>
            <select
              aria-label={t('Filter by area')}
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="h-9 max-w-[180px] rounded-xl border border-[#e7e2dc] bg-white px-3 text-xs font-medium text-[#282521] outline-none focus:border-[#d95424]"
            >
              <option value="all">{t('All Areas')}</option>
              {areaOptions.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
            <select
              aria-label={t('Sort voters')}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              className="h-9 rounded-xl border border-[#e7e2dc] bg-white px-3 text-xs font-medium text-[#282521] outline-none focus:border-[#d95424]"
            >
              <option value="default">{t('Sort: Default')}</option>
              <option value="az">{t('Sort: A–Z')}</option>
              <option value="za">{t('Sort: Z–A')}</option>
            </select>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-[#ebe7e1] bg-white shadow-[0_2px_12px_rgba(54,42,30,0.035)]">
          <div className="hidden grid-cols-[1fr_220px] border-b border-[#f0ede8] bg-[#fcfbfa] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#a19a92] sm:grid sm:px-6">
            <span>{t('Voter')}</span>
            <span>{t('Voter ID')}</span>
          </div>

          {activeErrorMessage ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#d95424]">
                <AlertCircle size={21} />
              </div>
              <p className="text-sm font-semibold text-[#282521]">{activeErrorMessage}</p>
              {isAuthError ? (
                <Link
                  href="/login"
                  className="mt-4 inline-flex items-center rounded-xl bg-[#d95424] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#c34719]"
                >
                  {t('Login')}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (assembliesQuery.isError) {
                      void assembliesQuery.refetch()
                    } else if (assemblyWardsQuery.isError) {
                      void assemblyWardsQuery.refetch()
                    } else {
                      void votersQuery.refetch()
                    }
                  }}
                  className="mt-4 inline-flex items-center rounded-xl bg-[#d95424] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#c34719]"
                >
                  {t('Retry')}
                </button>
              )}
            </div>
          ) : isInitialLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center" role="status">
              <Loader2 size={24} className="animate-spin text-[#d95424]" />
              <p className="text-sm text-[#79736d]">{t('Loading voter records...')}</p>
            </div>
          ) : voters.length > 0 ? (
            <>
              <ul className="divide-y divide-[#f2efeb]">
                {voters.map((voter) => {
                  const colorDotClass = getStatusColorDotClass(voter)
                  const voterIdentifier = voter.epicNumber || String(voter.id)
                  const subtitleParts = [
                    voter.relativeName,
                    voter.age ? `${voter.age} yrs` : null,
                    voter.gender,
                    voter.status,
                  ].filter(Boolean)

                  return (
                    <li key={String(voter.id)}>
                      <Link
                        href={`/voter/${voter.id}`}
                        className="group grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 transition hover:bg-[#fff9f5] sm:grid-cols-[1fr_220px] sm:px-6 sm:py-4"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`avatar avatar-${getAvatarTone(voter)} relative grid size-10 shrink-0 place-items-center rounded-full text-[12px] font-semibold transition group-hover:scale-105`}
                          >
                            {getInitials(voter.fullName)}
                            {colorDotClass && (
                              <span
                                aria-hidden="true"
                                className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-white ${colorDotClass}`}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#34302b] transition group-hover:text-[#d95424]">
                              {voter.fullName}
                            </p>
                            {subtitleParts.length > 0 ? (
                              <p className="mt-0.5 truncate text-[11px] text-[#8f8982]">
                                {subtitleParts.join(' · ')}
                              </p>
                            ) : (
                              <p className="mt-0.5 text-[11px] text-[#a29b93] sm:hidden">
                                {t('Voter ID')}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 sm:justify-between">
                          <span className="font-mono text-[11px] tracking-[-0.03em] text-[#817970] transition group-hover:text-[#d95424] sm:text-[12px]">
                            {voterIdentifier}
                          </span>
                          <ChevronRight
                            size={15}
                            className="hidden text-[#d95424] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 sm:block"
                          />
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>

              {votersQuery.hasNextPage && (
                <div
                  ref={loadMoreRef}
                  className="flex items-center justify-center border-t border-[#f2efeb] px-4 py-4 text-xs text-[#79736d]"
                >
                  {votersQuery.isFetchingNextPage ? (
                    <span className="inline-flex items-center gap-2" role="status">
                      <Loader2 size={15} className="animate-spin text-[#d95424]" />
                      {t('Loading more voters...')}
                    </span>
                  ) : votersQuery.isFetchNextPageError ? (
                    <button
                      type="button"
                      onClick={() => void votersQuery.fetchNextPage()}
                      className="font-semibold text-[#d95424] hover:underline"
                    >
                      {t('Failed to load more. Tap to retry')}
                    </button>
                  ) : (
                    <span>{t('Scroll to load more voters')}</span>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                <UserRound size={21} />
              </div>
              <p className="text-sm font-semibold">{t('No voters found')}</p>
              <p className="mt-1 text-sm text-[#89837b]">
                {t('Try another search term or adjust your filters.')}
              </p>
            </div>
          )}
        </div>
        <div id="about" className="mt-4 flex items-center gap-2 text-[11px] text-[#aaa39a]">
          <Users size={13} />
          <span>
            {activeWardName
              ? t('Directory for {ward} ward', { ward: activeWardName })
              : t('Voter Directory')}
          </span>
          <span className="ml-auto">
            {voters.length > 0
              ? t('Showing {loaded} of {total}', {
                  loaded: voters.length,
                  total: totalCount,
                })
              : t('Updated today')}
          </span>
        </div>
      </section>

      {/* Mobile Bottom Navigation Bar in Orange Theme (Home, Report, Search, Help, Profile) */}
      <BottomNav currentTab="search" />
    </main>
  )
}
