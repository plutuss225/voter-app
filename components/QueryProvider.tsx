'use client'

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { useRef, useState, type ReactNode } from 'react'
import { fieldExecutiveTokenStorageKey } from '@/lib/field-executive-party'

function isUnauthorizedError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status?: unknown }).status === 401
  )
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const isRedirectingRef = useRef(false)

  const [queryClient] = useState(() => {
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({
        onError: (error) => handleAuthFailure(error),
      }),
      mutationCache: new MutationCache({
        onError: (error) => handleAuthFailure(error),
      }),
    })

    function handleAuthFailure(error: unknown) {
      if (!isUnauthorizedError(error) || typeof window === 'undefined') return

      window.sessionStorage.removeItem(fieldExecutiveTokenStorageKey)
      client.clear()

      const { pathname } = window.location
      if (pathname !== '/login' && pathname !== '/signup' && !isRedirectingRef.current) {
        isRedirectingRef.current = true
        window.location.replace('/login')
      }
    }

    return client
  })

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
