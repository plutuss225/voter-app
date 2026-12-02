'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  User,
  Users,
  Phone,
  Mail,
  Printer,
  Home,
  Vote,
  Sparkles,
  Building,
  UserRound,
  Star,
  Palette,
  X,
  Check,
  ChevronUp,
} from 'lucide-react'
import { getVoterById } from '@/lib/voters-data'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import { VoterRecordStatusSelect } from '@/components/VoterRecordStatusSelect'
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

export default function VoterDetailsPage() {
  const params = useParams()
  const { t } = useLanguage()
  const rawId = typeof params?.id === 'string' ? params.id : Array.isArray(params?.id) ? params.id[0] : ''
  const voter = getVoterById(rawId)
  const [activeTab, setActiveTab] = useState<'person' | 'family'>('person')
  const [recordStatus, setRecordStatus] = useState<VoterRecordStatus>('active')
  const [familyRecordStatuses, setFamilyRecordStatuses] = useState<
    Record<string, VoterRecordStatus>
  >({})

  // Status & Star Mark state
  const [selectedStatus, setSelectedStatus] = useState<string>(
    voter?.campaignStatus ?? 'green',
  )
  const [selectedAdditionalStatus, setSelectedAdditionalStatus] = useState<string | null>(null)
  const [isStarred, setIsStarred] = useState<boolean>(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState<boolean>(false)

  // Load persisted status & star mark from localStorage if available
  useEffect(() => {
    if (typeof window !== 'undefined' && voter?.id) {
      const savedStatus = localStorage.getItem(`voter_status_${voter.id}`)
      const savedAdditionalStatus = localStorage.getItem(`voter_additional_status_${voter.id}`)
      const savedRecordStatus = localStorage.getItem(`voter_record_status_${voter.id}`)
      const savedPrimaryStatus = primaryStatusColors.find((item) => item.id === savedStatus)
      const legacyAdditionalStatus = additionalStatusColors.find((item) => item.id === savedStatus)

      setSelectedStatus(savedPrimaryStatus?.id ?? voter.campaignStatus ?? 'green')
      if (isVoterRecordStatus(savedRecordStatus)) {
        setRecordStatus(savedRecordStatus)
      }
      const savedFamilyRecordStatuses: Record<string, VoterRecordStatus> = {}
      for (const member of voter.family) {
        const savedFamilyRecordStatus = localStorage.getItem(
          `voter_record_status_${member.id}`,
        )
        if (isVoterRecordStatus(savedFamilyRecordStatus)) {
          savedFamilyRecordStatuses[member.id] = savedFamilyRecordStatus
        }
      }
      setFamilyRecordStatuses(savedFamilyRecordStatuses)
      setSelectedAdditionalStatus(
        additionalStatusColors.find((item) => item.id === savedAdditionalStatus)?.id ??
          legacyAdditionalStatus?.id ??
          null,
      )

      const savedStarred = localStorage.getItem(`voter_starred_${voter.id}`)
      if (savedStarred !== null) {
        setIsStarred(savedStarred === 'true')
      }
    }
  }, [voter?.campaignStatus, voter?.family, voter?.id])

  const handleStatusChange = (statusId: string) => {
    if (!primaryStatusColors.some((item) => item.id === statusId)) return

    setSelectedStatus(statusId)
    if (typeof window !== 'undefined' && voter?.id) {
      localStorage.setItem(`voter_status_${voter.id}`, statusId)
    }
  }

  const handleAdditionalStatusChange = (statusId: string) => {
    if (!additionalStatusColors.some((item) => item.id === statusId)) return

    setSelectedAdditionalStatus(statusId)
    if (typeof window !== 'undefined' && voter?.id) {
      localStorage.setItem(`voter_additional_status_${voter.id}`, statusId)
    }
  }

  const handleRecordStatusChange = (status: VoterRecordStatus) => {
    if (!voter) return

    setRecordStatus(status)
    localStorage.setItem(`voter_record_status_${voter.id}`, status)
  }

  const handleFamilyRecordStatusChange = (
    memberId: string,
    status: VoterRecordStatus,
  ) => {
    setFamilyRecordStatuses((statuses) => ({ ...statuses, [memberId]: status }))
    localStorage.setItem(`voter_record_status_${memberId}`, status)
  }

  const handleToggleStarred = () => {
    const next = !isStarred
    setIsStarred(next)
    if (typeof window !== 'undefined' && voter?.id) {
      localStorage.setItem(`voter_starred_${voter.id}`, String(next))
    }
  }

  const currentStatus = statusColors.find((c) => c.id === selectedStatus) || statusColors[0]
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

  if (!voter) {
    return (
      <main className="min-h-screen bg-[#f8f7f5] text-[#282521]">
        <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
          <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32] sm:size-16">
            <UserRound size={28} className="sm:size-8" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-[#282521] sm:text-xl">{t('Voter Not Found')}</h1>
          <p className="mt-2 text-xs text-[#79736d] sm:text-sm">
            {t('We could not find any registered voter with ID')}{' '}
            <span className="font-mono font-semibold text-[#282521]">{rawId}</span>.
          </p>
          <Link
            href="/search"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] active:scale-[0.98] sm:px-5 sm:text-sm"
          >
            <ArrowLeft size={16} />
            <span>{t('Back to Directory')}</span>
          </Link>
        </div>
      </main>
    )
  }

  const primaryPrintSlip = {
    id: voter.id,
    name: voter.name,
    age: voter.age,
    gender: voter.gender,
    recordStatus,
    serialNo: voter.serialNo,
    epicNumber: voter.epicNumber,
    guardianName: voter.guardianName,
    relation: null as string | null,
  }
  const printSlips =
    activeTab === 'family'
      ? [
          primaryPrintSlip,
          ...voter.family.map((member) => ({
            id: member.id,
            name: member.name,
            age: member.age,
            gender: member.gender,
            recordStatus: familyRecordStatuses[member.id] ?? 'active',
            serialNo: null,
            epicNumber: null,
            guardianName: null,
            relation: member.relation,
          })),
        ]
      : [primaryPrintSlip]

  return (
    <main className="print-receipt min-h-screen bg-[#f8f7f5] pb-24 text-[#282521] sm:pb-28">
      {printSlips.map((slip, index) => (
        <div
          key={slip.id}
          className={`print-summary hidden ${index === printSlips.length - 1 ? 'print-summary-last' : ''}`}
        >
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
              {slip.serialNo && (
                <div className="print-slip-serial">
                  <span>{t('Serial No.')}</span>
                  <strong>#{slip.serialNo}</strong>
                </div>
              )}
            </div>
            <div className="print-slip-divider" />
            <dl className="print-slip-grid">
              <div>
                <dt>{t('Voter Full Name')}</dt>
                <dd>{slip.name}</dd>
              </div>
              {slip.epicNumber && (
                <div>
                  <dt>{t('EPIC Number')}</dt>
                  <dd>{slip.epicNumber}</dd>
                </div>
              )}
              <div>
                <dt>{t('Age / Gender')}</dt>
                <dd>{slip.age} {t('years')} / {t(slip.gender)}</dd>
              </div>
              <div>
                <dt>{t('Record Status')}</dt>
                <dd>
                  {t(
                    voterRecordStatusOptions.find((option) => option.id === slip.recordStatus)?.label ??
                      voterRecordStatusOptions[0].label,
                  )}
                </dd>
              </div>
              {slip.guardianName && (
                <div>
                  <dt>{t('Father / Guardian Name')}</dt>
                  <dd>{slip.guardianName}</dd>
                </div>
              )}
              {slip.relation && (
                <div>
                  <dt>{t('Relationship')}</dt>
                  <dd>{t(slip.relation)}</dd>
                </div>
              )}
              <div>
                <dt>{t('Voter ID')}</dt>
                <dd>{slip.id}</dd>
              </div>
              <div>
                <dt>{t('Ward Number & Name')}</dt>
                <dd>{t(voter.ward)}</dd>
              </div>
              <div>
                <dt>{t('Booth & Part No.')}</dt>
                <dd>{voter.pollingStationNo} ({t('Part')} {voter.partNo})</dd>
              </div>
              <div className="print-slip-wide">
                <dt>{t('Polling Station')}</dt>
                <dd>{t(voter.pollingStation)}</dd>
              </div>
              <div className="print-slip-wide">
                <dt>{t('Registered Address')}</dt>
                <dd>
                  {t(voter.address.houseNo)}, {t(voter.address.street)}, {t(voter.address.locality)}, {t(voter.address.city)} - {voter.address.pincode}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ))}
      {/* Header Banner */}
      <header className="print-profile-header relative bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] pb-20 pt-5 text-white sm:pb-28 sm:pt-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,214,152,0.26),transparent_46%)]" />
        <div className="relative mx-auto max-w-5xl px-3.5 sm:px-6 lg:px-8">
          {/* Top navigation */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/search"
              className="print:hidden inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur transition hover:bg-white/25 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">{t('Back to Directory')}</span>
              <span className="sm:hidden">{t('Directory')}</span>
            </Link>
            <div className="flex items-center gap-2">
              {isStarred && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur ring-1 ring-inset ring-amber-300/40 sm:text-xs">
                  <Star size={12} className="fill-amber-300 text-amber-300" />
                  {t('Star Marked')}
                </span>
              )}
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur ring-1 ring-inset sm:px-3 sm:text-xs ${recordStatusBadgeClass}`}>
                <RecordStatusIcon size={13} />
                <span>{t(currentRecordStatus.label)}</span>
              </span>
            </div>
          </div>

          {/* Voter Hero Profile */}
          <div className="mt-6 flex flex-row items-start gap-3 sm:items-center sm:gap-6">
            <div
              className={`avatar avatar-${voter.color} grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-bold shadow-md sm:size-20 sm:text-2xl md:size-24 md:text-3xl`}
            >
              {voter.initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">
                  {voter.name}
                </h1>
                {isStarred && (
                  <button
                    type="button"
                    onClick={handleToggleStarred}
                    title={t('Click to remove star')}
                    className="grid size-6 place-items-center rounded-full bg-amber-400 text-amber-950 shadow-sm transition hover:scale-110"
                  >
                    <Star size={13} className="fill-current" />
                  </button>
                )}
                <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset sm:text-xs ${recordStatusBadgeClass}`}>
                  <RecordStatusIcon size={11} /> {t(currentRecordStatus.label)}
                </span>

                {/* Status Color Badge in Header */}
                <button
                  type="button"
                  onClick={() => setStatusDialogOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-white/30"
                  title={t('Click to change status')}
                >
                  <span className={`size-2.5 rounded-full shadow-sm ${currentStatus.dotClass}`} />
                  <span>{t(currentStatus.name)} ({t(currentStatus.label)})</span>
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90 sm:gap-x-4 sm:text-sm">
                <span className="font-mono font-medium text-white/95">{voter.id}</span>
                <span className="hidden text-white/40 sm:inline">•</span>
                <span>
                  EPIC: <span className="font-mono font-semibold">{voter.epicNumber}</span>
                </span>
                <span className="hidden text-white/40 sm:inline">•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} /> {t(voter.ward.split(' · ')[0])}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Card Container */}
      <div className="relative mx-auto -mt-12 max-w-5xl px-3.5 pb-2 sm:-mt-16 sm:px-6 sm:pb-3 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#ebe7e1] bg-white shadow-[0_12px_36px_rgba(54,42,30,0.06)] sm:rounded-3xl">
          {/* Two Tabs: Person & His Family */}
          <div className="flex border-b border-[#f0ede8] bg-[#fcfbfa] px-2 pt-1 sm:px-6 sm:pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('person')}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm ${
                activeTab === 'person'
                  ? 'border-[#d95424] text-[#d95424]'
                  : 'border-transparent text-[#7a746e] hover:text-[#282521]'
              }`}
            >
              <User size={15} />
              <span>{t('Person')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('family')}
              className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm ${
                activeTab === 'family'
                  ? 'border-[#d95424] text-[#d95424]'
                  : 'border-transparent text-[#7a746e] hover:text-[#282521]'
              }`}
            >
              <Users size={15} />
              <span>{t('His Family')}</span>
              <span
                className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold sm:px-2 sm:py-0.5 sm:text-xs ${
                  activeTab === 'family'
                    ? 'bg-[#ffe9dc] text-[#c4491c]'
                    : 'bg-[#f0ebe5] text-[#7a746e]'
                }`}
              >
                {voter.family.length}
              </span>
            </button>
          </div>

          {/* Tab 1: Person Details */}
          {activeTab === 'person' && (
            <div className="p-4 sm:p-6 md:p-8">
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                {/* Identity & Demographics */}
                <div className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                    <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                      <User size={14} />
                    </div>
                    <span>{t('Personal Information')}</span>
                  </div>
                  <dl className="divide-y divide-[#ede9e3] text-xs sm:text-sm">
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Full Name')}</dt>
                      <dd className="font-semibold text-[#282521] sm:text-right">{voter.name}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Age / Gender')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {voter.age} {t('years')} • {t(voter.gender)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Date of Birth')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">{voter.dob}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">
                        {t(`${voter.guardianRelation}'s Name`)}
                      </dt>
                      <dd className="font-medium text-[#282521] sm:text-right">{voter.guardianName}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Voter Status')}</dt>
                      <dd className="sm:justify-end">
                        <VoterRecordStatusSelect
                          label={`${t('Voter Status')} - ${voter.name}`}
                          value={recordStatus}
                          onChange={handleRecordStatusChange}
                        />
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Campaign Category')}</dt>
                      <dd className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-[#282521] sm:justify-end">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`size-2.5 rounded-full ${currentStatus.dotClass}`} />
                          <span>{t(currentStatus.name)} ({t(currentStatus.label)})</span>
                        </span>
                        {currentAdditionalStatus && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`size-2.5 rounded-full ${currentAdditionalStatus.dotClass}`} />
                            <span>{t(currentAdditionalStatus.name)}</span>
                          </span>
                        )}
                        {isStarred && <Star size={13} className="fill-amber-400 text-amber-500" />}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Electoral Roll Information */}
                <div className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                    <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                      <Vote size={14} />
                    </div>
                    <span>{t('Electoral & Polling Details')}</span>
                  </div>
                  <dl className="divide-y divide-[#ede9e3] text-xs sm:text-sm">
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Voter ID')}</dt>
                      <dd className="font-mono font-semibold text-[#282521] sm:text-right">{voter.id}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('EPIC Card No.')}</dt>
                      <dd className="font-mono font-semibold text-[#282521] sm:text-right">{voter.epicNumber}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Ward Constituency')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">{t(voter.ward)}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Part / Serial No.')}</dt>
                      <dd className="font-mono font-medium text-[#282521] sm:text-right">
                        {t('Part')} {voter.partNo} • {t('Serial')} #{voter.serialNo}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Registration Date')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">{voter.registrationDate}</dd>
                    </div>
                  </dl>
                </div>

                {/* Polling Station */}
                <div className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                    <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                      <Building size={14} />
                    </div>
                    <span>{t('Designated Polling Station')}</span>
                  </div>
                  <div className="space-y-2.5 text-xs sm:text-sm">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#88817a] sm:text-xs">
                        {t('Station Name & Room')}
                      </p>
                      <p className="mt-1 font-semibold text-[#282521]">{t(voter.pollingStation)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#79736d] sm:text-xs">
                      <span className="rounded-md border border-[#e5e0d8] bg-white px-2 py-0.5 font-mono font-medium">
                        {t('Booth ID:')} {voter.pollingStationNo}
                      </span>
                      <span>• {t('Wheelchair Accessible')}</span>
                    </div>
                  </div>
                </div>

                {/* Residential Address & Contact */}
                <div className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                    <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                      <Home size={14} />
                    </div>
                    <span>{t('Residential Address')}</span>
                  </div>
                  <div className="space-y-1.5 text-xs sm:text-sm">
                    <p className="font-semibold text-[#282521]">{t(voter.address.houseNo)}</p>
                    <p className="text-[#645e57]">{t(voter.address.street)}</p>
                    <p className="text-[#645e57]">
                      {t(voter.address.locality)}, {t(voter.address.city)} - {voter.address.pincode}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#ede9e3] pt-2 text-[11px] text-[#79736d] sm:text-xs">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Phone size={11} /> {voter.contact.phone}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Mail size={11} /> {voter.contact.email}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: His Family */}
          {activeTab === 'family' && (
            <div className="p-4 sm:p-6 md:p-8">
              {/* Family overview header */}
              <div className="mb-5 rounded-2xl border border-[#fae2d0] bg-gradient-to-r from-[#fff7f0] to-[#fbf8f5] p-4 sm:mb-6 sm:p-5">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#282521] sm:text-base">{t('Household Members')}</h2>
                    <p className="mt-0.5 text-[11px] text-[#7f776e] sm:text-xs">
                      {t('Registered electors residing at {address}', {
                        address: `${voter.address.houseNo}, ${t(voter.address.locality)}`,
                      })}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#f0dfd2] bg-white px-2.5 py-1 text-xs font-semibold text-[#d95424] shadow-sm sm:self-auto sm:px-3 sm:py-1.5">
                    <Users size={13} /> {voter.family.length + 1} {t('Household Electors')}
                  </span>
                </div>
              </div>

              {/* Family members cards */}
              <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                {/* The Voter himself/herself as Head / Member */}
                <div className="rounded-2xl border-2 border-[#d95424]/40 bg-[#fffbf8] p-4 shadow-sm sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe9dc] px-2 py-0.5 text-[10px] font-bold text-[#c4491c] sm:text-[11px]">
                      <Sparkles size={11} /> {t('Primary Elector (Self)')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isStarred && (
                        <span className="grid size-5 place-items-center rounded-full bg-amber-100 text-amber-600">
                          <Star size={11} className="fill-current" />
                        </span>
                      )}
                      <span className="rounded-full bg-[#d95424] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white sm:text-[10px]">
                        {t('Current Profile')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className={`avatar avatar-${voter.color} grid size-11 shrink-0 place-items-center rounded-full text-xs font-bold sm:size-12 sm:text-sm`}
                    >
                      {voter.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-[#282521] sm:text-base">{voter.name}</p>
                        {isStarred && <Star size={13} className="fill-amber-400 text-amber-500 shrink-0" />}
                      </div>
                      <p className="text-[11px] font-medium text-[#d95424] sm:text-xs">{t('Self / Household Head')}</p>
                    </div>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#f4e9de] pt-2.5 text-[11px] text-[#6e6861] sm:text-xs">
                    <div>
                      <span className="text-[#968e85]">{t('Age / Gender:')}</span>
                      <p className="font-semibold text-[#282521]">{voter.age} {t('yrs')} • {t(voter.gender)}</p>
                    </div>
                    <div>
                      <span className="text-[#968e85]">{t('Status Color:')}</span>
                      <p className="font-semibold text-[#282521] flex items-center gap-1">
                        <span className={`size-2 rounded-full ${currentStatus.dotClass}`} />
                        <span>{t(currentStatus.name)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f4e9de] pt-2 text-[11px] sm:text-xs">
                    <span className="text-[#968e85]">{t('Voter Status')}</span>
                    <VoterRecordStatusSelect
                      label={`${t('Voter Status')} - ${voter.name}`}
                      value={recordStatus}
                      onChange={handleRecordStatusChange}
                    />
                  </div>
                </div>

                {/* Other Family Members */}
                {voter.family.map((member, index) => (
                  <div
                    key={member.id}
                    className="rounded-2xl border border-[#ebe7e1] bg-white p-4 transition hover:border-[#dbd3ca] hover:shadow-md sm:p-5"
                  >
                    <Link
                      href={`/family/${encodeURIComponent(voter.id)}/${encodeURIComponent(member.id)}`}
                      className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95424]"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`avatar avatar-${member.color} grid size-11 shrink-0 place-items-center rounded-full text-xs font-bold sm:size-12 sm:text-sm`}
                        >
                          {member.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#282521] sm:text-base">{member.name}</p>
                          <p className="text-[11px] font-semibold text-[#c45b2c] sm:text-xs">{t(member.relation)}</p>
                        </div>
                      </div>

                      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#f2efeb] pt-2.5 text-[11px] text-[#6e6861] sm:text-xs">
                        <div>
                          <span className="text-[#968e85]">{t('Age / Gender:')}</span>
                          <p className="font-semibold text-[#282521]">{member.age} {t('yrs')} • {t(member.gender)}</p>
                        </div>
                        <div>
                          <span className="text-[#968e85]">{t('Voter ID:')}</span>
                          <p className="font-mono font-semibold text-[#282521]">{member.id}</p>
                        </div>
                      </div>
                    </Link>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f7f5f2] pt-2 text-[11px] sm:text-xs">
                      <span className="text-[#968e85]">{t('Voter Status')}</span>
                      <VoterRecordStatusSelect
                        label={`${t('Voter Status')} - ${member.name}`}
                        value={familyRecordStatuses[member.id] ?? 'active'}
                        onChange={(status) => handleFamilyRecordStatusChange(member.id, status)}
                        menuPlacement={index === voter.family.length - 1 ? 'top' : 'bottom'}
                      />
                    </div>
                    {member.occupation && (
                      <div className="mt-1 flex justify-end">
                        <span className="truncate text-[10px] text-[#9a938a] sm:text-[11px]">
                          {t(member.occupation)}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto mt-3 flex max-w-5xl justify-center px-3.5 sm:px-6 lg:px-8 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
        >
          <Printer size={16} />
          {t('Print')}
        </button>
      </div>

      {/* Fixed Bottom Status Bar */}
      <nav
        aria-label={t('Voter status control bar')}
        className="print:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#e7e2dc] bg-white/95 px-3.5 py-2.5 backdrop-blur-md shadow-[0_-8px_24px_rgba(40,30,20,0.08)] sm:px-6 sm:py-3"
      >
        <LanguageSwitcher className="absolute -top-9 right-3 shadow-sm sm:hidden" />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-3">
          {/* Current status display & trigger button */}
          <button
            type="button"
            onClick={() => setStatusDialogOpen(true)}
            className="group flex min-w-0 items-center gap-2 rounded-xl border border-[#ebe5de] bg-[#faf8f6] px-2.5 py-1.5 text-left transition hover:border-[#d95424]/50 hover:bg-[#fff9f5] sm:px-3.5 sm:py-2"
          >
            <span
              className={`size-3.5 shrink-0 rounded-full shadow-inner ring-2 ring-white ${currentStatus.dotClass}`}
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8a837c] leading-none">
                {t('Voter Status')}
              </p>
              <p className="truncate text-xs font-bold text-[#282521] sm:text-sm mt-0.5">
                {t(currentStatus.name)}{' '}
                <span className="font-medium text-[#79736d]">({t(currentStatus.label)})</span>
              </p>
              <p className="truncate text-[10px] font-medium text-[#79736d] sm:text-xs">
                {t('Additional color')}: {currentAdditionalStatus ? t(currentAdditionalStatus.name) : t('Not selected')}
              </p>
            </div>
            <ChevronUp size={14} className="shrink-0 text-[#a09890] transition group-hover:text-[#d95424]" />
          </button>

          {/* Action buttons: Change Color & Star Mark */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Change Status Color Dialog Trigger */}
            <button
              type="button"
              onClick={() => setStatusDialogOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-[#ebe5de] bg-white px-2.5 py-2 text-xs font-semibold text-[#3c3731] shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Palette size={15} className="text-[#d95424]" />
              <span className="hidden sm:inline">{t('Change Color')}</span>
              <span className="sm:hidden">{t('Status')}</span>
            </button>

            {/* Star Mark Toggle Button */}
            <button
              type="button"
              onClick={handleToggleStarred}
              aria-pressed={isStarred}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                isStarred
                  ? 'border border-amber-300 bg-amber-50 text-amber-900 shadow-sm ring-1 ring-amber-300'
                  : 'border border-[#ebe5de] bg-white text-[#5f5952] shadow-sm hover:border-amber-300 hover:text-amber-700'
              }`}
            >
              <Star
                size={16}
                className={isStarred ? 'fill-amber-400 text-amber-500' : 'text-[#9c948b]'}
              />
              <span className="hidden xs:inline">{isStarred ? t('Starred') : t('Star Mark')}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Status Colors Dialog / Modal */}
      {statusDialogOpen && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setStatusDialogOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border border-[#ebe5de] bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dialog Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#f0ede8] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid size-8 place-items-center rounded-xl bg-[#fff3e9] text-[#d95424]">
                    <Palette size={18} />
                  </div>
                  <h2 className="text-base font-bold text-[#282521] sm:text-lg">{t('Set Voter Status Color')}</h2>
                </div>
                <p className="mt-1 text-xs text-[#79736d]">
                  {t('Assign a color category to classify')} <span className="font-semibold text-[#282521]">{voter.name}</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatusDialogOpen(false)}
                aria-label={t('Close dialog')}
                className="grid size-8 place-items-center rounded-full text-[#8a837c] transition hover:bg-[#f5f2ed] hover:text-[#282521]"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#79736d]">
              {t('Choose one color from each group. Your choices are saved separately.')}
            </p>

            <section className="mt-4" aria-labelledby="primary-status-heading">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 id="primary-status-heading" className="text-sm font-bold text-[#282521]">
                  {t('Voter status')}
                </h3>
                <span className="text-[11px] font-medium text-[#79736d]">{t('Choose one')}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {primaryStatusColors.map((item) => {
                  const isSelected = selectedStatus === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleStatusChange(item.id)}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? `${item.badgeClass} ring-2 ring-offset-1 font-semibold shadow-sm`
                          : 'border-[#ebe5de] bg-white hover:border-[#d95424]/40 hover:bg-[#fffbf8]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`size-5 shrink-0 rounded-full shadow-inner ring-2 ring-white ${item.dotClass}`} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#282521] sm:text-sm">{t(item.name)}</p>
                          <p className="truncate text-[11px] text-[#78726b]">({t(item.label)})</p>
                        </div>
                      </div>
                      {isSelected && <Check size={16} className="ml-2 shrink-0 text-current" />}
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="mt-5 border-t border-[#f0ede8] pt-4" aria-labelledby="additional-status-heading">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 id="additional-status-heading" className="text-sm font-bold text-[#282521]">
                  {t('Additional color')}
                </h3>
                <span className="text-[11px] font-medium text-[#79736d]">{t('Choose one')}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {additionalStatusColors.map((item) => {
                  const isSelected = selectedAdditionalStatus === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleAdditionalStatusChange(item.id)}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? `${item.badgeClass} ring-2 ring-offset-1 font-semibold shadow-sm`
                          : 'border-[#ebe5de] bg-white hover:border-[#d95424]/40 hover:bg-[#fffbf8]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`size-5 shrink-0 rounded-full shadow-inner ring-2 ring-white ${item.dotClass}`} />
                        <p className="truncate text-xs font-bold text-[#282521] sm:text-sm">{t(item.name)}</p>
                      </div>
                      {isSelected && <Check size={16} className="ml-2 shrink-0 text-current" />}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Star Mark Toggle inside dialog */}
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#ebe5de] bg-[#fbf9f7] p-3.5">
              <div className="flex items-center gap-2.5">
                <div
                  className={`grid size-8 place-items-center rounded-lg transition ${
                    isStarred ? 'bg-amber-100 text-amber-600' : 'bg-[#eeebe6] text-[#8a837c]'
                  }`}
                >
                  <Star size={17} className={isStarred ? 'fill-amber-400 text-amber-500' : ''} />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#282521] sm:text-sm">{t('Star Mark this Voter')}</p>
                  <p className="text-[11px] text-[#79736d]">{t('Mark as key elector / priority contact')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleStarred}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  isStarred
                    ? 'bg-amber-500 text-white shadow-sm hover:bg-amber-600'
                    : 'border border-[#dcd7d0] bg-white text-[#504a43] hover:bg-[#f6f3ee]'
                }`}
              >
                {isStarred ? t('Starred ★') : t('Add Star')}
              </button>
            </div>

            {/* Dialog Footer Actions */}
            <div className="mt-5 flex justify-end gap-2 border-t border-[#f0ede8] pt-3">
              <button
                type="button"
                onClick={() => setStatusDialogOpen(false)}
                className="w-full rounded-xl bg-[#d95424] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] active:scale-[0.98] sm:w-auto sm:text-sm"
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
