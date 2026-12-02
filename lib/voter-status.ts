export interface VoterStatusColor {
  id: string
  name: string
  label: string
  dotClass: string
  bgClass: string
  badgeClass: string
  borderClass: string
  hex: string
}

export const statusColors: VoterStatusColor[] = [
  {
    id: 'green',
    name: 'Green',
    label: 'Loyal',
    dotClass: 'bg-emerald-500',
    bgClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-emerald-400',
    borderClass: 'border-emerald-500',
    hex: '#10b981',
  },
  {
    id: 'red',
    name: 'Red',
    label: 'Opposition Voter',
    dotClass: 'bg-rose-500',
    bgClass: 'bg-rose-500',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300 ring-rose-400',
    borderClass: 'border-rose-500',
    hex: '#ef4444',
  },
  {
    id: 'yellow',
    name: 'Yellow',
    label: 'Neutral',
    dotClass: 'bg-amber-400',
    bgClass: 'bg-amber-400',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 ring-amber-400',
    borderClass: 'border-amber-400',
    hex: '#facc15',
  },
  {
    id: 'white',
    name: 'White',
    label: 'Other',
    dotClass: 'bg-white border-2 border-stone-400',
    bgClass: 'bg-white border-2 border-stone-300',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300 ring-stone-400',
    borderClass: 'border-stone-400',
    hex: '#ffffff',
  },
  {
    id: 'chocolaty',
    name: 'Chocolaty',
    label: 'Chocolaty',
    dotClass: 'bg-[#6d3e1d]',
    bgClass: 'bg-[#6d3e1d]',
    badgeClass: 'bg-[#f8f1ec] text-[#6d3e1d] border-[#d8c3b0] ring-[#6d3e1d]',
    borderClass: 'border-[#6d3e1d]',
    hex: '#6d3e1d',
  },
  {
    id: 'orange',
    name: 'Orange',
    label: 'Orange',
    dotClass: 'bg-[#ea580c]',
    bgClass: 'bg-[#ea580c]',
    badgeClass: 'bg-orange-50 text-[#c2410c] border-orange-300 ring-orange-400',
    borderClass: 'border-[#ea580c]',
    hex: '#ea580c',
  },
  {
    id: 'blue',
    name: 'Blue',
    label: 'Blue',
    dotClass: 'bg-blue-500',
    bgClass: 'bg-blue-500',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-300 ring-blue-400',
    borderClass: 'border-blue-500',
    hex: '#3b82f6',
  },
  {
    id: 'violet',
    name: 'Violet',
    label: 'Violet',
    dotClass: 'bg-purple-600',
    bgClass: 'bg-purple-600',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-300 ring-purple-400',
    borderClass: 'border-purple-600',
    hex: '#9333ea',
  },
  {
    id: 'pink',
    name: 'Pink',
    label: 'Pink',
    dotClass: 'bg-pink-500',
    bgClass: 'bg-pink-500',
    badgeClass: 'bg-pink-50 text-pink-800 border-pink-300 ring-pink-400',
    borderClass: 'border-pink-500',
    hex: '#ec4899',
  },
]

export const primaryStatusColors = statusColors.filter((item) =>
  ['green', 'yellow', 'red', 'white'].includes(item.id),
)

export const additionalStatusColors = statusColors.filter(
  (item) => !primaryStatusColors.some((primary) => primary.id === item.id),
)
