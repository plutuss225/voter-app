'use client'

import { useMemo, useState, useRef } from 'react'
import Link from 'next/link'
import BottomNav from '@/components/BottomNav'
import { ThemedDropdown } from '@/components/ThemedDropdown'
import {
  ChevronDown,
  Search,
  Menu,
  Users,
  MapPin,
  SlidersHorizontal,
  X,
  ChevronRight,
  UserRound,
} from 'lucide-react'
import { voters, wards, type Voter } from '@/lib/voters-data'
import { useLanguage } from '@/components/LanguageProvider'

type AgeRange = '' | '18-35' | '36-60' | 'over-60'
type SortOption = '' | 'name-asc' | 'name-desc' | 'age-asc' | 'age-desc'

export default function SearchPage() {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [ward, setWard] = useState(wards[0])
  const [wardOpen, setWardOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<Voter['status'] | ''>('')
  const [genderFilter, setGenderFilter] = useState<Voter['gender'] | ''>('')
  const [ageRange, setAgeRange] = useState<AgeRange>('')
  const [sortBy, setSortBy] = useState<SortOption>('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(
    () =>
      voters.filter(
        (voter) =>
          voter.ward === ward &&
          `${voter.name} ${voter.id}`.toLowerCase().includes(query.toLowerCase()) &&
          (!statusFilter || voter.status === statusFilter) &&
          (!genderFilter || voter.gender === genderFilter) &&
          (ageRange === '' ||
            (ageRange === '18-35' && voter.age >= 18 && voter.age <= 35) ||
            (ageRange === '36-60' && voter.age >= 36 && voter.age <= 60) ||
            (ageRange === 'over-60' && voter.age > 60)),
      ),
    [ageRange, genderFilter, query, statusFilter, ward],
  )

  const sortedVoters = useMemo(() => {
    if (!sortBy) return filtered

    return [...filtered].sort((first, second) => {
      switch (sortBy) {
        case 'name-asc':
          return first.name.localeCompare(second.name)
        case 'name-desc':
          return second.name.localeCompare(first.name)
        case 'age-asc':
          return first.age - second.age || first.name.localeCompare(second.name)
        case 'age-desc':
          return second.age - first.age || first.name.localeCompare(second.name)
      }
    })
  }, [filtered, sortBy])

  const clearFilters = () => {
    setStatusFilter('')
    setGenderFilter('')
    setAgeRange('')
  }

  const handleSearchNavClick = () => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 200)
  }

  return (
    <main className="min-h-screen bg-[#f8f7f5] pb-28 text-[#282521] md:pb-14">
      <header className="relative overflow-visible bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,214,152,0.26),transparent_46%)]" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="flex h-[76px] items-center justify-between border-b border-white/20">
            <div className="relative">
              <button
                type="button"
                onClick={() => setWardOpen(!wardOpen)}
                aria-expanded={wardOpen}
                className="flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2.5 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
              >
                <MapPin size={16} strokeWidth={2.2} />                 <span>{t(ward)}</span>
                <ChevronDown size={15} className={`transition ${wardOpen ? 'rotate-180' : ''}`} />
              </button>
              {wardOpen && (
                <div className="absolute left-0 top-[calc(100%+8px)] z-20 min-w-[240px] rounded-xl border border-black/5 bg-white p-1.5 text-[#282521] shadow-xl">
                  {wards.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setWard(item)
                        setWardOpen(false)
                      }}
                      className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-orange-50 ${
                        ward === item ? 'font-semibold text-[#d95424]' : ''
                      }`}
                    >
                      {t(item)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label={t('Open main menu')}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
              className="grid size-10 place-items-center rounded-xl border border-white/25 bg-white/10 transition hover:bg-white/20"
            >
              {menuOpen ? <X size={20} /> : <Menu size={21} />}
            </button>
          </div>
          {menuOpen && (
            <nav
              aria-label={t('Main menu')}
              className="absolute right-8 top-[66px] z-20 w-48 rounded-xl border border-black/5 bg-white p-2 text-sm text-[#282521] shadow-xl"
            >
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 font-medium hover:bg-orange-50"
              >
                {t('Home Dashboard')}
              </Link>
              <a
                href="#voter-list"
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 font-medium hover:bg-orange-50"
              >
                {t('Voter directory')}
              </a>
              <Link
                href="/profile"
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 font-medium hover:bg-orange-50"
              >
                {t('Officer Profile')}
              </Link>
            </nav>
          )}
          <div className="absolute -bottom-7 left-5 right-5 z-10 mx-auto max-w-6xl sm:left-8 sm:right-8">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="flex h-[58px] items-center gap-2.5 rounded-2xl border border-black/[0.04] bg-white pl-4 pr-2 text-[#79736d] shadow-[0_10px_28px_rgba(85,49,23,0.12)] sm:gap-3 sm:pl-5 sm:pr-2.5"
            >
              <Search size={19} className="shrink-0 text-[#d96932]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search by voter name or ID...')}
                aria-label={t('Search voters by name or voter ID')}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#282521] outline-none placeholder:text-[#aaa39c] sm:text-[15px]"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t('Clear search')}
                  onClick={() => setQuery('')}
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
            <h2 className="text-lg font-semibold tracking-[-0.025em]">{t('Registered voters')}</h2>
            <p className="mt-1 text-sm text-[#8b857e]">
              {t('{count} voters in {ward}', {
                count: filtered.length,
                ward: t(ward.split(' · ')[0]),
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={filterOpen}
              aria-controls="voter-filters"
              onClick={() => setFilterOpen(!filterOpen)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium shadow-sm transition hover:border-[#dbd3ca] ${
                filterOpen || statusFilter || genderFilter || ageRange
                  ? 'border-[#d95424] bg-[#fff9f5] text-[#d95424]'
                  : 'border-[#e9e5df] bg-white text-[#6f6961]'
              }`}
            >
              <SlidersHorizontal size={14} /> {t('Filter')}
            </button>
            <ThemedDropdown<SortOption>
              value={sortBy}
              label={t('Sort')}
              options={[
                { value: '', label: t('Sort') },
                { value: 'name-asc', label: t('Name (A-Z)') },
                { value: 'name-desc', label: t('Name (Z-A)') },
                { value: 'age-asc', label: t('Age (Youngest first)') },
                { value: 'age-desc', label: t('Age (Oldest first)') },
              ]}
              onChange={setSortBy}
              triggerClassName="rounded-lg border border-[#e9e5df] bg-white px-3 py-2 text-xs font-medium text-[#6f6961] hover:border-[#dbd3ca] hover:bg-white"
              menuAlignment="right"
            />
          </div>
        </div>
        {filterOpen && (
          <div
            id="voter-filters"
            className="mb-5 grid gap-3 rounded-xl border border-[#ebe7e1] bg-white p-4 shadow-sm sm:grid-cols-3 sm:p-5"
          >
            <label className="grid gap-1.5 text-xs font-medium text-[#6f6961]">
              {t('Record status')}
              <ThemedDropdown<Voter['status'] | ''>
                value={statusFilter}
                label={t('Record status')}
                options={[
                  { value: '', label: t('All statuses') },
                  { value: 'Verified', label: t('Verified') },
                  { value: 'Active', label: t('Active') },
                  { value: 'Under Review', label: t('Pending / Under Review') },
                ]}
                onChange={setStatusFilter}
                containerClassName="block w-full"
                triggerClassName="h-10 w-full justify-between rounded-lg border border-[#e9e5df] bg-white px-3 text-sm font-medium text-[#34302b] hover:bg-[#fff9f5]"
                menuAlignment="left"
                menuClassName="w-full min-w-0"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-[#6f6961]">
              {t('Gender')}
              <ThemedDropdown<Voter['gender'] | ''>
                value={genderFilter}
                label={t('Gender')}
                options={[
                  { value: '', label: t('All genders') },
                  { value: 'Male', label: t('Male') },
                  { value: 'Female', label: t('Female') },
                  { value: 'Other', label: t('Other') },
                ]}
                onChange={setGenderFilter}
                containerClassName="block w-full"
                triggerClassName="h-10 w-full justify-between rounded-lg border border-[#e9e5df] bg-white px-3 text-sm font-medium text-[#34302b] hover:bg-[#fff9f5]"
                menuAlignment="left"
                menuClassName="w-full min-w-0"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-[#6f6961]">
              {t('Age range')}
              <ThemedDropdown<AgeRange>
                value={ageRange}
                label={t('Age range')}
                options={[
                  { value: '', label: t('All ages') },
                  { value: '18-35', label: t('18-35') },
                  { value: '36-60', label: t('36-60') },
                  { value: 'over-60', label: t('Over 60') },
                ]}
                onChange={setAgeRange}
                containerClassName="block w-full"
                triggerClassName="h-10 w-full justify-between rounded-lg border border-[#e9e5df] bg-white px-3 text-sm font-medium text-[#34302b] hover:bg-[#fff9f5]"
                menuAlignment="left"
                menuClassName="w-full min-w-0"
              />
            </label>
            {(statusFilter || genderFilter || ageRange) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-left text-xs font-semibold text-[#d95424] hover:underline sm:col-span-3"
              >
                {t('Clear filters')}
              </button>
            )}
          </div>
        )}
        <div className="overflow-hidden rounded-2xl border border-[#ebe7e1] bg-white shadow-[0_2px_12px_rgba(54,42,30,0.035)]">
          <div className="hidden grid-cols-[1fr_220px] border-b border-[#f0ede8] bg-[#fcfbfa] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#a19a92] sm:grid sm:px-6">
            <span>{t('Voter')}</span>
            <span>{t('Voter ID')}</span>
          </div>
          {filtered.length ? (
            <ul className="divide-y divide-[#f2efeb]">
              {sortedVoters.map((voter) => (
                <li key={voter.id}>
                  <Link
                    href={`/voter/${voter.id}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 transition hover:bg-[#fff9f5] sm:grid-cols-[1fr_220px] sm:px-6 sm:py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`avatar avatar-${voter.color} grid size-10 shrink-0 place-items-center rounded-full text-[12px] font-semibold transition group-hover:scale-105`}
                      >
                        {voter.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#34302b] transition group-hover:text-[#d95424]">
                          {voter.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#a29b93] sm:hidden">{t('Voter ID')}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 sm:justify-between">
                      <span className="font-mono text-[11px] tracking-[-0.03em] text-[#817970] transition group-hover:text-[#d95424] sm:text-[12px]">
                        {voter.id}
                      </span>
                      <ChevronRight
                        size={15}
                        className="hidden text-[#d95424] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 sm:block"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                <UserRound size={21} />
              </div>
              <p className="text-sm font-semibold">{t('No voters found')}</p>
              <p className="mt-1 text-sm text-[#89837b]">{t('Try another name or voter ID.')}</p>
            </div>
          )}
        </div>
        <div id="about" className="mt-4 flex items-center gap-2 text-[11px] text-[#aaa39a]">
          <Users size={13} />
          <span>{t('Directory for {ward} ward', { ward: t(ward.split(' · ')[1]) })}</span>
          <span className="ml-auto">{t('Updated today')}</span>
        </div>
      </section>

      {/* Mobile Bottom Navigation Bar in Orange Theme (Home, Report, Search, Help, Profile) */}
      <BottomNav currentTab="search" />
    </main>
  )
}
