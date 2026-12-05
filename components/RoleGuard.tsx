'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getStoredAuthToken, getStoredVoterToken } from '@/lib/api-client'

/**
 * Redirects voters away from executive-only pages to /voter.
 */
export function useRequireExecutive() {
  const router = useRouter()

  useEffect(() => {
    const execToken = getStoredAuthToken()
    const voterToken = getStoredVoterToken()

    if (!execToken && voterToken) {
      router.replace('/voter')
    }
  }, [router])
}

/**
 * Redirects executives away from /voter to /, and unauthenticated users to /login.
 */
export function useRequireVoter() {
  const router = useRouter()

  useEffect(() => {
    const execToken = getStoredAuthToken()
    const voterToken = getStoredVoterToken()

    if (!voterToken) {
      router.replace(execToken ? '/' : '/login')
    }
  }, [router])
}
