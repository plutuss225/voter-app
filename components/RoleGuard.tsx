'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  getStoredAuthToken,
  getStoredUserRole,
  getStoredVoterToken,
  type UserRole,
  userRoleStorageKey,
} from '@/lib/api-client'

/**
 * Returns the current user role stored in localStorage.
 */
export function useUserRole(): UserRole | null {
  const [role, setRole] = useState<UserRole | null>(null)

  useEffect(() => {
    setRole(getStoredUserRole())

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === userRoleStorageKey) {
        setRole(getStoredUserRole())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  return role
}

/**
 * Redirects voters away from executive-only pages to /voter.
 */
export function useRequireExecutive() {
  const router = useRouter()

  useEffect(() => {
    const execToken = getStoredAuthToken()
    const voterToken = getStoredVoterToken()
    const role = getStoredUserRole()

    if (!execToken && (voterToken || role === 'voter')) {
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
