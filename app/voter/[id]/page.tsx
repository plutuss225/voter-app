'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams, useRouter } from 'next/navigation'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  User,
  Users,
  Phone,
  Printer,
  Home,
  Vote,
  Building,
  UserRound,
  Star,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronUp,
  Palette,
  Check,
  Pencil,
  Calendar,
  Search,
  X,
} from 'lucide-react'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import { useUserRole } from '@/components/RoleGuard'
import { ThemedDropdown } from '@/components/ThemedDropdown'
import { VoterRecordStatusSelect } from '@/components/VoterRecordStatusSelect'
import { normalizeUserRole, type UserRole } from '@/lib/api-client'
import { fieldExecutiveProfileQueryOptions } from '@/lib/field-executive-profile'
import {
  createExecutiveVoterMismatch,
  eventVisitsInfiniteQueryOptions,
  executiveEventsQueryOptions,
  type ExecutiveVoterMismatchInput,
  fieldExecutiveVoterDetailQueryOptions,
  FieldExecutiveVotersError,
  incrementPrOfficeVisit,
  prOfficeVisitsInfiniteQueryOptions,
  recordExecutiveEventVisit,
  updateVoterCondition,
  updateVoterStatus,
  updateVoterVip,
  voterVisitedEventsQueryOptions,
  type ExecutiveVoter,
  type ExecutiveVoterDetail,
} from '@/lib/field-executive-voters'
import {
  isVoterRecordStatus,
  type VoterRecordStatus,
} from '@/lib/voter-record-status'
import {
  primaryStatusColors,
  statusColors,
} from '@/lib/voter-status'

function displayValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const str = String(value).trim()
  return str === '' ? '—' : str
}

function formatIndianDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const raw = String(value).trim()
  if (!raw) return '—'
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw)
    ? raw.replace(' ', 'T')
    : raw
  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) return raw
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(parsed)
}

function getInitials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'V'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

function getAvatarTone(colorCode: string | null | undefined): string {
  switch (colorCode?.toLowerCase()) {
    case 'green':
      return 'mint'
    case 'blue':
      return 'blue'
    case 'yellow':
      return 'yellow'
    case 'red':
    case 'pink':
      return 'rose'
    case 'violet':
      return 'lavender'
    default:
      return 'peach'
  }
}

function getColorInfo(colorCode: string | null | undefined) {
  if (!colorCode) return null
  const normalized =
    colorCode.toLowerCase() === 'chocolate' ? 'chocolaty' : colorCode.toLowerCase()
  return statusColors.find((item) => item.id === normalized) ?? null
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString()
}

function getVoterRecordStatus(value: string | null | undefined): VoterRecordStatus {
  const normalized = value?.trim().toLowerCase() ?? null
  return isVoterRecordStatus(normalized) ? normalized : 'active'
}

const PR_OFFICE_VISIT_REASONS = [
  { value: 'Document Verification', label: 'Document Verification' },
  { value: 'Grievance / Complaint', label: 'Grievance / Complaint' },
  { value: 'Scheme / Welfare Inquiry', label: 'Scheme / Welfare Inquiry' },
  { value: 'Voter ID / Roll Correction', label: 'Voter ID / Roll Correction' },
  { value: 'Appointment / Meeting', label: 'Appointment / Meeting' },
  { value: 'General Inquiry', label: 'General Inquiry' },
  { value: 'other', label: 'Other' },
] as const

function getRoleVisitedInfo(
  record: Pick<ExecutiveVoter, 'eventVisitCount' | 'visitedEventIds' | 'totalPrVisitCount'>,
  role: UserRole | null,
): { isVisited: boolean; label: string; shortLabel: string } | null {
  if (role === 'event_executive') {
    const visited =
      (record.eventVisitCount ?? 0) > 0 || (record.visitedEventIds?.length ?? 0) > 0
    return {
      isVisited: visited,
      label: visited ? 'Event Visited' : 'Event Not Visited',
      shortLabel: visited ? 'Visited' : 'Not Visited',
    }
  }

  if (role === 'pr_office_executive') {
    const visited = (record.totalPrVisitCount ?? 0) > 0
    return {
      isVisited: visited,
      label: visited ? 'PR Office Visited' : 'PR Office Not Visited',
      shortLabel: visited ? 'Visited' : 'Not Visited',
    }
  }

  return null
}

