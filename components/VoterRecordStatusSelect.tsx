'use client'

import { useLanguage } from '@/components/LanguageProvider'
import { ThemedDropdown } from '@/components/ThemedDropdown'
import {
  voterRecordStatusOptions,
  type VoterRecordStatus,
} from '@/lib/voter-record-status'

interface VoterRecordStatusSelectProps {
  value: VoterRecordStatus
  label: string
  onChange: (status: VoterRecordStatus) => void
}

export function VoterRecordStatusSelect({
  value,
  label,
  onChange,
}: VoterRecordStatusSelectProps) {
  const { t } = useLanguage()
  const options = voterRecordStatusOptions.map((option) => ({
    value: option.id,
    label: t(option.label),
  }))

  return (
    <ThemedDropdown
      value={value}
      label={label}
      options={options}
      onChange={onChange}
      menuAlignment="left"
    />
  )
}
