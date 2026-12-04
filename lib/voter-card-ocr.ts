const EPIC_REGEX = /\b([A-Z]{3}[0-9]{7})\b/

export function extractVoterIdFromText(text: string): string | null {
  if (!text) return null
  const normalized = text.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ')
  const match = normalized.match(EPIC_REGEX)
  return match?.[1] ?? null
}
