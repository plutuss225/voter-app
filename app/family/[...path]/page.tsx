'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Building,
  Check,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  Home,
  MapPin,
  Palette,
  Phone,
  Mail,
  Printer,
  ShieldCheck,
  Star,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import { useUserRole } from '@/components/RoleGuard'
import { VoterRecordStatusSelect } from '@/components/VoterRecordStatusSelect'
import { getVoterById, type FamilyMember } from '@/lib/voters-data'
import {
  additionalStatusColors,
  primaryStatusColors,
  statusColors,
} from '@/lib/voter-status'
import {
  isVoterRecordStatus,
  voterRecordStatusOptions,
  type VoterRecordStatus,
} from '@/lib/voter-record-status'

function getFamilyHref(path: string[]) {
  return `/family/${path.map((segment) => encodeURIComponent(segment)).join('/')}`
}

export default function FamilyMemberPage() {
  const params = useParams()
  const { t } = useLanguage()
  const currentRole = useUserRole()
  const canChangeColor = currentRole === 'field_executive'
  const path = Array.isArray(params.path) ? params.path : []
  const household = path[0] ? getVoterById(path[0]) : undefined
  const memberTrail = household
    ? path.slice(1).map((memberId) =>
        household.family.find((member) => member.id.toLowerCase() === memberId.toLowerCase()),
      )
    : []
  const currentMember = memberTrail[memberTrail.length - 1]

  const [activeTab, setActiveTab] = useState<'person' | 'family'>('person')
  const [recordStatus, setRecordStatus] = useState<VoterRecordStatus>('active')
  const [selectedStatus, setSelectedStatus] = useState('green')
  const [selectedAdditionalStatus, setSelectedAdditionalStatus] = useState<string | null>(null)
  const [isStarred, setIsStarred] = useState(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)

  useEffect(() => {
    if (!currentMember) return

    const savedStatus = localStorage.getItem(`voter_status_${currentMember.id}`)
    const savedRecordStatus = localStorage.getItem(`voter_record_status_${currentMember.id}`)
    const savedAdditionalStatus = localStorage.getItem(
      `voter_additional_status_${currentMember.id}`,
    )
    const savedPrimaryStatus = primaryStatusColors.find((item) => item.id === savedStatus)
    const legacyAdditionalStatus = additionalStatusColors.find(
      (item) => item.id === savedStatus,
    )

    setSelectedStatus(savedPrimaryStatus?.id ?? 'green')
    if (isVoterRecordStatus(savedRecordStatus)) {
      setRecordStatus(savedRecordStatus)
    }
    setSelectedAdditionalStatus(
      additionalStatusColors.find((item) => item.id === savedAdditionalStatus)?.id ??
        legacyAdditionalStatus?.id ??
        null,
    )

    const savedStarred = localStorage.getItem(`voter_starred_${currentMember.id}`)
    setIsStarred(savedStarred === 'true')
  }, [currentMember?.id])

  if (!household || !currentMember || memberTrail.some((member) => !member)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f7f5] px-4 text-center text-[#282521]">
        <div>
          <h1 className="text-xl font-bold">{t('Family member not found')}</h1>
          <Link
            href="/search"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft size={16} />
            {t('Back to Search')}
          </Link>
        </div>
      </main>
    )
  }

  const currentStatus = statusColors.find((item) => item.id === selectedStatus) ?? statusColors[0]
  const currentAdditionalStatus = statusColors.find(
    (item) => item.id === selectedAdditionalStatus,
  )
  const currentRecordStatus = voterRecordStatusOptions.find(
    (item) => item.id === recordStatus,
  ) ?? voterRecordStatusOptions[0]
  const recordStatusBadgeClass = {
    active: 'bg-emerald-500/20 text-emerald-100 ring-emerald-400/40',
    shifted: 'bg-amber-500/20 text-amber-100 ring-amber-300/40',
    dead: 'bg-rose-500/20 text-rose-100 ring-rose-300/40',
  }[recordStatus]
  const RecordStatusIcon = recordStatus === 'dead' ? X : recordStatus === 'shifted' ? MapPin : ShieldCheck
  const breadcrumbs = [
    { name: household.name, href: `/voter/${encodeURIComponent(household.id)}` },
    ...memberTrail.flatMap((member, index) =>
      member
        ? [{ name: member.name, href: getFamilyHref(path.slice(0, index + 2)) }]
        : [],
    ),
  ]
  const otherHouseholdMembers: FamilyMember[] = household.family.filter(
    (member) => member.id !== currentMember.id,
  )

  const handleStatusChange = (statusId: string) => {
    if (!canChangeColor) return
    if (!primaryStatusColors.some((item) => item.id === statusId)) return

    setSelectedStatus(statusId)
    localStorage.setItem(`voter_status_${currentMember.id}`, statusId)
  }

  const handleAdditionalStatusChange = (statusId: string) => {
    if (!canChangeColor) return
    if (!additionalStatusColors.some((item) => item.id === statusId)) return

    setSelectedAdditionalStatus(statusId)
    localStorage.setItem(`voter_additional_status_${currentMember.id}`, statusId)
  }

  const handleRecordStatusChange = (status: VoterRecordStatus) => {
    setRecordStatus(status)
    localStorage.setItem(`voter_record_status_${currentMember.id}`, status)
  }

  const handleToggleStarred = () => {
    const next = !isStarred
    setIsStarred(next)
    localStorage.setItem(`voter_starred_${currentMember.id}`, String(next))
  }

  return (
    <main className="print-receipt min-h-screen bg-[#f8f7f5] pb-24 text-[#282521] sm:pb-28">
      <div className="print-summary hidden">
        <Image
          src="/voter-slip-reference.png"
          alt=""
          width={768}
          height={1408}
          loading="eager"
          className="print-slip-template"
        />
        <div className="print-slip-content">
          <div className="print-slip-heading">
            <div className="print-slip-title">
              <h1>{t('Official Voter Information Slip')}</h1>
              <p>{t('2028 Roll')}</p>
            </div>
            <div className="print-slip-serial">
              <span>{t('Serial No.')}</span>
              <strong>N/A</strong>
            </div>
          </div>
          <div className="print-slip-divider" />
        <dl className="print-slip-grid">
          <div>
            <dt>{t('Voter Full Name')}</dt>
            <dd>{currentMember.name}</dd>
          </div>
          <div>
            <dt>{t('EPIC Number')}</dt>
            <dd>{t('Not recorded')}</dd>
          </div>
          <div>
            <dt>{t('Age / Gender')}</dt>
            <dd>{currentMember.age} {t('years')} / {t(currentMember.gender)}</dd>
          </div>
          <div>
            <dt>{t('Record Status')}</dt>
            <dd>{t(currentRecordStatus.label)}</dd>
          </div>
          <div>
            <dt>{t('Father / Guardian Name')}</dt>
            <dd>{t('Not recorded')}</dd>
          </div>
          <div>
            <dt>{t('Voter ID')}</dt>
            <dd>{currentMember.id}</dd>
          </div>
          <div>
            <dt>{t('Ward Number & Name')}</dt>
            <dd>{t(household.ward)}</dd>
          </div>
          <div>
            <dt>{t('Booth & Part No.')}</dt>
            <dd>{household.pollingStationNo} ({t('Part')} {household.partNo})</dd>
          </div>
          <div className="print-slip-wide">
            <dt>{t('Polling Station')}</dt>
            <dd>{t(household.pollingStation)}</dd>
          </div>
          <div className="print-slip-wide">
            <dt>{t('Registered Address')}</dt>
            <dd>
              {t(household.address.houseNo)}, {t(household.address.street)}, {t(household.address.locality)}, {t(household.address.city)} - {household.address.pincode}
            </dd>
          </div>
        </dl>
        </div>
      </div>
      <header className="print-profile-header relative overflow-hidden bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] pb-8 pt-5 text-white sm:pb-10 sm:pt-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,214,152,0.26),transparent_46%)]" />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link
              href={`/voter/${encodeURIComponent(household.id)}`}
              className="print:hidden inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold backdrop-blur transition hover:bg-white/25 sm:text-sm"
            >
              <ArrowLeft size={15} />
              {t('Back to Voter')}
            </Link>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset sm:text-xs ${recordStatusBadgeClass}`}>
              <RecordStatusIcon size={13} />
              {t(currentRecordStatus.label)}
            </span>
          </div>

          <nav aria-label={t('Breadcrumb')} className="mt-4">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
              {breadcrumbs.map((breadcrumb, index) => {
                const isCurrent = index === breadcrumbs.length - 1
                return (
                  <li
                    key={`${breadcrumb.href}-${index}`}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {index > 0 && <ChevronRight size={14} className="shrink-0 text-white/70" />}
                    {isCurrent ? (
                      <span aria-current="page" className="truncate font-bold text-white">
                        {breadcrumb.name}
                      </span>
                    ) : (
                      <Link
                        href={breadcrumb.href}
                        className="truncate text-white/80 transition hover:text-white hover:underline"
                      >
                        {breadcrumb.name}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>

          <div className="mt-5 flex items-center gap-4">
            <div
              className={`avatar avatar-${currentMember.color} grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-bold shadow-md sm:size-20 sm:text-2xl`}
            >
              {currentMember.initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white/80">{t(currentMember.relation)}</p>
              <h1 className="truncate text-xl font-bold sm:text-2xl">{currentMember.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90 sm:text-sm">
                <span className="font-mono">{currentMember.id}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} />
                  {t(household.ward.split(' · ')[0])}
                </span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2 py-1 text-[11px] font-semibold">
                  <span className={`size-2.5 rounded-full ${currentStatus.dotClass}`} />
                  {t(currentStatus.name)} ({t(currentStatus.label)})
                </span>
                {currentAdditionalStatus && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2 py-1 text-[11px] font-semibold">
                    <span className={`size-2.5 rounded-full ${currentAdditionalStatus.dotClass}`} />
                    {t(currentAdditionalStatus.name)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="relative mx-auto -mt-2 max-w-5xl px-3.5 pb-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#ebe7e1] bg-white shadow-[0_12px_36px_rgba(54,42,30,0.06)] sm:rounded-3xl">
          <div className="flex border-b border-[#f0ede8] bg-[#fcfbfa] px-2 pt-1 sm:px-6 sm:pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('person')}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:text-sm ${
                activeTab === 'person'
                  ? 'border-[#d95424] text-[#d95424]'
                  : 'border-transparent text-[#7a746e] hover:text-[#282521]'
              }`}
            >
              <UserRound size={15} />
              {t('Person')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('family')}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:text-sm ${
                activeTab === 'family'
                  ? 'border-[#d95424] text-[#d95424]'
                  : 'border-transparent text-[#7a746e] hover:text-[#282521]'
              }`}
            >
              <Users size={15} />
              {t('His Family')}
              <span className="rounded-full bg-[#f0ebe5] px-1.5 py-0.5 text-[10px]">
                {household.family.length + 1}
              </span>
            </button>
          </div>

          {activeTab === 'person' ? (
            <div className="p-4 sm:p-6 md:p-8">
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <UserRound size={16} className="text-[#d95424]" />
                    {t('Personal Information')}
                  </div>
                  <dl className="divide-y divide-[#ede9e3] text-sm">
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Full Name')}</dt>
                      <dd className="text-right font-semibold">{currentMember.name}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Relationship')}</dt>
                      <dd className="text-right font-semibold">{t(currentMember.relation)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Age / Gender')}</dt>
                      <dd className="text-right font-semibold">
                        {currentMember.age} {t('years')} · {t(currentMember.gender)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Date of Birth')}</dt>
                      <dd className="text-right text-xs text-[#8a837c]">
                        {t('Not recorded for this family member')}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Guardian')}</dt>
                      <dd className="text-right text-xs text-[#8a837c]">
                        {t('Not recorded for this family member')}
                      </dd>
                    </div>
                    {currentMember.occupation && (
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="text-[#88817a]">{t('Occupation')}</dt>
                        <dd className="text-right font-semibold">{t(currentMember.occupation)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Verification status')}</dt>
                      <dd>
                        <VoterRecordStatusSelect
                          label={`${t('Voter Status')} - ${currentMember.name}`}
                          value={recordStatus}
                          onChange={handleRecordStatusChange}
                        />
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Campaign Category')}</dt>
                      <dd className="flex flex-wrap justify-end gap-x-3 gap-y-1 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`size-2.5 rounded-full ${currentStatus.dotClass}`} />
                          {t(currentStatus.name)} ({t(currentStatus.label)})
                        </span>
                        {currentAdditionalStatus && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`size-2.5 rounded-full ${currentAdditionalStatus.dotClass}`} />
                            {t(currentAdditionalStatus.name)}
                          </span>
                        )}
                        {isStarred && <Star size={13} className="fill-amber-400 text-amber-500" />}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <Building size={16} className="text-[#d95424]" />
                    {t('Electoral & Polling Details')}
                  </div>
                  <dl className="divide-y divide-[#ede9e3] text-sm">
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Voter ID')}</dt>
                      <dd className="text-right font-mono font-semibold">{currentMember.id}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Ward Constituency')}</dt>
                      <dd className="text-right font-semibold">{t(household.ward)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Station Name & Room')}</dt>
                      <dd className="text-right font-semibold">{t(household.pollingStation)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Booth ID:')}</dt>
                      <dd className="text-right font-semibold">{household.pollingStationNo}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Part')}</dt>
                      <dd className="text-right font-semibold">{household.partNo}</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('Registration Date')}</dt>
                      <dd className="text-right text-xs text-[#8a837c]">
                        {t('Not recorded for this family member')}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-2.5">
                      <dt className="text-[#88817a]">{t('EPIC Card No.')}</dt>
                      <dd className="text-right text-xs text-[#8a837c]">{t('Not recorded for this family member')}</dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <Home size={16} className="text-[#d95424]" />
                    {t('Residential Address')}
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <p className="font-semibold">{t(household.address.houseNo)}</p>
                    <p className="text-[#645e57]">{t(household.address.street)}</p>
                    <p className="text-[#645e57]">
                      {t(household.address.locality)}, {t(household.address.city)} - {household.address.pincode}
                    </p>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <Phone size={16} className="text-[#d95424]" />
                    {t('Contact Information')}
                  </div>
                  <p className="text-sm text-[#79736d]">{t('No individual contact information is recorded for this family member.')}</p>
                  <div className="mt-3 flex items-center gap-2 border-t border-[#ede9e3] pt-3 text-xs text-[#79736d]">
                    <Mail size={14} />
                    {t('Contact details are not available')}
                  </div>
                </section>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-6 md:p-8">
              <section className="mb-5 rounded-2xl border border-[#fae2d0] bg-gradient-to-r from-[#fff7f0] to-[#fbf8f5] p-4 sm:p-5">
                <h2 className="text-sm font-bold sm:text-base">{t('Household Members')}</h2>
                <p className="mt-1 text-xs text-[#7f776e]">
                  {t('Registered electors residing at {address}', {
                    address: `${household.address.houseNo}, ${t(household.address.locality)}`,
                  })}
                </p>
              </section>
              <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                <Link
                  href={`/voter/${encodeURIComponent(household.id)}`}
                  className="rounded-2xl border-2 border-[#d95424]/40 bg-[#fffbf8] p-4 shadow-sm transition hover:shadow-md sm:p-5"
                >
                  <p className="text-[10px] font-bold uppercase text-[#c4491c]">
                    {t('Primary Elector (Self)')}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <div
                      className={`avatar avatar-${household.color} grid size-11 shrink-0 place-items-center rounded-full text-xs font-bold`}
                    >
                      {household.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold">{household.name}</p>
                      <p className="text-xs text-[#d95424]">{t('Current Profile')}</p>
                    </div>
                  </div>
                </Link>
                {household.family.map((member) => (
                  <Link
                    key={member.id}
                    href={getFamilyHref([...path, member.id])}
                    className="rounded-2xl border border-[#ebe7e1] bg-white p-4 transition hover:border-[#d95424]/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95424] sm:p-5"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`avatar avatar-${member.color} grid size-11 shrink-0 place-items-center rounded-full text-xs font-bold`}
                      >
                        {member.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{member.name}</p>
                        <p className="text-xs text-[#8a837c]">{t(member.relation)}</p>
                      </div>
                      <ChevronRight size={16} className="shrink-0 text-[#a09890]" />
                    </div>
                    <p className="mt-3 border-t border-[#f2efeb] pt-2.5 text-xs text-[#79736d]">
                      {member.age} {t('yrs')} · {t(member.gender)} · {t(member.status)}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto mt-5 flex max-w-5xl justify-center px-3.5 sm:px-6 lg:px-8 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
        >
          <Printer size={16} />
          {t('Print')}
        </button>
      </div>

      <nav
        aria-label={t('Voter status control bar')}
        className="print:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#e7e2dc] bg-white/95 px-3.5 py-2.5 shadow-[0_-8px_24px_rgba(40,30,20,0.08)] backdrop-blur-md sm:px-6 sm:py-3"
      >
        <LanguageSwitcher className="absolute -top-9 right-3 shadow-sm sm:hidden" />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-3">
          {canChangeColor ? (
            <button
              type="button"
              onClick={() => setStatusDialogOpen(true)}
              className="group flex min-w-0 items-center gap-2 rounded-xl border border-[#ebe5de] bg-[#faf8f6] px-2.5 py-1.5 text-left transition hover:border-[#d95424]/50 hover:bg-[#fff9f5] sm:px-3.5 sm:py-2"
            >
              <span className={`size-3.5 shrink-0 rounded-full ring-2 ring-white ${currentStatus.dotClass}`} />
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase leading-none tracking-wider text-[#8a837c]">
                  {t('Voter Status')}
                </span>
                <span className="mt-0.5 block truncate text-xs font-bold sm:text-sm">
                  {t(currentStatus.name)} ({t(currentStatus.label)})
                </span>
                <span className="block truncate text-[10px] text-[#79736d]">
                  {t('Additional color')}: {currentAdditionalStatus ? t(currentAdditionalStatus.name) : t('Not selected')}
                </span>
              </span>
              <ChevronUp size={14} className="shrink-0 text-[#a09890]" />
            </button>
          ) : (
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#ebe5de] bg-[#faf8f6] px-2.5 py-1.5 text-left sm:px-3.5 sm:py-2">
              <span className={`size-3.5 shrink-0 rounded-full ring-2 ring-white ${currentStatus.dotClass}`} />
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase leading-none tracking-wider text-[#8a837c]">
                  {t('Voter Status')}
                </span>
                <span className="mt-0.5 block truncate text-xs font-bold sm:text-sm">
                  {t(currentStatus.name)} ({t(currentStatus.label)})
                </span>
                <span className="block truncate text-[10px] text-[#79736d]">
                  {t('Additional color')}: {currentAdditionalStatus ? t(currentAdditionalStatus.name) : t('Not selected')}
                </span>
              </span>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canChangeColor && (
              <button
                type="button"
                onClick={() => setStatusDialogOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-[#ebe5de] bg-white px-2.5 py-2 text-xs font-semibold shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] sm:px-4 sm:py-2.5 sm:text-sm"
              >
                <Palette size={15} className="text-[#d95424]" />
                <span className="hidden sm:inline">{t('Change Color')}</span>
                <span className="sm:hidden">{t('Status')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleStarred}
              aria-pressed={isStarred}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                isStarred
                  ? 'border border-amber-300 bg-amber-50 text-amber-900 shadow-sm'
                  : 'border border-[#ebe5de] bg-white text-[#5f5952] shadow-sm hover:border-amber-300 hover:text-amber-700'
              }`}
            >
              <Star size={16} className={isStarred ? 'fill-amber-400 text-amber-500' : 'text-[#9c948b]'} />
              <span className="hidden xs:inline">{isStarred ? t('Starred') : t('Star Mark')}</span>
            </button>
          </div>
        </div>
      </nav>

      {statusDialogOpen && canChangeColor && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setStatusDialogOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#ebe5de] bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#f0ede8] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid size-8 place-items-center rounded-xl bg-[#fff3e9] text-[#d95424]">
                    <Palette size={18} />
                  </div>
                  <h2 className="text-base font-bold sm:text-lg">{t('Set Voter Status Color')}</h2>
                </div>
                <p className="mt-1 text-xs text-[#79736d]">
                  {t('Assign a color category to classify')} <span className="font-semibold">{currentMember.name}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatusDialogOpen(false)}
                aria-label={t('Close dialog')}
                className="grid size-8 place-items-center rounded-full text-[#8a837c] transition hover:bg-[#f5f2ed]"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#79736d]">
              {t('Choose one color from each group. Your choices are saved separately.')}
            </p>
            <StatusGroup
              title={t('Voter status')}
              colors={primaryStatusColors}
              selectedId={selectedStatus}
              onSelect={handleStatusChange}
              t={t}
            />
            <StatusGroup
              title={t('Additional color')}
              colors={additionalStatusColors}
              selectedId={selectedAdditionalStatus}
              onSelect={handleAdditionalStatusChange}
              t={t}
            />
            <div className="mt-5 flex justify-end border-t border-[#f0ede8] pt-3">
              <button
                type="button"
                onClick={() => setStatusDialogOpen(false)}
                className="w-full rounded-xl bg-[#d95424] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c34719] sm:w-auto"
              >
                {t('Done')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function StatusGroup({
  title,
  colors,
  selectedId,
  onSelect,
  t,
}: {
  title: string
  colors: typeof statusColors
  selectedId: string | null
  onSelect: (statusId: string) => void
  t: (text: string) => string
}) {
  return (
    <section className="mt-4 border-t border-[#f0ede8] pt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold">{title}</h3>
        <span className="text-[11px] font-medium text-[#79736d]">{t('Choose one')}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {colors.map((item) => {
          const isSelected = selectedId === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(item.id)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                isSelected
                  ? `${item.badgeClass} ring-2 ring-offset-1 font-semibold shadow-sm`
                  : 'border-[#ebe5de] bg-white hover:border-[#d95424]/40 hover:bg-[#fffbf8]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className={`size-5 shrink-0 rounded-full shadow-inner ring-2 ring-white ${item.dotClass}`} />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold sm:text-sm">{t(item.name)}</span>
                  {item.name !== item.label && (
                    <span className="block truncate text-[11px] text-[#78726b]">({t(item.label)})</span>
                  )}
                </span>
              </span>
              {isSelected && <Check size={16} className="ml-2 shrink-0 text-current" />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
