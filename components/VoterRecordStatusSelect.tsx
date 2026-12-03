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
  menuPlacement?: 'top' | 'bottom'
  menuClassName?: string
}

export function VoterRecordStatusSelect({
  value,
  label,
  onChange,
  menuPlacement,
  menuClassName,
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
      menuAlignment="right"
      menuPlacement={menuPlacement}
      menuClassName={menuClassName}
    />
  )
}