export default function VoterDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { t } = useLanguage()
  const rawId =
    typeof params?.id === 'string'
      ? params.id
      : Array.isArray(params?.id)
        ? params.id[0]
        : ''

  const [activeTab, setActiveTab] = useState<'person' | 'family' | 'events' | 'pr-visits'>('person')
  const [eventsSubTab, setEventsSubTab] = useState<'voter' | 'all'>('voter')
  const [prVisitsSearch, setPrVisitsSearch] = useState('')
  const [debouncedPrVisitsSearch, setDebouncedPrVisitsSearch] = useState('')
  const [prVisitsDateMode, setPrVisitsDateMode] = useState<'single' | 'range'>('single')
  const [prVisitsDate, setPrVisitsDate] = useState('')
  const [prVisitsStartDate, setPrVisitsStartDate] = useState('')
  const [prVisitsEndDate, setPrVisitsEndDate] = useState('')
  const [eventVisitsSearch, setEventVisitsSearch] = useState('')
  const [debouncedEventVisitsSearch, setDebouncedEventVisitsSearch] = useState('')
  const [eventVisitsEventId, setEventVisitsEventId] = useState<string>('')
  const [eventVisitsDateMode, setEventVisitsDateMode] = useState<'single' | 'range'>('single')
  const [eventVisitsDate, setEventVisitsDate] = useState('')
  const [eventVisitsStartDate, setEventVisitsStartDate] = useState('')
  const [eventVisitsEndDate, setEventVisitsEndDate] = useState('')
  const [recordStatus, setRecordStatus] = useState<VoterRecordStatus>('active')
  const [conditionFeedbackError, setConditionFeedbackError] = useState<string | null>(null)
  const [familyConditionOverrides, setFamilyConditionOverrides] = useState<
    Record<string, VoterRecordStatus>
  >({})
  const [familyConditionErrors, setFamilyConditionErrors] = useState<Record<string, string>>({})
  const [selectedColorId, setSelectedColorId] = useState<string>('green')
  const [isStarred, setIsStarred] = useState<boolean>(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState<boolean>(false)
  const [mismatchOpen, setMismatchOpen] = useState(false)
  const [mismatchForm, setMismatchForm] = useState<ExecutiveVoterMismatchInput>({})
  const mismatchMutation = useMutation({
    mutationFn: (input: ExecutiveVoterMismatchInput) =>
      createExecutiveVoterMismatch(String(rawId), input),
    onSuccess: () => {
      setMismatchOpen(false)
      setMismatchForm({})
      void queryClient.invalidateQueries({ queryKey: ['field-executive-voter', rawId] })
    },
  })
  const [statusFeedbackError, setStatusFeedbackError] = useState<string | null>(null)
  const [eventVisitDialogOpen, setEventVisitDialogOpen] = useState(false)
  const [eventSearch, setEventSearch] = useState('')
  const [debouncedEventSearch, setDebouncedEventSearch] = useState('')
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null)
  const [prVisitDialogOpen, setPrVisitDialogOpen] = useState(false)
  const [selectedPrReason, setSelectedPrReason] = useState<string>(
    PR_OFFICE_VISIT_REASONS[0].value,
  )
  const [customPrReason, setCustomPrReason] = useState('')
  const [roleActionError, setRoleActionError] = useState<string | null>(null)
  const [visitSuccessMessage, setVisitSuccessMessage] = useState<string | null>(null)

  const queryClient = useQueryClient()
  const storedRole = useUserRole()
  const profileQuery = useQuery(fieldExecutiveProfileQueryOptions)
  const currentRole = normalizeUserRole(profileQuery.data?.role) ?? storedRole
  const canChangeColor = currentRole === 'field_executive'
  const voterQuery = useQuery(fieldExecutiveVoterDetailQueryOptions(rawId))
  const voter = voterQuery.data

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedEventSearch(eventSearch.trim())
    }, 200)
    return () => window.clearTimeout(timer)
  }, [eventSearch])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedPrVisitsSearch(prVisitsSearch.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [prVisitsSearch])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedEventVisitsSearch(eventVisitsSearch.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [eventVisitsSearch])

  useEffect(() => {
    if (!visitSuccessMessage) return
    const timer = window.setTimeout(() => {
      setVisitSuccessMessage(null)
    }, 4000)
    return () => window.clearTimeout(timer)
  }, [visitSuccessMessage])

  const eventsQuery = useQuery(
    executiveEventsQueryOptions(
      debouncedEventSearch,
      currentRole === 'event_executive' &&
        (eventVisitDialogOpen || (activeTab === 'events' && eventsSubTab === 'all')),
    ),
  )

  const prOfficeVisitsQuery = useInfiniteQuery(
    prOfficeVisitsInfiniteQueryOptions(
      {
        voterId: voter?.id ?? rawId,
        search: debouncedPrVisitsSearch,
        date: prVisitsDateMode === 'single' ? prVisitsDate : undefined,
        startDate: prVisitsDateMode === 'range' ? prVisitsStartDate : undefined,
        endDate: prVisitsDateMode === 'range' ? prVisitsEndDate : undefined,
      },
      currentRole === 'pr_office_executive' &&
        activeTab === 'pr-visits' &&
        Boolean(voter?.id ?? rawId),
    ),
  )
  const prOfficeVisits = prOfficeVisitsQuery.data?.pages.flatMap((page) => page.data) ?? []
  const prOfficeVisitsTotal =
    prOfficeVisitsQuery.data?.pages[0]?.pagination.total ?? prOfficeVisits.length

  const eventVisitsQuery = useInfiniteQuery(
    eventVisitsInfiniteQueryOptions(
      {
        search: debouncedEventVisitsSearch,
        eventId: eventVisitsEventId || undefined,
        date: eventVisitsDateMode === 'single' ? eventVisitsDate : undefined,
        startDate: eventVisitsDateMode === 'range' ? eventVisitsStartDate : undefined,
        endDate: eventVisitsDateMode === 'range' ? eventVisitsEndDate : undefined,
      },
      currentRole === 'event_executive' && activeTab === 'events' && eventsSubTab === 'all',
    ),
  )
  const allEventVisits = eventVisitsQuery.data?.pages.flatMap((page) => page.data) ?? []
  const allEventVisitsTotal =
    eventVisitsQuery.data?.pages[0]?.pagination.total ?? allEventVisits.length

  const voterVisitedEventsQuery = useQuery(
    voterVisitedEventsQueryOptions(
      voter?.id ?? rawId,
      currentRole === 'event_executive' && Boolean(voter?.id ?? rawId),
    ),
  )
  const visitedEvents = voterVisitedEventsQuery.data?.events ?? []
  const latestVisitedEvent = visitedEvents[0] ?? null

  const syncVoterDetailCache = (updated: ExecutiveVoterDetail) => {
    queryClient.setQueryData(
      ['field-executive-voter-detail', rawId.trim()],
      updated,
    )
    void queryClient.invalidateQueries({ queryKey: ['field-executive-voters'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-voter-detail'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-voter-events'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-pr-office-visits'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-event-visits'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-report-stats'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-visits-trend'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-ward-progress'] })
    void queryClient.invalidateQueries({ queryKey: ['field-executive-voter-counts'] })
  }

  const prVisitMutation = useMutation({
    mutationFn: (reason?: string) => incrementPrOfficeVisit(voter?.id ?? rawId, reason),
    onSuccess: (updated) => {
      setRoleActionError(null)
      setPrVisitDialogOpen(false)
      setSelectedPrReason(PR_OFFICE_VISIT_REASONS[0].value)
      setCustomPrReason('')
      setVisitSuccessMessage('PR office visit recorded successfully.')
      syncVoterDetailCache(updated)
    },
    onError: (error) => {
      setRoleActionError(
        error instanceof Error ? error.message : 'Failed to record PR office visit.',
      )
    },
  })

  const eventVisitMutation = useMutation({
    mutationFn: (eventId: number) => recordExecutiveEventVisit(voter?.id ?? rawId, eventId),
    onSuccess: (updated) => {
      setRoleActionError(null)
      setEventVisitDialogOpen(false)
      setSelectedEventId(null)
      setEventSearch('')
      setVisitSuccessMessage('Event visit recorded successfully.')
      syncVoterDetailCache(updated)
    },
    onError: (error) => {
      setRoleActionError(
        error instanceof Error ? error.message : 'Failed to record event visit.',
      )
    },
  })

  const statusMutation = useMutation({
    mutationFn: (variables: {
      colorId: string
      previousColorId: string
    }) =>
      updateVoterStatus(voter?.id ?? rawId, variables.colorId),
    onSuccess: (updated, variables) => {
      setStatusFeedbackError(null)
      if (typeof window !== 'undefined' && voter?.id) {
        window.localStorage.setItem(`voter_status_${voter.id}`, variables.colorId)
        window.localStorage.removeItem(`voter_additional_status_${voter.id}`)
      }
      syncVoterDetailCache(updated)
    },
    onError: (error, variables) => {
      setSelectedColorId(variables.previousColorId)
      setStatusFeedbackError(
        error instanceof Error ? error.message : 'Failed to update voter status.',
      )
    },
  })

  const vipMutation = useMutation({
    mutationFn: (variables: { nextVip: boolean; previousVip: boolean }) =>
      updateVoterVip(voter?.id ?? rawId, variables.nextVip),
    onSuccess: (updated) => {
      const confirmedVip = Boolean(updated.isVip)
      setStatusFeedbackError(null)
      setIsStarred(confirmedVip)
      if (typeof window !== 'undefined' && updated.id) {
        window.localStorage.setItem(
          `voter_starred_${updated.id}`,
          String(confirmedVip),
        )
      }
      syncVoterDetailCache(updated)
    },
    onError: (error, variables) => {
      setIsStarred(variables.previousVip)
      setStatusFeedbackError(
        error instanceof Error ? error.message : 'Failed to update VIP status.',
      )
    },
  })

  const conditionMutation = useMutation({
    mutationFn: (variables: {
      nextCondition: VoterRecordStatus
      previousCondition: VoterRecordStatus
    }) => updateVoterCondition(voter?.id ?? rawId, variables.nextCondition),
    onSuccess: (updated, variables) => {
      const normalized = updated.voterCondition?.trim().toLowerCase()
      const confirmedCondition: VoterRecordStatus =
        normalized === 'shifted' || normalized === 'dead'
          ? normalized
          : normalized === 'active' || normalized === 'none' || !normalized
            ? variables.nextCondition
            : 'active'
      setConditionFeedbackError(null)
      setRecordStatus(confirmedCondition)
      if (typeof window !== 'undefined' && updated.id) {
        window.localStorage.setItem(
          `voter_record_status_${updated.id}`,
          confirmedCondition,
        )
      }
      syncVoterDetailCache(updated)
    },
    onError: (error, variables) => {
      setRecordStatus(variables.previousCondition)
      setConditionFeedbackError(
        error instanceof Error ? error.message : 'Failed to update voter condition.',
      )
    },
  })

  const familyConditionMutation = useMutation({
    mutationFn: (variables: {
      memberId: string | number
      memberKey: string
      nextCondition: VoterRecordStatus
      previousCondition: VoterRecordStatus
    }) => updateVoterCondition(variables.memberId, variables.nextCondition),
    onSuccess: (updated, variables) => {
      const normalized = updated.voterCondition?.trim().toLowerCase()
      const confirmedCondition: VoterRecordStatus =
        normalized === 'active' || normalized === 'shifted' || normalized === 'dead'
          ? normalized
          : variables.nextCondition

      setFamilyConditionOverrides((current) => ({
        ...current,
        [variables.memberKey]: confirmedCondition,
      }))
      setFamilyConditionErrors((current) => {
        const next = { ...current }
        delete next[variables.memberKey]
        return next
      })

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          `voter_record_status_${variables.memberKey}`,
          confirmedCondition,
        )
      }

      void queryClient.invalidateQueries({ queryKey: ['field-executive-voters'] })
      void queryClient.invalidateQueries({ queryKey: ['field-executive-voter-detail'] })
      void queryClient.invalidateQueries({ queryKey: ['field-executive-report-stats'] })
      void queryClient.invalidateQueries({ queryKey: ['field-executive-visits-trend'] })
      void queryClient.invalidateQueries({ queryKey: ['field-executive-ward-progress'] })
      void queryClient.invalidateQueries({ queryKey: ['field-executive-voter-counts'] })
    },
    onError: (error, variables) => {
      setFamilyConditionOverrides((current) => ({
        ...current,
        [variables.memberKey]: variables.previousCondition,
      }))
      setFamilyConditionErrors((current) => ({
        ...current,
        [variables.memberKey]:
          error instanceof Error ? error.message : 'Failed to update voter condition.',
      }))
    },
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !voter?.id) return

    const voterKey = String(voter.id)
    const normalizeColorId = (value: string | null | undefined) => {
      const normalized = value?.trim().toLowerCase()
      return normalized === 'chocolate' ? 'chocolaty' : normalized
    }
    const apiColor = normalizeColorId(voter.colorCode)
    const apiStatus = voter.status?.trim().toLowerCase()
    const statusMappedPrimary =
      apiStatus === 'loyal' || apiStatus === 'green'
        ? 'green'
        : apiStatus === 'opponent' ||
            apiStatus === 'opposition' ||
            apiStatus === 'opposition voter' ||
            apiStatus === 'red'
          ? 'red'
          : apiStatus === 'doubted' ||
              apiStatus === 'neutral' ||
              apiStatus === 'yellow'
            ? 'yellow'
            : apiStatus === 'other' || apiStatus === 'white'
              ? 'white'
              : undefined
    const apiSelectedColor =
      statusColors.find((item) => item.id === apiColor)?.id ??
      statusColors.find((item) => item.id === apiStatus)?.id

    const savedStatus = normalizeColorId(
      window.localStorage.getItem(`voter_status_${voterKey}`),
    )
    const savedAdditionalStatus = normalizeColorId(window.localStorage.getItem(
      `voter_additional_status_${voterKey}`,
    ))
    const savedColor =
      statusColors.find((item) => item.id === savedStatus)?.id ??
      statusColors.find((item) => item.id === savedAdditionalStatus)?.id

    setSelectedColorId(apiSelectedColor ?? savedColor ?? statusMappedPrimary ?? 'green')

    if (voter.isVip !== null && voter.isVip !== undefined) {
      setIsStarred(Boolean(voter.isVip))
    } else {
      const savedStarred = window.localStorage.getItem(`voter_starred_${voterKey}`)
      setIsStarred(savedStarred === 'true')
    }

    const apiCondition = voter.voterCondition?.trim().toLowerCase()
    if (apiCondition === 'shifted' || apiCondition === 'dead') {
      setRecordStatus(apiCondition)
    } else if (apiCondition === 'active' || apiCondition === 'none') {
      setRecordStatus('active')
    } else {
      const savedRecordStatus = window.localStorage.getItem(`voter_record_status_${voterKey}`)
      setRecordStatus(isVoterRecordStatus(savedRecordStatus) ? savedRecordStatus : 'active')
    }
  }, [voter?.id, voter?.status, voter?.colorCode, voter?.isVip, voter?.voterCondition])

  const handleStatusChange = (colorId: string) => {
    if (!canChangeColor || statusMutation.isPending) return
    if (!statusColors.some((item) => item.id === colorId)) return

    const previousColorId = selectedColorId
    setStatusFeedbackError(null)
    setSelectedColorId(colorId)
    statusMutation.mutate({
      colorId,
      previousColorId,
    })
  }

  const handleToggleStarred = () => {
    if (vipMutation.isPending) return
    const previousVip = isStarred
    const nextVip = !isStarred
    setStatusFeedbackError(null)
    setIsStarred(nextVip)
    vipMutation.mutate({ nextVip, previousVip })
  }

  const handleConditionChange = (nextCondition: VoterRecordStatus) => {
    if (conditionMutation.isPending) return
    const previousCondition = recordStatus
    setConditionFeedbackError(null)
    setRecordStatus(nextCondition)
    conditionMutation.mutate({ nextCondition, previousCondition })
  }

  const handleFamilyConditionChange = (
    member: ExecutiveVoter,
    nextCondition: VoterRecordStatus,
  ) => {
    const memberKey = String(member.id)
    const previousCondition =
      familyConditionOverrides[memberKey] ?? getVoterRecordStatus(member.voterCondition)
    setFamilyConditionOverrides((current) => ({
      ...current,
      [memberKey]: nextCondition,
    }))
    setFamilyConditionErrors((current) => {
      const next = { ...current }
      delete next[memberKey]
      return next
    })
    familyConditionMutation.mutate({
      memberId: member.id,
      memberKey,
      nextCondition,
      previousCondition,
    })
  }

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    } else {
      router.push('/search')
    }
  }

  if (voterQuery.isPending) {
    return (
      <main className="min-h-screen bg-[#f8f7f5] pb-16 text-[#282521]">
        <header className="bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] pb-20 pt-5 text-white sm:pb-28 sm:pt-8">
          <div className="mx-auto max-w-5xl px-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="h-9 w-28 animate-pulse rounded-xl bg-white/20" />
              <div className="h-7 w-24 animate-pulse rounded-full bg-white/20" />
            </div>
            <div className="mt-6 flex items-center gap-4">
              <div className="size-16 shrink-0 animate-pulse rounded-2xl bg-white/25 sm:size-20" />
              <div className="flex-1 space-y-2.5">
                <div className="h-7 w-56 animate-pulse rounded-lg bg-white/25" />
                <div className="h-4 w-40 animate-pulse rounded-md bg-white/20" />
              </div>
            </div>
          </div>
        </header>
        <div className="mx-auto -mt-12 max-w-5xl px-3.5 sm:-mt-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#ebe7e1] bg-white p-5 shadow-[0_12px_36px_rgba(54,42,30,0.06)] sm:rounded-3xl sm:p-8">
            <div className="mb-6 flex gap-4 border-b border-[#f0ede8] pb-3">
              <div className="h-6 w-24 animate-pulse rounded-md bg-[#f2efeb]" />
              <div className="h-6 w-28 animate-pulse rounded-md bg-[#f2efeb]" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-52 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-5"
                />
              ))}
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (voterQuery.isError || !voter) {
    const isAuthError =
      voterQuery.error instanceof FieldExecutiveVotersError &&
      voterQuery.error.status === 401

    return (
      <main className="min-h-screen bg-[#f8f7f5] text-[#282521]">
        <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
          <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32] sm:size-16">
            {voterQuery.isError ? (
              <AlertCircle size={28} className="sm:size-8" />
            ) : (
              <UserRound size={28} className="sm:size-8" />
            )}
          </div>
          <h1 className="text-lg font-bold tracking-tight text-[#282521] sm:text-xl">
            {voterQuery.isError
              ? t('Unable to Load Voter Profile')
              : t('Voter Not Found')}
          </h1>
          <p className="mt-2 text-xs text-[#79736d] sm:text-sm">
            {voterQuery.isError
              ? voterQuery.error.message
              : t('We could not find any registered voter with ID')}{' '}
            {!voterQuery.isError && (
              <span className="font-mono font-semibold text-[#282521]">{rawId}</span>
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e5dfd7] bg-white px-4 py-2.5 text-xs font-semibold text-[#3b3631] shadow-sm transition hover:bg-[#faf8f6] sm:text-sm"
            >
              <ArrowLeft size={16} />
              <span>{t('Back')}</span>
            </button>
            {isAuthError ? (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] sm:text-sm"
              >
                <span>{t('Login')}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void voterQuery.refetch()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d95424] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] sm:text-sm"
              >
                <span>{t('Retry')}</span>
              </button>
            )}
          </div>
        </div>
      </main>
    )
  }

  const family = voter.family
  const familyMembers: ExecutiveVoter[] = family?.members ?? []
  const totalFamilyMembers = family?.memberCount ?? familyMembers.length
  const familyConditionOptions = [
    { value: 'active' as const, label: t('Active') },
    { value: 'shifted' as const, label: t('Shifted') },
    { value: 'dead' as const, label: t('Dead') },
  ]
  const currentStatus =
    statusColors.find((item) => item.id === selectedColorId) ?? statusColors[0]
  const baseRoleVisitedInfo = getRoleVisitedInfo(voter, currentRole)
  const roleVisitedInfo =
    baseRoleVisitedInfo && currentRole === 'event_executive'
      ? (() => {
          const isVisited = baseRoleVisitedInfo.isVisited || visitedEvents.length > 0
          return {
            isVisited,
            label: isVisited
              ? latestVisitedEvent
                ? `${t('Event Visited')}: ${latestVisitedEvent.eventName}`
                : t('Event Visited')
              : t('Event Not Visited'),
            shortLabel: baseRoleVisitedInfo.shortLabel,
          }
        })()
      : baseRoleVisitedInfo && currentRole === 'pr_office_executive'
        ? (() => {
            const prCount = voter.totalPrVisitCount ?? 0
            return {
              ...baseRoleVisitedInfo,
              label:
                prCount > 0
                  ? `${t('PR Office Visited')} (${prCount})`
                  : t('PR Office Not Visited'),
            }
          })()
        : baseRoleVisitedInfo
          ? {
              ...baseRoleVisitedInfo,
              label: t(baseRoleVisitedInfo.label),
            }
          : null
  const wardDisplay = [
    voter.wardName,
    voter.wardNo ? `Ward ${voter.wardNo}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const familyAddress = [
    family?.houseNo,
    family?.addressLine,
    family?.city,
    family?.state,
    family?.pincode,
  ]
    .filter(Boolean)
    .join(', ')

  const printSlips = (() => {
    if (activeTab !== 'family' || familyMembers.length === 0) return [voter]
    const seen = new Set<string>([String(voter.id)])
    return [
      voter,
      ...familyMembers.filter((member) => {
        const key = String(member.id)
        if (seen.has(key)) return false
        seen.add(key)
        return true
      }),
    ]
  })()

  return (
    <main className="print-receipt min-h-screen bg-[#f8f7f5] pb-24 text-[#282521] sm:pb-28">
      {visitSuccessMessage && (
        <div
          role="status"
          aria-live="polite"
          className="print:hidden fixed left-1/2 top-3 z-[60] flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 shadow-lg sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{t(visitSuccessMessage)}</span>
          </span>
          <button
            type="button"
            onClick={() => setVisitSuccessMessage(null)}
            aria-label={t('Close')}
            className="rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Print Slips */}
      {printSlips.map((slip, index) => (
        <div
          key={String(slip.id)}
          className={`print-summary hidden ${
            index === printSlips.length - 1 ? 'print-summary-last' : ''
          }`}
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
                <p>{t('Voter Roll')}</p>
              </div>
              {slip.serialNumber !== null && slip.serialNumber !== undefined && (
                <div className="print-slip-serial">
                  <span>{t('Serial No.')}</span>
                  <strong>#{slip.serialNumber}</strong>
                </div>
              )}
            </div>
            <div className="print-slip-divider" />
            <dl className="print-slip-grid">
              <div>
                <dt>{t('Voter Full Name')}</dt>
                <dd>{displayValue(slip.fullName)}</dd>
              </div>
              {slip.epicNumber && (
                <div>
                  <dt>{t('EPIC Number')}</dt>
                  <dd>{slip.epicNumber}</dd>
                </div>
              )}
              <div>
                <dt>{t('Age / Gender')}</dt>
                <dd>
                  {displayValue(slip.age)} {t('years')} / {displayValue(slip.gender)}
                </dd>
              </div>
              <div>
                <dt>{t('Voter Status')}</dt>
                <dd>{displayValue(slip.status)}</dd>
              </div>
              {slip.relativeName && (
                <div>
                  <dt>{displayValue(slip.relationType) !== '—' ? slip.relationType : t('Relative Name')}</dt>
                  <dd>{slip.relativeName}</dd>
                </div>
              )}
              <div>
                <dt>{t('Voter ID')}</dt>
                <dd>{String(slip.id)}</dd>
              </div>
              <div>
                <dt>{t('Ward Number & Name')}</dt>
                <dd>{displayValue(voter.wardName ?? voter.wardNo)}</dd>
              </div>
              <div>
                <dt>{t('Part No.')}</dt>
                <dd>{displayValue(slip.partNumber ?? voter.partNumber)}</dd>
              </div>
              {family?.pollingBooth && (
                <div className="print-slip-wide">
                  <dt>{t('Polling Station')}</dt>
                  <dd>{family.pollingBooth}</dd>
                </div>
              )}
              {familyAddress && (
                <div className="print-slip-wide">
                  <dt>{t('Registered Address')}</dt>
                  <dd>{familyAddress}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      ))}

      {/* Header Banner */}
      <header className="print-profile-header relative bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] pb-20 pt-5 text-white sm:pb-28 sm:pt-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,214,152,0.26),transparent_46%)]" />
        <div className="relative mx-auto max-w-5xl px-3.5 sm:px-6 lg:px-8">
          {/* Top navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBack}
                className="print:hidden inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur transition hover:bg-white/25 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm"
              >
                <ArrowLeft size={15} />
                <span>{t('Back')}</span>
              </button>
              <Link
                href="/search"
                className="print:hidden hidden items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 backdrop-blur transition hover:bg-white/20 sm:inline-flex sm:py-2 sm:text-sm"
              >
                <span>{t('Directory')}</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMismatchOpen(true)}
                className="print:hidden inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/25 sm:py-2 sm:text-sm"
              >
                <Pencil size={14} />
                <span>{t('Edit')}</span>
              </button>
              <LanguageSwitcher className="print:hidden" onOrange />
              {(isStarred || voter.isVip) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-100 backdrop-blur ring-1 ring-inset ring-amber-300/40 sm:text-xs">
                  <Star size={12} className="fill-amber-300 text-amber-300" />
                  {voter.isVip ? t('VIP') : t('Star Marked')}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur ring-1 ring-inset ring-white/30 sm:px-3 sm:text-xs">
                <ShieldCheck size={13} />
                <span>{displayValue(voter.status)}</span>
              </span>
            </div>
          </div>

          {/* Voter Hero Profile */}
          <div className="mt-6 flex flex-row items-start gap-3 sm:items-center sm:gap-6">
            <div
              className={`avatar avatar-${getAvatarTone(voter.colorCode)} grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-bold shadow-md sm:size-20 sm:text-2xl md:size-24 md:text-3xl`}
            >
              {getInitials(voter.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">
                  {displayValue(voter.fullName)}
                </h1>
                {canChangeColor ? (
                  <button
                    type="button"
                    onClick={() => setStatusDialogOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-white/30"
                    title={t('Click to change status')}
                  >
                    <span className={`size-2.5 rounded-full shadow-sm ${currentStatus.dotClass}`} />
                    <span>{t(currentStatus.name)} ({t(currentStatus.label)})</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                    <span className={`size-2.5 rounded-full shadow-sm ${currentStatus.dotClass}`} />
                    <span>{t(currentStatus.name)} ({t(currentStatus.label)})</span>
                  </span>
                )}
                {roleVisitedInfo && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                      roleVisitedInfo.isVisited
                        ? 'bg-emerald-500/20 text-emerald-100 ring-emerald-300/40'
                        : 'bg-white/15 text-white/90 ring-white/25'
                    }`}
                  >
                    {roleVisitedInfo.isVisited ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                    <span>{roleVisitedInfo.label}</span>
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90 sm:gap-x-4 sm:text-sm">
                <span className="font-mono font-medium text-white/95">ID: {String(voter.id)}</span>
                <span className="hidden text-white/40 sm:inline">•</span>
                <span>
                  {t('EPIC')}:{' '}
                  <span className="font-mono font-semibold">{displayValue(voter.epicNumber)}</span>
                </span>
                {wardDisplay && (
                  <>
                    <span className="hidden text-white/40 sm:inline">•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} /> {wardDisplay}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Card Container */}
      <div className="relative mx-auto -mt-12 max-w-5xl px-3.5 pb-2 sm:-mt-16 sm:px-6 sm:pb-3 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#ebe7e1] bg-white shadow-[0_12px_36px_rgba(54,42,30,0.06)] sm:rounded-3xl">
          {/* Tabs: Person & Family */}
          <div className="flex overflow-x-auto border-b border-[#f0ede8] bg-[#fcfbfa] px-2 pt-1 sm:px-6 sm:pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('person')}
              className={`flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm ${
                activeTab === 'person'
                  ? 'border-[#d95424] text-[#d95424]'
                  : 'border-transparent text-[#7a746e] hover:text-[#282521]'
              }`}
            >
              <User size={15} />
              <span>{t('Voter Profile')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('family')}
              className={`flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm ${
                activeTab === 'family'
                  ? 'border-[#d95424] text-[#d95424]'
                  : 'border-transparent text-[#7a746e] hover:text-[#282521]'
              }`}
            >
              <Users size={15} />
              <span>{t('Family Members')}</span>
              <span
                className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold sm:px-2 sm:py-0.5 sm:text-xs ${
                  activeTab === 'family'
                    ? 'bg-[#ffe9dc] text-[#c4491c]'
                    : 'bg-[#f0ebe5] text-[#7a746e]'
                }`}
              >
                {familyMembers.length}
              </span>
            </button>
            {currentRole === 'event_executive' && (
              <button
                type="button"
                onClick={() => setActiveTab('events')}
                className={`flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm ${
                  activeTab === 'events'
                    ? 'border-[#d95424] text-[#d95424]'
                    : 'border-transparent text-[#7a746e] hover:text-[#282521]'
                }`}
              >
                <Calendar size={15} />
                <span>{t('Events')}</span>
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold sm:px-2 sm:py-0.5 sm:text-xs ${
                    activeTab === 'events'
                      ? 'bg-[#ffe9dc] text-[#c4491c]'
                      : 'bg-[#f0ebe5] text-[#7a746e]'
                  }`}
                >
                  {visitedEvents.length || voter.eventVisitCount || 0}
                </span>
              </button>
            )}
            {currentRole === 'pr_office_executive' && (
              <button
                type="button"
                onClick={() => setActiveTab('pr-visits')}
                className={`flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-xs font-semibold transition sm:flex-initial sm:justify-start sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm ${
                  activeTab === 'pr-visits'
                    ? 'border-[#d95424] text-[#d95424]'
                    : 'border-transparent text-[#7a746e] hover:text-[#282521]'
                }`}
              >
                <Building size={15} />
                <span>{t('PR Office Visits')}</span>
                {prOfficeVisitsQuery.data?.pages[0]?.pagination.total !== undefined && (
                  <span
                    className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold sm:px-2 sm:py-0.5 sm:text-xs ${
                      activeTab === 'pr-visits'
                        ? 'bg-[#ffe9dc] text-[#c4491c]'
                        : 'bg-[#f0ebe5] text-[#7a746e]'
                    }`}
                  >
                    {prOfficeVisitsTotal}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Tab 1: Voter Profile, Ward & Family Info */}
          {activeTab === 'person' && (
            <div className="p-4 sm:p-6 md:p-8">
              <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                {/* Personal Details */}
                <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                    <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                      <User size={14} />
                    </div>
                    <span>{t('Personal Information')}</span>
                  </div>
                  <dl className="divide-y divide-[#ede9e3] text-xs sm:text-sm">
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Full Name')}</dt>
                      <dd className="font-semibold text-[#282521] sm:text-right">
                        {displayValue(voter.fullName)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('EPIC Number')}</dt>
                      <dd className="font-mono font-semibold text-[#282521] sm:text-right">
                        {displayValue(voter.epicNumber)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Gender')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {displayValue(voter.gender)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Age')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {voter.age !== null && voter.age !== undefined
                          ? `${voter.age} ${t('years')}`
                          : '—'}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Date of Birth')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {formatDate(voter.dateOfBirth)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Mobile Number')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {voter.mobile ? (
                          <a
                            href={`tel:${voter.mobile}`}
                            className="inline-flex items-center gap-1 text-[#d95424] hover:underline"
                          >
                            <Phone size={12} />
                            {voter.mobile}
                          </a>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Relation Type')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {displayValue(voter.relationType)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Relative Name')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {displayValue(voter.relativeName)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Relationship to Head')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {displayValue(voter.relationshipToHead)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Color Code')}</dt>
                      <dd className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-[#282521] sm:justify-end">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`size-2.5 rounded-full ${currentStatus.dotClass}`} />
                          <span>
                            {t(currentStatus.name)}
                            {currentStatus.name !== currentStatus.label &&
                              ` (${t(currentStatus.label)})`}
                          </span>
                        </span>
                        {isStarred && <Star size={13} className="fill-amber-400 text-amber-500" />}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Voter Status')}</dt>
                      <dd className="font-semibold capitalize text-[#282521] sm:text-right">
                        {displayValue(voter.status)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Voter Condition')}</dt>
                      <dd className="sm:justify-end">
                        <VoterRecordStatusSelect
                          label={`${t('Voter Condition')} - ${displayValue(voter.fullName)}`}
                          value={recordStatus}
                          onChange={handleConditionChange}
                          menuClassName="left-0 right-auto sm:left-auto sm:right-0"
                        />
                        {conditionFeedbackError && (
                          <p role="alert" className="mt-1 text-[11px] font-medium text-rose-700 sm:text-right">
                            {conditionFeedbackError}
                          </p>
                        )}
                      </dd>
                    </div>
                    {roleVisitedInfo && (
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Visited Status')}</dt>
                        <dd className="font-medium text-[#282521] sm:text-right">
                          {roleVisitedInfo.label}
                        </dd>
                      </div>
                    )}
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('VIP Status')}</dt>
                      <dd className="font-medium text-[#282521] sm:text-right">
                        {voter.isVip === null || voter.isVip === undefined
                          ? '—'
                          : voter.isVip
                            ? t('VIP')
                            : t('Standard')}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('PR Office Visits')}</dt>
                      <dd className="font-mono font-semibold text-[#282521] sm:text-right">
                        {voter.totalPrVisitCount ?? 0}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                      <dt className="text-[#88817a]">{t('Event Visits')}</dt>
                      <dd className="font-mono font-semibold text-[#282521] sm:text-right">
                        {voter.eventVisitCount ?? 0}
                      </dd>
                    </div>
                  </dl>
                  {(currentRole === 'pr_office_executive' || currentRole === 'event_executive') && (
                    <div className="mt-4 rounded-xl border border-[#f0dfd2] bg-white p-3.5">
                      <p className="text-xs font-bold text-[#282521]">{t('Role-Based Actions')}</p>
                      {currentRole === 'pr_office_executive' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRoleActionError(null)
                            setPrVisitDialogOpen(true)
                          }}
                          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d95424] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
                        >
                          <Building size={14} />
                          <span>{t('Record PR Office Visit')}</span>
                        </button>
                      )}
                      {currentRole === 'event_executive' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRoleActionError(null)
                            setEventSearch('')
                            setDebouncedEventSearch('')
                            setEventVisitDialogOpen(true)
                            void queryClient.invalidateQueries({ queryKey: ['field-executive-events'] })
                          }}
                          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d95424] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
                        >
                          <Calendar size={14} />
                          <span>{t('Select Event & Mark Visit')}</span>
                        </button>
                      )}
                      {roleActionError && (
                        <p role="alert" className="mt-2 text-[11px] font-medium text-rose-700">
                          {roleActionError}
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {/* Ward & Polling Details + Family Information */}
                <div className="space-y-4 sm:space-y-6">
                  <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                    <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                      <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                        <Vote size={14} />
                      </div>
                      <span>{t('Ward & Polling Details')}</span>
                    </div>
                    <dl className="divide-y divide-[#ede9e3] text-xs sm:text-sm">
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Ward Name')}</dt>
                        <dd className="font-semibold text-[#282521] sm:text-right">
                          {displayValue(voter.wardName)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Ward Number')}</dt>
                        <dd className="font-mono font-medium text-[#282521] sm:text-right">
                          {displayValue(voter.wardNo ?? family?.wardNo)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Part Number')}</dt>
                        <dd className="font-mono font-medium text-[#282521] sm:text-right">
                          {displayValue(voter.partNumber)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Serial Number')}</dt>
                        <dd className="font-mono font-medium text-[#282521] sm:text-right">
                          {voter.serialNumber !== null && voter.serialNumber !== undefined
                            ? `#${voter.serialNumber}`
                            : '—'}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Polling Booth')}</dt>
                        <dd className="font-medium text-[#282521] sm:text-right">
                          {displayValue(family?.pollingBooth)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                        <dt className="text-[#88817a]">{t('Constituency')}</dt>
                        <dd className="font-medium text-[#282521] sm:text-right">
                          {displayValue(family?.constituency)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* Family Information */}
                  <section className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#282521] sm:text-sm">
                        <div className="grid size-6 place-items-center rounded-lg bg-[#ffe8db] text-[#d95424] sm:size-7">
                          <Home size={14} />
                        </div>
                        <span>{t('Family Information')}</span>
                      </div>
                      {family && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('family')}
                          className="text-xs font-semibold text-[#d95424] hover:underline"
                        >
                          {t('View Members')} ({familyMembers.length})
                        </button>
                      )}
                    </div>

                    {family ? (
                      <dl className="divide-y divide-[#ede9e3] text-xs sm:text-sm">
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('Family Code')}</dt>
                          <dd className="font-mono font-semibold text-[#282521] sm:text-right">
                            {displayValue(family.familyCode)}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('Family Head Name')}</dt>
                          <dd className="font-semibold text-[#282521] sm:text-right">
                            {displayValue(family.headName)}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('House Number')}</dt>
                          <dd className="font-medium text-[#282521] sm:text-right">
                            {displayValue(family.houseNo)}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('Address Line')}</dt>
                          <dd className="font-medium text-[#282521] sm:text-right">
                            {displayValue(family.addressLine)}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('Ward Number')}</dt>
                          <dd className="font-medium text-[#282521] sm:text-right">
                            {displayValue(family.wardNo)}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('City / State')}</dt>
                          <dd className="font-medium text-[#282521] sm:text-right">
                            {[family.city, family.state].filter(Boolean).join(', ') || '—'}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('PIN Code')}</dt>
                          <dd className="font-mono font-medium text-[#282521] sm:text-right">
                            {displayValue(family.pincode)}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:py-2.5">
                          <dt className="text-[#88817a]">{t('Total Family Members')}</dt>
                          <dd className="font-bold text-[#d95424] sm:text-right">
                            {totalFamilyMembers}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="text-xs text-[#79736d]">
                        {t('No family information available for this voter.')}
                      </p>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Family Members */}
          {activeTab === 'family' && (
            <div className="p-4 sm:p-6 md:p-8">
              {/* Family Overview Header */}
              <div className="mb-5 rounded-2xl border border-[#fae2d0] bg-gradient-to-r from-[#fff7f0] to-[#fbf8f5] p-4 sm:mb-6 sm:p-5">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#282521] sm:text-base">
                      {t('Household Members')}
                      {family?.headName ? ` · ${family.headName}` : ''}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#7f776e] sm:text-xs">
                      {familyAddress || t('Registered household members')}
                    </p>
                    {family?.pollingBooth && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#7f776e] sm:text-xs">
                        <Building size={12} /> {family.pollingBooth}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#f0dfd2] bg-white px-2.5 py-1 text-xs font-semibold text-[#d95424] shadow-sm sm:self-auto sm:px-3 sm:py-1.5">
                    <Users size={13} /> {totalFamilyMembers} {t('Household Electors')}
                  </span>
                </div>
              </div>

              {familyMembers.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                  <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                    <Users size={21} />
                  </div>
                  <p className="text-sm font-semibold text-[#282521]">
                    {t('No family members found')}
                  </p>
                  <p className="mt-1 text-xs text-[#89837b]">
                    {t('No additional family member records are linked to this household.')}
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-[#ebe7e1] md:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-[#f0ede8] bg-[#fcfbfa] text-[11px] font-semibold uppercase tracking-wider text-[#8c857e]">
                        <tr>
                          <th className="px-4 py-3">{t('Full Name')}</th>
                          <th className="px-4 py-3">{t('EPIC Number')}</th>
                          <th className="px-4 py-3">{t('Age / Gender')}</th>
                          <th className="px-4 py-3">{t('Mobile')}</th>
                          <th className="px-4 py-3">{t('Relation')}</th>
                          <th className="px-4 py-3">{t('Serial')}</th>
                          <th className="px-4 py-3">{t('Status')}</th>
                          {roleVisitedInfo && <th className="px-4 py-3">{t('Visited')}</th>}
                          <th className="px-4 py-3">{t('VIP')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f2efeb] bg-white">
                        {familyMembers.map((member) => {
                          const isCurrent = String(member.id) === String(voter.id)
                          const memberKey = String(member.id)
                          return (
                            <tr
                              key={String(member.id)}
                              className={`transition hover:bg-[#fff9f5] ${
                                isCurrent ? 'bg-[#fffbf8]' : ''
                              }`}
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-between gap-3">
                                  <Link
                                    href={`/voter/${member.id}`}
                                    className="inline-flex min-w-0 items-center gap-2 font-semibold text-[#d95424] hover:underline"
                                  >
                                    <span className="truncate">
                                      {displayValue(member.fullName)}
                                    </span>
                                    {isCurrent && (
                                      <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2 py-0.5 text-[10px] font-bold text-[#c4491c]">
                                        {t('Current')}
                                      </span>
                                    )}
                                  </Link>
                                  {!isCurrent && (
                                    <ThemedDropdown<VoterRecordStatus>
                                      value={
                                        familyConditionOverrides[memberKey] ??
                                        getVoterRecordStatus(member.voterCondition)
                                      }
                                      label={`${t('Voter Condition')} - ${displayValue(member.fullName)}`}
                                      options={familyConditionOptions}
                                      onChange={(condition) =>
                                        handleFamilyConditionChange(member, condition)
                                      }
                                      disabled={familyConditionMutation.isPending}
                                      menuPlacement="bottom"
                                      menuClassName="min-w-36"
                                      containerClassName="shrink-0"
                                    />
                                  )}
                                </div>
                                {familyConditionErrors[memberKey] && (
                                  <p role="alert" className="mt-1 text-[11px] text-rose-700">
                                    {familyConditionErrors[memberKey]}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#5f5952]">
                                {displayValue(member.epicNumber)}
                              </td>
                              <td className="px-4 py-3 text-[#3b3631]">
                                {displayValue(member.age)} / {displayValue(member.gender)}
                              </td>
                              <td className="px-4 py-3 text-[#3b3631]">
                                {displayValue(member.mobile)}
                              </td>
                              <td className="px-4 py-3 text-[#3b3631]">
                                {[member.relationshipToHead, member.relationType]
                                  .filter(Boolean)
                                  .join(' · ') || '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#3b3631]">
                                {member.serialNumber !== null &&
                                member.serialNumber !== undefined
                                  ? `#${member.serialNumber}`
                                  : '—'}
                              </td>
                              <td className="px-4 py-3 capitalize text-[#3b3631]">
                                {displayValue(member.status)}
                              </td>
                              {roleVisitedInfo && (
                                <td className="px-4 py-3 text-[#3b3631]">
                                  {t(getRoleVisitedInfo(member, currentRole)?.shortLabel ?? 'Not Visited')}
                                </td>
                              )}
                              <td className="px-4 py-3 text-[#3b3631]">
                                {member.isVip === null || member.isVip === undefined
                                  ? '—'
                                  : member.isVip
                                    ? t('VIP')
                                    : t('No')}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="grid gap-3.5 md:hidden">
                    {familyMembers.map((member) => {
                      const isCurrent = String(member.id) === String(voter.id)
                      const memberKey = String(member.id)
                      return (
                        <article
                          key={String(member.id)}
                          className={`block rounded-2xl border p-4 transition hover:border-[#d95424]/50 hover:shadow-md ${
                            isCurrent
                              ? 'border-[#d95424]/40 bg-[#fffbf8]'
                              : 'border-[#ebe7e1] bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`avatar avatar-${getAvatarTone(member.colorCode)} grid size-11 shrink-0 place-items-center rounded-full text-xs font-bold`}
                            >
                              {getInitials(member.fullName)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <Link
                                  href={`/voter/${member.id}`}
                                  className="inline-flex min-w-0 flex-1 items-center gap-1.5 text-sm font-bold text-[#282521] hover:text-[#d95424]"
                                >
                                  <span className="truncate">
                                    {displayValue(member.fullName)}
                                  </span>
                                  {isCurrent && (
                                    <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2 py-0.5 text-[10px] font-bold text-[#c4491c]">
                                      {t('Current')}
                                    </span>
                                  )}
                                  <ChevronRight
                                    size={14}
                                    className="shrink-0 text-[#c4bcae]"
                                  />
                                </Link>
                                {!isCurrent && (
                                  <ThemedDropdown<VoterRecordStatus>
                                    value={
                                      familyConditionOverrides[memberKey] ??
                                      getVoterRecordStatus(member.voterCondition)
                                    }
                                    label={`${t('Voter Condition')} - ${displayValue(member.fullName)}`}
                                    options={familyConditionOptions}
                                    onChange={(condition) =>
                                      handleFamilyConditionChange(member, condition)
                                    }
                                    disabled={familyConditionMutation.isPending}
                                    menuPlacement="top"
                                    menuClassName="min-w-36"
                                    containerClassName="shrink-0"
                                  />
                                )}
                              </div>
                              <p className="text-[11px] font-semibold text-[#c45b2c]">
                                {[member.relationshipToHead, member.relationType]
                                  .filter(Boolean)
                                  .join(' · ') || '—'}
                              </p>
                              {familyConditionErrors[memberKey] && (
                                <p role="alert" className="mt-1 text-[11px] text-rose-700">
                                  {familyConditionErrors[memberKey]}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#f2efeb] pt-2.5 text-[11px] text-[#6e6861]">
                            <div>
                              <span className="text-[#968e85]">{t('EPIC Number')}</span>
                              <p className="font-mono font-semibold text-[#282521]">
                                {displayValue(member.epicNumber)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[#968e85]">{t('Age / Gender')}</span>
                              <p className="font-semibold text-[#282521]">
                                {displayValue(member.age)} {t('yrs')} • {displayValue(member.gender)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[#968e85]">{t('Mobile')}</span>
                              <p className="font-semibold text-[#282521]">
                                {displayValue(member.mobile)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[#968e85]">{t('Serial No.')}</span>
                              <p className="font-mono font-semibold text-[#282521]">
                                {member.serialNumber !== null &&
                                member.serialNumber !== undefined
                                  ? `#${member.serialNumber}`
                                  : '—'}
                              </p>
                            </div>
                            <div>
                              <span className="text-[#968e85]">{t('Voter Status')}</span>
                              <p className="font-semibold capitalize text-[#282521]">
                                {displayValue(member.status)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[#968e85]">
                                {roleVisitedInfo ? t('Visited / VIP') : t('VIP')}
                              </span>
                              <p className="font-semibold text-[#282521]">
                                {roleVisitedInfo ? (
                                  <>
                                    {t(getRoleVisitedInfo(member, currentRole)?.shortLabel ?? 'Not Visited')}
                                    {member.isVip ? ` · ${t('VIP')}` : ''}
                                  </>
                                ) : member.isVip === null || member.isVip === undefined ? (
                                  '—'
                                ) : member.isVip ? (
                                  t('VIP')
                                ) : (
                                  t('No')
                                )}
                              </p>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tab 3: Events (Event Executive only) */}
          {activeTab === 'events' && currentRole === 'event_executive' && (
            <div className="p-4 sm:p-6 md:p-8">
              <div className="mb-4 rounded-2xl border border-[#fae2d0] bg-gradient-to-r from-[#fff7f0] to-[#fbf8f5] p-4 sm:mb-5 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#282521] sm:text-base">
                      {eventsSubTab === 'voter' ? t('Visited Events') : t('All Event Visits')}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#7f776e] sm:text-xs">
                      {eventsSubTab === 'voter'
                        ? t('Events attended by {name}', {
                            name: displayValue(voter.fullName),
                          })
                        : t('Search and filter voters who attended events')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0dfd2] bg-white px-2.5 py-1 text-xs font-semibold text-[#d95424] shadow-sm sm:px-3 sm:py-1.5">
                      <Calendar size={13} />{' '}
                      {eventsSubTab === 'voter'
                        ? `${visitedEvents.length} ${t('Events')}`
                        : `${allEventVisitsTotal} ${t('Visits')}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRoleActionError(null)
                        setEventSearch('')
                        setDebouncedEventSearch('')
                        setEventVisitDialogOpen(true)
                        void queryClient.invalidateQueries({ queryKey: ['field-executive-events'] })
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#d95424] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
                    >
                      <CheckCircle2 size={13} />
                      <span>{t('Mark Event Visit')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sub-tab switcher */}
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEventsSubTab('voter')}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    eventsSubTab === 'voter'
                      ? 'bg-[#d95424] text-white shadow-sm'
                      : 'border border-[#e6e0d8] bg-[#faf9f7] text-[#5e5852] hover:bg-[#f3efe9]'
                  }`}
                >
                  {t("Voter's Events")} ({visitedEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEventsSubTab('all')}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    eventsSubTab === 'all'
                      ? 'bg-[#d95424] text-white shadow-sm'
                      : 'border border-[#e6e0d8] bg-[#faf9f7] text-[#5e5852] hover:bg-[#f3efe9]'
                  }`}
                >
                  {t('All Event Visits')}
                  {eventVisitsQuery.data?.pages[0]?.pagination.total !== undefined
                    ? ` (${allEventVisitsTotal})`
                    : ''}
                </button>
              </div>

              {eventsSubTab === 'voter' ? (
                voterVisitedEventsQuery.isPending ? (
                  <div role="status" className="space-y-3">
                    {[0, 1].map((item) => (
                      <div
                        key={item}
                        className="h-24 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7]"
                      />
                    ))}
                  </div>
                ) : voterVisitedEventsQuery.isError ? (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                  >
                    <span>{voterVisitedEventsQuery.error.message}</span>
                    <button
                      type="button"
                      onClick={() => void voterVisitedEventsQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  </div>
                ) : visitedEvents.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                    <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                      <Calendar size={21} />
                    </div>
                    <p className="text-sm font-semibold text-[#282521]">
                      {t('No visited events yet')}
                    </p>
                    <p className="mt-1 text-xs text-[#89837b]">
                      {t('You have not marked any events as visited yet.')}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                    {visitedEvents.map((ev, index) => (
                      <article
                        key={ev.id}
                        className={`rounded-2xl border p-4 transition sm:p-5 ${
                          index === 0
                            ? 'border-[#d95424]/45 bg-[#fffbf8] shadow-sm'
                            : 'border-[#ebe7e1] bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-[#282521] sm:text-base">
                              {ev.eventName}
                            </h3>
                            {ev.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-[#6e6861]">
                                {ev.description}
                              </p>
                            )}
                          </div>
                          {index === 0 && (
                            <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#c4491c]">
                              {t('Latest')}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 space-y-1.5 border-t border-[#f2efeb] pt-2.5 text-xs text-[#6e6861]">
                          {(ev.place || ev.location) && (
                            <p className="flex items-center gap-1.5">
                              <MapPin size={13} className="shrink-0 text-[#d95424]" />
                              <span className="truncate">
                                {[ev.place, ev.location].filter(Boolean).join(' · ')}
                              </span>
                            </p>
                          )}
                          {ev.eventDate && (
                            <p className="flex items-center gap-1.5">
                              <Calendar size={13} className="shrink-0 text-[#8a837c]" />
                              <span>{ev.eventDate}</span>
                            </p>
                          )}
                          {ev.visitedAt && (
                            <p className="flex items-center gap-1.5 font-medium text-emerald-700">
                              <CheckCircle2 size={13} className="shrink-0" />
                              <span>
                                {t('Visited on')}: {formatIndianDateTime(ev.visitedAt)}
                              </span>
                            </p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )
              ) : (
                <div className="space-y-4">
                  {/* Search & Filter Bar for All Event Visits */}
                  <div className="rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-3.5 sm:p-4">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="relative sm:col-span-2">
                        <Search
                          size={15}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a837c]"
                        />
                        <input
                          type="text"
                          value={eventVisitsSearch}
                          onChange={(e) => setEventVisitsSearch(e.target.value)}
                          placeholder={t('Search by voter, EPIC, mobile, event, ward...')}
                          className="w-full rounded-xl border border-[#e3ddd5] bg-white py-2 pl-9 pr-3 text-xs text-[#282521] placeholder:text-[#9c958d] focus:border-[#d95424] focus:outline-none sm:text-sm"
                        />
                      </div>

                      <div>
                        <select
                          aria-label={t('Filter by event')}
                          value={eventVisitsEventId}
                          onChange={(e) => setEventVisitsEventId(e.target.value)}
                          className="w-full rounded-xl border border-[#e3ddd5] bg-white px-3 py-2 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:text-sm"
                        >
                          <option value="">{t('All Events')}</option>
                          {(eventsQuery.data ?? []).map((ev) => (
                            <option key={ev.id} value={String(ev.id)}>
                              {ev.eventName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEventVisitsDateMode('single')}
                          className={`flex-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            eventVisitsDateMode === 'single'
                              ? 'bg-[#282521] text-white'
                              : 'border border-[#e3ddd5] bg-white text-[#6f6a64]'
                          }`}
                        >
                          {t('Single Date')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEventVisitsDateMode('range')}
                          className={`flex-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                            eventVisitsDateMode === 'range'
                              ? 'bg-[#282521] text-white'
                              : 'border border-[#e3ddd5] bg-white text-[#6f6a64]'
                          }`}
                        >
                          {t('Date Range')}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2.5">
                      {eventVisitsDateMode === 'single' ? (
                        <input
                          type="date"
                          aria-label={t('Filter by date')}
                          value={eventVisitsDate}
                          onChange={(e) => setEventVisitsDate(e.target.value)}
                          className="rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:text-sm"
                        />
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-[#7a746e]">{t('From')}</span>
                            <input
                              type="date"
                              aria-label={t('From date')}
                              value={eventVisitsStartDate}
                              onChange={(e) => setEventVisitsStartDate(e.target.value)}
                              className="rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:text-sm"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-[#7a746e]">{t('To')}</span>
                            <input
                              type="date"
                              aria-label={t('To date')}
                              value={eventVisitsEndDate}
                              onChange={(e) => setEventVisitsEndDate(e.target.value)}
                              className="rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:text-sm"
                            />
                          </div>
                        </>
                      )}

                      {(eventVisitsSearch ||
                        eventVisitsEventId ||
                        eventVisitsDate ||
                        eventVisitsStartDate ||
                        eventVisitsEndDate) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEventVisitsSearch('')
                            setDebouncedEventVisitsSearch('')
                            setEventVisitsEventId('')
                            setEventVisitsDate('')
                            setEventVisitsStartDate('')
                            setEventVisitsEndDate('')
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs font-semibold text-[#d95424] transition hover:bg-[#fff7f0]"
                        >
                          <X size={13} />
                          {t('Clear Filters')}
                        </button>
                      )}
                    </div>
                  </div>

                  {eventVisitsQuery.isPending ? (
                    <div role="status" className="space-y-3">
                      {[0, 1, 2].map((item) => (
                        <div
                          key={item}
                          className="h-24 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7]"
                        />
                      ))}
                    </div>
                  ) : eventVisitsQuery.isError ? (
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                    >
                      <span>{eventVisitsQuery.error.message}</span>
                      <button
                        type="button"
                        onClick={() => void eventVisitsQuery.refetch()}
                        className="shrink-0 font-bold text-[#d95424] hover:underline"
                      >
                        {t('Retry')}
                      </button>
                    </div>
                  ) : allEventVisits.length === 0 ? (
                    <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                        <Calendar size={21} />
                      </div>
                      <p className="text-sm font-semibold text-[#282521]">
                        {t('No event visits found')}
                      </p>
                      <p className="mt-1 text-xs text-[#89837b]">
                        {t('Try adjusting your search or date filter.')}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                        {allEventVisits.map((visit) => (
                          <article
                            key={visit.id}
                            className="min-w-0 overflow-hidden rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 transition hover:border-[#d95424]/40 sm:p-5"
                          >
                            <div className="flex min-w-0 items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/voter/${visit.voterId}`}
                                  className="block truncate text-sm font-bold text-[#282521] hover:text-[#d95424] hover:underline sm:text-base"
                                >
                                  {displayValue(visit.fullName)}
                                </Link>
                                <p className="mt-0.5 truncate text-xs font-medium text-[#7a746e]">
                                  {t('EPIC')}: {displayValue(visit.epicNumber)}
                                  {visit.wardNo !== null && ` • ${t('Ward')} ${visit.wardNo}`}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2.5 py-0.5 text-[11px] font-bold text-[#c4491c]">
                                {visit.eventVisitCount} {t('Visits')}
                              </span>
                            </div>

                            <div className="mt-2.5 min-w-0 space-y-1 text-xs text-[#6f6a64]">
                              <p className="flex min-w-0 items-center gap-1.5 font-semibold text-[#282521]">
                                <Calendar size={13} className="shrink-0 text-[#d95424]" />
                                <span className="truncate">{visit.eventName}</span>
                              </p>
                              {(visit.place || visit.location) && (
                                <p className="flex min-w-0 items-center gap-1.5">
                                  <MapPin size={13} className="shrink-0 text-[#8a837c]" />
                                  <span className="truncate">{[visit.place, visit.location].filter(Boolean).join(' • ')}</span>
                                </p>
                              )}
                              {visit.mobile && (
                                <p className="flex min-w-0 items-center gap-1.5">
                                  <Phone size={13} className="shrink-0 text-[#8a837c]" />
                                  <span className="truncate">{visit.mobile}</span>
                                </p>
                              )}
                              {visit.visitedAt && (
                                <p className="flex min-w-0 items-center gap-1.5 font-medium text-emerald-700">
                                  <CheckCircle2 size={13} className="shrink-0" />
                                  <span className="truncate">
                                    {t('Visited on')}: {formatIndianDateTime(visit.visitedAt)}
                                  </span>
                                </p>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>

                      {eventVisitsQuery.hasNextPage && (
                        <div className="flex justify-center pt-2">
                          <button
                            type="button"
                            onClick={() => void eventVisitsQuery.fetchNextPage()}
                            disabled={eventVisitsQuery.isFetchingNextPage}
                            className="inline-flex items-center gap-2 rounded-xl border border-[#e3ddd5] bg-white px-5 py-2.5 text-xs font-semibold text-[#282521] shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] disabled:opacity-50 sm:text-sm"
                          >
                            {eventVisitsQuery.isFetchingNextPage ? t('Loading...') : t('Load More')}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: PR Office Visits (PR Office Executive only) */}
          {activeTab === 'pr-visits' && currentRole === 'pr_office_executive' && (
            <div className="p-4 sm:p-6 md:p-8">
              <div className="mb-5 rounded-2xl border border-[#fae2d0] bg-gradient-to-r from-[#fff7f0] to-[#fbf8f5] p-4 sm:mb-6 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#282521] sm:text-base">
                      {t('PR Office Visitors')}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#7f776e] sm:text-xs">
                      {t('Search and filter voters who visited the PR office')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0dfd2] bg-white px-2.5 py-1 text-xs font-semibold text-[#d95424] shadow-sm sm:px-3 sm:py-1.5">
                      <Building size={13} /> {prOfficeVisitsTotal} {t('Visits')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRoleActionError(null)
                        setPrVisitDialogOpen(true)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#d95424] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719]"
                    >
                      <CheckCircle2 size={13} />
                      <span>{t('Record Visit')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Search & Date Filter Bar */}
              <div className="mb-5 min-w-0 overflow-hidden rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-3.5 sm:p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="relative min-w-0 sm:col-span-2">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a837c]"
                    />
                    <input
                      type="text"
                      value={prVisitsSearch}
                      onChange={(e) => setPrVisitsSearch(e.target.value)}
                      placeholder={t('Search by name, EPIC, mobile, ward, reason...')}
                      className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white py-2 pl-9 pr-3 text-xs text-[#282521] placeholder:text-[#9c958d] focus:border-[#d95424] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div className="flex min-w-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPrVisitsDateMode('single')}
                      className={`min-w-0 flex-1 truncate rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        prVisitsDateMode === 'single'
                          ? 'bg-[#282521] text-white'
                          : 'border border-[#e3ddd5] bg-white text-[#6f6a64]'
                      }`}
                    >
                      {t('Single Date')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrVisitsDateMode('range')}
                      className={`min-w-0 flex-1 truncate rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                        prVisitsDateMode === 'range'
                          ? 'bg-[#282521] text-white'
                          : 'border border-[#e3ddd5] bg-white text-[#6f6a64]'
                      }`}
                    >
                      {t('Date Range')}
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  {prVisitsDateMode === 'single' ? (
                    <input
                      type="date"
                      aria-label={t('Filter by date')}
                      value={prVisitsDate}
                      onChange={(e) => setPrVisitsDate(e.target.value)}
                      className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:w-auto sm:text-sm"
                    />
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial">
                        <span className="shrink-0 text-xs font-medium text-[#7a746e]">{t('From')}</span>
                        <input
                          type="date"
                          aria-label={t('From date')}
                          value={prVisitsStartDate}
                          onChange={(e) => setPrVisitsStartDate(e.target.value)}
                          className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:w-auto sm:text-sm"
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial">
                        <span className="shrink-0 text-xs font-medium text-[#7a746e]">{t('To')}</span>
                        <input
                          type="date"
                          aria-label={t('To date')}
                          value={prVisitsEndDate}
                          onChange={(e) => setPrVisitsEndDate(e.target.value)}
                          className="w-full min-w-0 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs text-[#282521] focus:border-[#d95424] focus:outline-none sm:w-auto sm:text-sm"
                        />
                      </div>
                    </>
                  )}

                  {(prVisitsSearch || prVisitsDate || prVisitsStartDate || prVisitsEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPrVisitsSearch('')
                        setDebouncedPrVisitsSearch('')
                        setPrVisitsDate('')
                        setPrVisitsStartDate('')
                        setPrVisitsEndDate('')
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#e3ddd5] bg-white px-3 py-1.5 text-xs font-semibold text-[#d95424] transition hover:bg-[#fff7f0]"
                    >
                      <X size={13} />
                      {t('Clear Filters')}
                    </button>
                  )}
                </div>
              </div>

              {prOfficeVisitsQuery.isPending ? (
                <div role="status" className="space-y-3">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="h-24 animate-pulse rounded-2xl border border-[#ede9e3] bg-[#faf9f7]"
                    />
                  ))}
                </div>
              ) : prOfficeVisitsQuery.isError ? (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
                >
                  <span>{prOfficeVisitsQuery.error.message}</span>
                  <button
                    type="button"
                    onClick={() => void prOfficeVisitsQuery.refetch()}
                    className="shrink-0 font-bold text-[#d95424] hover:underline"
                  >
                    {t('Retry')}
                  </button>
                </div>
              ) : prOfficeVisits.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border border-[#ede9e3] bg-[#faf9f7] px-6 py-12 text-center">
                  <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#fff3e9] text-[#dc6d32]">
                    <Building size={21} />
                  </div>
                  <p className="text-sm font-semibold text-[#282521]">
                    {t('No PR office visits found')}
                  </p>
                  <p className="mt-1 text-xs text-[#89837b]">
                    {t('Try adjusting your search or date filter.')}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                    {prOfficeVisits.map((visit) => (
                      <article
                        key={visit.id}
                        className="min-w-0 overflow-hidden rounded-2xl border border-[#ede9e3] bg-[#faf9f7] p-4 transition hover:border-[#d95424]/40 sm:p-5"
                      >
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/voter/${visit.voterId}`}
                              className="block truncate text-sm font-bold text-[#282521] hover:text-[#d95424] hover:underline sm:text-base"
                            >
                              {displayValue(visit.fullName)}
                            </Link>
                            <p className="mt-0.5 truncate text-xs font-medium text-[#7a746e]">
                              {t('EPIC')}: {displayValue(visit.epicNumber)}
                              {visit.wardNo !== null && ` • ${t('Ward')} ${visit.wardNo}`}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#ffe9dc] px-2.5 py-0.5 text-[11px] font-bold text-[#c4491c]">
                            {visit.totalPrVisitCount} {t('Visits')}
                          </span>
                        </div>

                        <div className="mt-2.5 min-w-0 space-y-1 text-xs text-[#6f6a64]">
                          {visit.reason && (
                            <p className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg bg-white px-2.5 py-1 font-semibold text-[#282521] ring-1 ring-inset ring-[#e8e2da]">
                              <span className="break-words">{t(visit.reason)}</span>
                            </p>
                          )}
                          {visit.mobile && (
                            <p className="flex min-w-0 items-center gap-1.5">
                              <Phone size={13} className="shrink-0 text-[#8a837c]" />
                              <span className="truncate">{visit.mobile}</span>
                            </p>
                          )}
                          {visit.addressLine && (
                            <p className="flex min-w-0 items-center gap-1.5">
                              <MapPin size={13} className="shrink-0 text-[#8a837c]" />
                              <span className="truncate">{visit.addressLine}</span>
                            </p>
                          )}
                          {visit.visitedAt && (
                            <p className="flex min-w-0 items-center gap-1.5 font-medium text-emerald-700">
                              <CheckCircle2 size={13} className="shrink-0" />
                              <span className="truncate">
                                {t('Visited on')}: {formatIndianDateTime(visit.visitedAt)}
                              </span>
                            </p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>

                  {prOfficeVisitsQuery.hasNextPage && (
                    <div className="flex justify-center pt-4">
                      <button
                        type="button"
                        onClick={() => void prOfficeVisitsQuery.fetchNextPage()}
                        disabled={prOfficeVisitsQuery.isFetchingNextPage}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#e3ddd5] bg-white px-5 py-2.5 text-xs font-semibold text-[#282521] shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] disabled:opacity-50 sm:text-sm"
                      >
                        {prOfficeVisitsQuery.isFetchingNextPage ? t('Loading...') : t('Load More')}
                      </button>
                    </div>
                  )}
                </>
              )}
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

      {/* Fixed Sticky Bottom Status Bar */}
      <nav
        aria-label={t('Voter status control bar')}
        className="print:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#e7e2dc] bg-white/95 px-3.5 py-2.5 backdrop-blur-md shadow-[0_-8px_24px_rgba(40,30,20,0.08)] sm:px-6 sm:py-3"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-3">
          {/* Current status display (clickable only for field_executive) */}
          {canChangeColor ? (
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
                <p className="mt-0.5 truncate text-xs font-bold text-[#282521] sm:text-sm">
                  {t(currentStatus.name)}
                  {currentStatus.name !== currentStatus.label && (
                    <span className="font-medium text-[#79736d]">
                      {' '}({t(currentStatus.label)})
                    </span>
                  )}
                </p>
              </div>
              <ChevronUp
                size={14}
                className="shrink-0 text-[#a09890] transition group-hover:text-[#d95424]"
              />
            </button>
          ) : (
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#ebe5de] bg-[#faf8f6] px-2.5 py-1.5 text-left sm:px-3.5 sm:py-2">
              <span
                className={`size-3.5 shrink-0 rounded-full shadow-inner ring-2 ring-white ${currentStatus.dotClass}`}
              />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8a837c] leading-none">
                  {t('Voter Status')}
                </p>
                <p className="mt-0.5 truncate text-xs font-bold text-[#282521] sm:text-sm">
                  {t(currentStatus.name)}
                  {currentStatus.name !== currentStatus.label && (
                    <span className="font-medium text-[#79736d]">
                      {' '}({t(currentStatus.label)})
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Action buttons: Visit (pr_office_executive), Visited (event_executive), Change Color (field_executive) & Star Mark */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {currentRole === 'pr_office_executive' && (
              <button
                type="button"
                onClick={() => {
                  setRoleActionError(null)
                  setPrVisitDialogOpen(true)
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#d95424] px-2.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] sm:px-4 sm:py-2.5 sm:text-sm"
              >
                <Building size={15} />
                <span>{t('Visit')}</span>
              </button>
            )}

            {currentRole === 'event_executive' && (
              <button
                type="button"
                onClick={() => {
                  setRoleActionError(null)
                  setEventSearch('')
                  setDebouncedEventSearch('')
                  setEventVisitDialogOpen(true)
                  void queryClient.invalidateQueries({ queryKey: ['field-executive-events'] })
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#d95424] px-2.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] sm:px-4 sm:py-2.5 sm:text-sm"
              >
                <CheckCircle2 size={15} />
                <span>{t('Visited')}</span>
              </button>
            )}

            {canChangeColor && (
              <button
                type="button"
                onClick={() => setStatusDialogOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-[#ebe5de] bg-white px-2.5 py-2 text-xs font-semibold text-[#3c3731] shadow-sm transition hover:border-[#d95424] hover:text-[#d95424] sm:px-4 sm:py-2.5 sm:text-sm"
              >
                <Palette size={15} className="text-[#d95424]" />
                <span className="hidden sm:inline">{t('Change Color')}</span>
                <span className="sm:hidden">{t('Status')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleStarred}
              disabled={vipMutation.isPending}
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
              <span className="hidden xs:inline">
                {isStarred ? t('Starred') : t('Star Mark')}
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* PR Office Visit Dialog for PR Office Executive */}
      {prVisitDialogOpen && currentRole === 'pr_office_executive' && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm transition-opacity"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pr-visit-dialog-title"
          onClick={() => setPrVisitDialogOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-md flex-col rounded-3xl border border-[#ebe5de] bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#f0ede8] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid size-8 place-items-center rounded-xl bg-[#fff3e9] text-[#d95424]">
                    <Building size={18} />
                  </div>
                  <h2
                    id="pr-visit-dialog-title"
                    className="text-base font-bold text-[#282521] sm:text-lg"
                  >
                    {t('Record PR Office Visit')}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#79736d]">
                  {t("Select a reason for {name}'s PR office visit.", {
                    name: displayValue(voter.fullName),
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrVisitDialogOpen(false)}
                aria-label={t('Close dialog')}
                className="grid size-8 place-items-center rounded-full text-[#8a837c] transition hover:bg-[#f5f2ed] hover:text-[#282521]"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                const resolvedReason =
                  selectedPrReason === 'other' ? customPrReason.trim() : selectedPrReason
                if (!resolvedReason) {
                  setRoleActionError(t('Please enter a reason.'))
                  return
                }
                setRoleActionError(null)
                prVisitMutation.mutate(resolvedReason)
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#514a43]">
                  {t('Reason for Visit')}
                </label>
                <ThemedDropdown
                  label={t('Reason for Visit')}
                  value={selectedPrReason}
                  options={PR_OFFICE_VISIT_REASONS.map((item) => ({
                    value: item.value,
                    label: t(item.label),
                  }))}
                  onChange={(value) => {
                    setSelectedPrReason(value)
                    setRoleActionError(null)
                  }}
                  containerClassName="w-full"
                  triggerClassName="w-full justify-between"
                  menuClassName="w-full"
                />
              </div>

              {selectedPrReason === 'other' && (
                <div>
                  <label
                    htmlFor="custom-pr-reason"
                    className="mb-1.5 block text-xs font-semibold text-[#514a43]"
                  >
                    {t('Other Reason')}
                  </label>
                  <input
                    id="custom-pr-reason"
                    type="text"
                    value={customPrReason}
                    onChange={(e) => {
                      setCustomPrReason(e.target.value)
                      setRoleActionError(null)
                    }}
                    placeholder={t('Enter reason for visit...')}
                    className="h-10 w-full rounded-xl border border-[#e7e2dc] bg-[#faf9f7] px-3 text-xs text-[#282521] outline-none focus:border-[#d95424] sm:text-sm"
                  />
                </div>
              )}

              {roleActionError && (
                <p
                  role="alert"
                  className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                >
                  {roleActionError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#f0ede8] pt-3">
                <button
                  type="button"
                  onClick={() => setPrVisitDialogOpen(false)}
                  className="rounded-xl border border-[#e7e2dc] px-4 py-2.5 text-xs font-semibold text-[#5a534c] hover:bg-[#faf8f5] sm:text-sm"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={
                    prVisitMutation.isPending ||
                    (selectedPrReason === 'other' && !customPrReason.trim())
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d95424] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  <CheckCircle2 size={15} />
                  <span>
                    {prVisitMutation.isPending ? t('Recording...') : t('Mark Visit')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Active Event List Dialog for Event Executive */}
      {eventVisitDialogOpen && currentRole === 'event_executive' && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="active-events-dialog-title"
          onClick={() => setEventVisitDialogOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl border border-[#ebe5de] bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#f0ede8] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid size-8 place-items-center rounded-xl bg-[#fff3e9] text-[#d95424]">
                    <Calendar size={18} />
                  </div>
                  <h2
                    id="active-events-dialog-title"
                    className="text-base font-bold text-[#282521] sm:text-lg"
                  >
                    {t('Select Active Event')}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#79736d]">
                  {t("Choose an active event to mark {name}'s visit.", {
                    name: displayValue(voter.fullName),
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEventVisitDialogOpen(false)}
                aria-label={t('Close dialog')}
                className="grid size-8 place-items-center rounded-full text-[#8a837c] transition hover:bg-[#f5f2ed] hover:text-[#282521]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative mt-4">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a837c]"
              />
              <input
                type="search"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder={t('Search active events...')}
                className="h-10 w-full rounded-xl border border-[#e7e2dc] bg-[#faf9f7] pl-9 pr-3 text-xs text-[#282521] outline-none focus:border-[#d95424] sm:text-sm"
              />
            </div>

            <div className="mt-3 min-h-[160px] flex-1 space-y-2 overflow-y-auto pr-0.5">
              {eventsQuery.isPending ? (
                <div role="status" className="space-y-2 py-2">
                  <p className="text-xs text-[#79736d]">{t('Loading active events...')}</p>
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="h-12 animate-pulse rounded-xl border border-[#ede9e3] bg-[#faf9f7]"
                    />
                  ))}
                </div>
              ) : eventsQuery.isError ? (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
                >
                  <span>{eventsQuery.error.message}</span>
                  {eventsQuery.error.status === 401 ? (
                    <Link href="/login" className="shrink-0 font-bold text-[#d95424] hover:underline">
                      {t('Login')}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void eventsQuery.refetch()}
                      className="shrink-0 font-bold text-[#d95424] hover:underline"
                    >
                      {t('Retry')}
                    </button>
                  )}
                </div>
              ) : (eventsQuery.data?.length ?? 0) === 0 ? (
                <p className="py-10 text-center text-xs text-[#79736d]">
                  {t('No active events found.')}
                </p>
              ) : (
                eventsQuery.data?.map((ev) => {
                  const isSelected = selectedEventId === ev.id
                  const isAlreadyVisited = voter.visitedEventIds?.includes(ev.id) ?? false
                  const eventMeta = [ev.place, ev.location, ev.eventDate]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedEventId(ev.id)
                        setRoleActionError(null)
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-[#d95424] bg-[#fff7f0] ring-1 ring-[#d95424]'
                          : 'border-[#ebe5de] bg-white hover:border-[#d95424]/40 hover:bg-[#fffbf8]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-xs font-bold text-[#282521] sm:text-sm">
                            {ev.eventName}
                          </span>
                          {isAlreadyVisited && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              <CheckCircle2 size={10} />
                              {t('Already Visited')}
                            </span>
                          )}
                        </div>
                        {eventMeta && (
                          <p className="mt-0.5 truncate text-[11px] text-[#79736d]">{eventMeta}</p>
                        )}
                      </div>
                      <span
                        className={`grid size-5 shrink-0 place-items-center rounded-full border ${
                          isSelected
                            ? 'border-[#d95424] bg-[#d95424] text-white'
                            : 'border-[#d6cfc7] bg-white'
                        }`}
                      >
                        {isSelected && <Check size={12} />}
                      </span>
                    </button>
                  )
                })
              )}
            </div>

            {roleActionError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                {roleActionError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2 border-t border-[#f0ede8] pt-3">
              <button
                type="button"
                onClick={() => setEventVisitDialogOpen(false)}
                className="rounded-xl border border-[#e7e2dc] px-4 py-2.5 text-xs font-semibold text-[#5a534c] hover:bg-[#faf8f5] sm:text-sm"
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                disabled={!selectedEventId || eventVisitMutation.isPending}
                onClick={() => {
                  if (selectedEventId) {
                    eventVisitMutation.mutate(selectedEventId)
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d95424] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c34719] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                <CheckCircle2 size={15} />
                <span>
                  {eventVisitMutation.isPending ? t('Recording...') : t('Mark Visit')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Colors Dialog / Modal */}
      {statusDialogOpen && canChangeColor && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setStatusDialogOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#ebe5de] bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#f0ede8] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="grid size-8 place-items-center rounded-xl bg-[#fff3e9] text-[#d95424]">
                    <Palette size={18} />
                  </div>
                  <h2 className="text-base font-bold text-[#282521] sm:text-lg">
                    {t('Set Voter Status Color')}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#79736d]">
                  {t('Assign a color category to classify')}{' '}
                  <span className="font-semibold text-[#282521]">{displayValue(voter.fullName)}</span>.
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

            {statusFeedbackError && (
              <p role="alert" className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {statusFeedbackError}
              </p>
            )}

            <section className="mt-4" aria-labelledby="primary-status-heading">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 id="primary-status-heading" className="text-sm font-bold text-[#282521]">
                  {t('Voter status')}
                </h3>
                <span className="text-[11px] font-medium text-[#79736d]">{t('Choose one')}</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {statusColors.map((item) => {
                  const isSelected = selectedColorId === item.id
                  const isPrimaryColor = primaryStatusColors.some(
                    (primaryColor) => primaryColor.id === item.id,
                  )
                  const textColorClass =
                    item.id === 'red' ||
                    item.id === 'chocolaty' ||
                    item.id === 'violet'
                      ? 'text-white'
                      : 'text-[#282521]'
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleStatusChange(item.id)}
                      className={`relative flex h-10 w-full items-center justify-center rounded-lg border border-black/10 px-3 text-center transition hover:brightness-95 ${textColorClass} ${
                        isSelected ? 'font-semibold shadow-sm ring-2 ring-[#282521] ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: item.hex }}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold sm:text-sm">{t(item.name)}</p>
                        {isPrimaryColor && (
                          <p className="truncate text-[11px] opacity-80">({t(item.label)})</p>
                        )}
                      </div>
                      {isSelected && (
                        <Check size={16} className="absolute right-3 shrink-0 text-current" />
                      )}
                    </button>
                  )
                })}
              </div>
            </section>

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
                  <p className="text-xs font-bold text-[#282521] sm:text-sm">
                    {t('Star Mark this Voter')}
                  </p>
                  <p className="text-[11px] text-[#79736d]">
                    {t('Mark as key elector / priority contact')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleStarred}
                disabled={vipMutation.isPending}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  isStarred
                    ? 'bg-amber-500 text-white shadow-sm hover:bg-amber-600'
                    : 'border border-[#dcd7d0] bg-white text-[#504a43] hover:bg-[#f6f3ee]'
                }`}
              >
                {isStarred ? t('Starred ★') : t('Add Star')}
              </button>
            </div>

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

      {mismatchOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMismatchOpen(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#f0ede8] pb-3">
              <h2 className="text-base font-bold text-[#282521]">{t('Edit / Mismatch Details')}</h2>
              <button
                type="button"
                onClick={() => setMismatchOpen(false)}
                aria-label={t('Close')}
                className="rounded-lg p-1 text-[#7f786f] hover:bg-[#faf8f5]"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                mismatchMutation.mutate(mismatchForm)
              }}
              className="mt-4 space-y-3"
            >
              {(
                [
                  ['mobileNo', 'Mobile No.'],
                  ['whatsappNo', 'WhatsApp No.'],
                  ['position', 'Position'],
                  ['newAddress', 'New Address'],
                  ['society', 'Society'],
                  ['flatNo', 'Flat No.'],
                  ['email', 'Email'],
                  ['dob', 'Date of Birth'],
                  ['moreInfo1', 'More Info 1'],
                  ['moreInfo2', 'More Info 2'],
                  ['moreInfo3', 'More Info 3'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-[#5a534c]">
                    {t(label)}
                  </label>
                  <input
                    type="text"
                    value={mismatchForm[key] ?? ''}
                    onChange={(e) =>
                      setMismatchForm((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-[#e7e2dc] bg-white px-3 text-xs text-[#282521] outline-none focus:border-[#d95424]"
                  />
                </div>
              ))}

              {mismatchMutation.isError && (
                <p className="rounded-xl border border-[#f2c8bc] bg-[#fff5f2] px-3 py-2 text-xs text-[#b93815]">
                  {mismatchMutation.error instanceof Error
                    ? mismatchMutation.error.message
                    : t('Could not submit mismatch details.')}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#f0ede8] pt-3">
                <button
                  type="button"
                  onClick={() => setMismatchOpen(false)}
                  className="rounded-xl border border-[#e7e2dc] px-4 py-2 text-xs font-semibold text-[#5a534c] hover:bg-[#faf8f5]"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={mismatchMutation.isPending}
                  className="rounded-xl bg-[#d95424] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#c34719] disabled:opacity-60"
                >
                  {mismatchMutation.isPending ? t('Saving...') : t('Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
