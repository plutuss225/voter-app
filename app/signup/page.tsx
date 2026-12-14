'use client'

import Link from 'next/link'
import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import { ThemedDropdown } from '@/components/ThemedDropdown'
import {
  getBackendUrl,
  getUserRoleLabel,
  STAFF_ROLES,
  type StaffRole,
} from '@/lib/api-client'

interface FieldExecutiveSignup {
  name: string
  phone: string
  email: string
  password: string
  partyCode: string
  role: StaffRole
}

interface RoleOption {
  role: StaffRole
  label: string
}

const DEFAULT_ROLE_OPTIONS: RoleOption[] = STAFF_ROLES.map((role) => ({
  role,
  label: getUserRoleLabel(role),
}))

async function fetchStaffRoles(): Promise<RoleOption[]> {
  const response = await fetch(getBackendUrl('/field-executives/roles'), {
    cache: 'no-store',
  })
  if (!response.ok) {
    return DEFAULT_ROLE_OPTIONS
  }
  const body = await response.json().catch(() => null)
  const rawRoles =
    typeof body === 'object' && body !== null && 'roles' in body && Array.isArray(body.roles)
      ? body.roles
      : []

  const parsed = rawRoles
    .filter(
      (item: unknown): item is { role: string; label?: string } =>
        typeof item === 'object' &&
        item !== null &&
        'role' in item &&
        typeof item.role === 'string' &&
        (STAFF_ROLES as readonly string[]).includes(item.role),
    )
    .map((item: { role: string; label?: string }) => ({
      role: item.role as StaffRole,
      label:
        typeof item.label === 'string' && item.label.trim()
          ? item.label
          : getUserRoleLabel(item.role),
    }))

  return parsed.length > 0 ? parsed : DEFAULT_ROLE_OPTIONS
}

function getApiErrorMessage(payload: unknown): string | null {
  if (typeof payload === 'string' && payload.trim()) {
    return payload
  }

  if (typeof payload === 'object' && payload !== null) {
    if ('message' in payload && typeof payload.message === 'string' && payload.message.trim()) {
      return payload.message
    }

    if ('error' in payload && typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error
    }
  }

  return null
}

async function createFieldExecutiveAccount(input: FieldExecutiveSignup): Promise<unknown> {
  const response = await fetch(getBackendUrl('/field-executives/signup'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const responseText = await response.text()
  const responseBody = responseText
    ? response.headers.get('content-type')?.includes('json')
      ? JSON.parse(responseText)
      : responseText
    : null

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(responseBody) ?? `Signup failed with status ${response.status}.`,
    )
  }

  return responseBody
}

const fieldClassName =
  'mt-1.5 h-11 w-full rounded-xl border border-[#e7e2dc] bg-white px-3.5 text-sm text-[#282521] outline-none transition placeholder:text-[#aaa39b] focus:border-[#d95424] focus:ring-2 focus:ring-[#d95424]/15'

export default function SignupPage() {
  const { t } = useLanguage()
  const formRef = useRef<HTMLFormElement>(null)
  const [selectedRole, setSelectedRole] = useState<StaffRole>('field_executive')
  const rolesQuery = useQuery({
    queryKey: ['staff-roles'],
    queryFn: fetchStaffRoles,
    staleTime: 60_000,
  })
  const roleOptions = rolesQuery.data ?? DEFAULT_ROLE_OPTIONS

  const signupMutation = useMutation({
    mutationFn: createFieldExecutiveAccount,
    onSuccess: () => {
      formRef.current?.reset()
      setSelectedRole('field_executive')
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    signupMutation.mutate({
      name: String(formData.get('name') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      password: String(formData.get('password') ?? ''),
      partyCode: String(formData.get('partyCode') ?? '').trim(),
      role: selectedRole,
    })
  }

  return (
    <main className="min-h-dvh bg-[#f8f7f5] px-4 py-8 text-[#282521] sm:px-6">
      <div className="mx-auto max-w-lg">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-[#6e6861] transition hover:bg-white hover:text-[#d95424]"
          >
            <ArrowLeft size={16} />
            {t('Back to Login')}
          </Link>
          <LanguageSwitcher />
        </div>

        <section className="overflow-hidden rounded-3xl border border-[#ebe7e1] bg-white shadow-sm">
          <div className="bg-gradient-to-br from-[#f27b32] via-[#ef6b2f] to-[#d95424] px-6 py-7 text-white sm:px-8">
            <h1 className="text-xl font-bold sm:text-2xl">
              {t('Create Field Executive Account')}
            </h1>
            <p className="mt-1 text-sm text-white/85">
              {t('Register with your assigned party code.')}
            </p>
          </div>

          <form ref={formRef} onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8">
            <div>
              <label htmlFor="name" className="text-sm font-semibold text-[#514a43]">
                {t('Name')}
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                className={fieldClassName}
              />
            </div>

            <div>
              <label htmlFor="phone" className="text-sm font-semibold text-[#514a43]">
                {t('Phone Number')}
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                title={t('Enter a 10-digit phone number.')}
                required
                className={fieldClassName}
              />
            </div>

            <div>
              <label htmlFor="email" className="text-sm font-semibold text-[#514a43]">
                {t('Email Address')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className={fieldClassName}
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-semibold text-[#514a43]">
                {t('Password')}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className={fieldClassName}
              />
            </div>

            <div>
              <label htmlFor="partyCode" className="text-sm font-semibold text-[#514a43]">
                {t('Party Code')}
              </label>
              <input
                id="partyCode"
                name="partyCode"
                type="text"
                autoComplete="off"
                required
                className={fieldClassName}
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-[#514a43]">
                {t('Role')}
              </label>
              <ThemedDropdown<StaffRole>
                label={t('Select Role')}
                value={selectedRole}
                options={roleOptions.map((item) => ({
                  value: item.role,
                  label: t(item.label),
                }))}
                onChange={setSelectedRole}
                containerClassName="mt-1.5 w-full"
                triggerClassName="h-11 w-full justify-between rounded-xl border-[#e7e2dc] bg-white px-3.5 text-sm font-medium text-[#282521]"
                menuClassName="w-full"
              />
            </div>

            {signupMutation.isSuccess && (
              <p
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
              >
                {t('Field executive signup succeeded.')}
              </p>
            )}

            {signupMutation.isError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              >
                {signupMutation.error.message}
              </p>
            )}

            <button
              type="submit"
              disabled={signupMutation.isPending}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#d95424] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#c34719] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95424] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {signupMutation.isPending ? t('Creating Account...') : t('Create Account')}
              {!signupMutation.isPending && <ArrowRight size={16} />}
            </button>

            <p className="text-center text-sm text-[#6e6861]">
              {t('Already have an account?')}{' '}
              <Link href="/login" className="font-semibold text-[#d95424] hover:underline">
                {t('Login')}
              </Link>
            </p>
          </form>
        </section>
      </div>
    </main>
  )
}
