const EPIC_REGEX = /\b([A-Z]{3}[0-9]{7})\b/
const FUZZY_EPIC_REGEX = /\b([A-Z0-9]{10})\b/g

function normalizeEpicCandidate(token: string): string | null {
  if (token.length !== 10) return null

  const prefixMap: Record<string, string> = {
    '0': 'O',
    '1': 'I',
    '5': 'S',
    '8': 'B',
  }
  const digitMap: Record<string, string> = {
    O: '0',
    Q: '0',
    D: '0',
    I: '1',
    L: '1',
    Z: '2',
    S: '5',
    B: '8',
  }

  const prefix = token
    .slice(0, 3)
    .split('')
    .map((ch) => prefixMap[ch] ?? ch)
    .join('')
  const digits = token
    .slice(3)
    .split('')
    .map((ch) => digitMap[ch] ?? ch)
    .join('')

  const candidate = `${prefix}${digits}`
  return EPIC_REGEX.test(candidate) ? candidate : null
}

export function extractVoterIdFromText(text: string): string | null {
  if (!text) return null
  const normalized = text.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ')
  const exactMatch = normalized.match(EPIC_REGEX)
  if (exactMatch?.[1]) return exactMatch[1]

  const tokens = normalized.match(FUZZY_EPIC_REGEX) ?? []
  for (const token of tokens) {
    const candidate = normalizeEpicCandidate(token)
    if (candidate) return candidate
  }

  return null
}
