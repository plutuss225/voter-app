export const voterRecordStatusOptions = [
  { id: 'active', label: 'Active & Verified' },
  { id: 'shifted', label: 'Shifted' },
  { id: 'dead', label: 'Dead' },
] as const

export type VoterRecordStatus = (typeof voterRecordStatusOptions)[number]['id']

export function isVoterRecordStatus(value: string | null): value is VoterRecordStatus {
  return voterRecordStatusOptions.some((option) => option.id === value)
}
