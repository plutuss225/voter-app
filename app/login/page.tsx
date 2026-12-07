'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, UserRound } from 'lucide-react'
import { LanguageSwitcher, useLanguage } from '@/components/LanguageProvider'
import {
  fieldExecutiveTokenStorageKey,
  getBackendUrl,
  getUserRoleLabel,
  setStoredUserRole,
  type UserRole,
  voterTokenStorageKey,
} from '@/lib/api-client'
import { loginVoter } from '@/lib/voter-auth'

interface FieldExecutiveSignin {
  identifier: string
  email?: string
  phone?: string
  password: string
}

interface FieldExecutiveSigninResult {
  token: string
  role: UserRole
}

function getApiErrorMessage(payload: unknown): string | null {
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

function extractStaffRole(payload: Record<string, unknown>): unknown {
  if (typeof payload.role === 'string' && payload.role.trim()) {
    return payload.role
  }
  if (
    typeof payload.fieldExecutive === 'object' &&
    payload.fieldExecutive !== null &&
    'role' in payload.fieldExecutive
  ) {
    return payload.fieldExecutive.role
  }
  return 'field_executive'
}

async function signInFieldExecutive(
  credentials: FieldExecutiveSignin,
): Promise<FieldExecutiveSigninResult> {
  const response = await fetch(getBackendUrl('/field-executives/signin'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
  const responseText = await response.text()
  const responseBody = responseText
    ? response.headers.get('content-type')?.includes('json')
      ? JSON.parse(responseText)
      : responseText
    : null

  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? getApiErrorMessage(responseBody) ?? 'Invalid email or password. Please try again.'
        : getApiErrorMessage(responseBody) ??
            (typeof responseBody === 'string' && responseBody
              ? responseBody
              : `Sign-in failed with status ${response.status}.`),
    )
  }

  if (
    typeof responseBody !== 'object' ||
    responseBody === null ||
    !('token' in responseBody) ||
    typeof responseBody.token !== 'string' ||
    !responseBody.token
  ) {
    throw new Error('The sign-in service returned no authentication token.')
  }

  const rawRole = extractStaffRole(responseBody as Record<string, unknown>)
  const savedRole = setStoredUserRole(rawRole) ?? 'field_executive'
  if (savedRole === 'field_executive') {
    setStoredUserRole('field_executive')
  }
  window.localStorage.setItem(fieldExecutiveTokenStorageKey, responseBody.token)
  window.localStorage.removeItem(voterTokenStorageKey)

  return { token: responseBody.token, role: savedRole }
}

export default function LoginPage() {
  const router = useRouter()
  const [loginType, setLoginType] = useState<'field-executive' | 'voter'>('voter')
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState('')
  const { t } = useLanguage()
  const signinMutation = useMutation({ mutationFn: signInFieldExecutive })
  const voterSigninMutation = useMutation({ mutationFn: loginVoter })

  useEffect(() => {
    if (!signinMutation.isSuccess) return

    window.localStorage.removeItem(voterTokenStorageKey)
    const redirectTimeout = window.setTimeout(() => router.replace('/'), 700)
    return () => window.clearTimeout(redirectTimeout)
  }, [router, signinMutation.isSuccess])

  useEffect(() => {
    if (!voterSigninMutation.isSuccess) return

    window.localStorage.removeItem(fieldExecutiveTokenStorageKey)
    const redirectTimeout = window.setTimeout(() => router.replace('/voter'), 700)
    return () => window.clearTimeout(redirectTimeout)
  }, [router, voterSigninMutation.isSuccess])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loginType === 'voter') {
      const voterId = String(new FormData(event.currentTarget).get('voterId') ?? '').trim()
      if (!voterId) {
        setNotice('Enter your Voter ID')
        return
      }

      setNotice('')
      voterSigninMutation.mutate(voterId)
      return
    }

    const formData = new FormData(event.currentTarget)
    const identifier = String(formData.get('identifier') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const isEmail = identifier.includes('@')

    setNotice('')
    signinMutation.mutate({
      identifier,
      ...(isEmail ? { email: identifier } : { phone: identifier }),
      password,
    })
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[#fffdfb] text-[#111827] shadow-xl sm:rounded-[28px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[26dvh] min-h-[112px]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#ff8a00] via-[#ff7900] to-[#f35b00]" />
        <svg
          viewBox="0 0 430 190"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          <circle cx="92" cy="104" r="115" fill="none" stroke="white" strokeOpacity=".07" strokeWidth="22" />
          <circle cx="92" cy="104" r="85" fill="none" stroke="white" strokeOpacity=".06" strokeWidth="2" />
          <path
            d="M0 180C65 126 116 142 175 155c73 16 153 4 255-40v75H0z"
            fill="#fffdfb"
          />
        </svg>
        <div className="absolute left-5 right-5 top-1.5 flex items-center justify-between text-[10px] font-semibold text-white">
          <span>9:41</span>
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <svg viewBox="0 0 18 12" className="h-3 w-[18px]" fill="currentColor">
              <path d="M1 9.5h2v2H1zm4-2h2v4H5zm4-2h2v6H9zm4-2h2v8h-2z" />
            </svg>
            <svg viewBox="0 0 16 12" className="h-3 w-4" fill="currentColor">
              <path d="M8 1.2C5.4 1.2 3.1 2.2 1.4 4l6.6 7 6.6-7C12.9 2.2 10.6 1.2 8 1.2z" />
            </svg>
            <span className="relative h-[9px] w-[17px] rounded-[2px] border border-white">
              <span className="absolute inset-y-[1px] left-[1px] w-[11px] rounded-[1px] bg-white" />
              <span className="absolute -right-[3px] top-[2px] h-[3px] w-[2px] rounded-r-sm bg-white" />
            </span>
          </span>
        </div>

        <div className="absolute left-1/2 top-[11px] flex -translate-x-1/2 flex-col items-center text-center text-white">
          <svg viewBox="0 0 54 54" className="size-[48px]" fill="none" aria-hidden="true">
            <circle cx="27" cy="27" r="23" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="27" cy="27" r="19" stroke="currentColor" strokeWidth=".7" />
            <path d="M17 33h20M19 31V21h16v10M22 21v10m5-10v10m5-10v10M16 35h22M21 18l6-5 6 5H21z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M24 36v5h6v-5M27 8v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <p className="mt-0.5 text-[10px] font-bold leading-[1.15]">
            {t('Pimpri-Chinchwad')}
            <br />
            {t('Municipal Corporation')}
          </p>
        </div>
        <LanguageSwitcher className="absolute right-4 top-[84px] z-20 md:hidden" onOrange />
      </div>

      <section className="relative z-10 flex w-full flex-1 flex-col items-center px-7 pt-[26dvh]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[calc(26dvh-6px)] h-[10px] bg-[#fffdfb]"
        />
        <h1 className="max-w-[300px] text-center font-sans text-[15px] font-bold leading-[1.22] tracking-[-0.025em] text-[#172033]">
          {t('Ward-Wise Voter')}
          <br />
          {t('Information Management')}
          <br />
          {t('System')}
        </h1>

        <div className="mt-[clamp(20px,4.5dvh,38px)] w-full">
          <h2 className="font-sans text-[20px] font-bold leading-[1.15] tracking-[-0.025em] text-[#172033]">
            {t('Welcome Back!')}
          </h2>
          <p className="mt-0.5 text-[12px] text-[#6b7280]">{t('Please sign in to continue')}</p>
        </div>

        <div
          role="group"
          aria-label={t('Choose login type')}
          className="mt-3 grid w-full grid-cols-2 rounded-full bg-[#f0eff3] p-1"
        >
          {([
            ['voter', 'Voter'],
            ['field-executive', 'Field Executive'],
          ] as const).map(([type, label]) => (
            <button
              key={type}
              type="button"
              aria-pressed={loginType === type}
              onClick={() => {
                setLoginType(type)
                setNotice('')
                signinMutation.reset()
                setShowPassword(false)
              }}
              className={`min-h-9 rounded-full px-3 text-[13px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900] ${
                loginType === type
                  ? 'bg-white text-[#f4511e] shadow-sm'
                  : 'text-[#6b7280] hover:text-[#172033]'
              }`}
            >
              {t(label)}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-[clamp(4px,1dvh,8px)] w-full">
          {loginType === 'voter' ? (
            <>
              <label htmlFor="voter-id" className="sr-only">
                {t('Voter ID')}
              </label>
              <div className="relative">
                <UserRound
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280]"
                />
                <input
                  id="voter-id"
                  name="voterId"
                  type="text"
                  autoComplete="off"
                  required
                  placeholder={t('Enter your Voter ID')}
                  onChange={() => setNotice('')}
                  className="h-[clamp(32px,5.3dvh,44px)] w-full rounded-full border border-transparent bg-[#f0eff3] pl-10 pr-4 text-[12px] text-[#333] outline-none transition placeholder:text-[#656570] focus:border-[#ff7900] focus:ring-2 focus:ring-[#ff7900]/20"
                />
              </div>
            </>
          ) : (
            <>
              <label htmlFor="identifier" className="sr-only">
                {t('Phone Number / Email Address')}
              </label>
              <div className="relative">
                <UserRound
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280]"
                />
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder={t('Phone Number / Email Address')}
                  onChange={() => {
                    setNotice('')
                    signinMutation.reset()
                  }}
                  className="h-[clamp(32px,5.3dvh,44px)] w-full rounded-full border border-transparent bg-[#f0eff3] pl-10 pr-4 text-[12px] text-[#333] outline-none transition placeholder:text-[#656570] focus:border-[#ff7900] focus:ring-2 focus:ring-[#ff7900]/20"
                />
              </div>

              <label htmlFor="password" className="sr-only">
                {t('Password')}
              </label>
              <div className="relative mt-[clamp(5px,1.3dvh,10px)]">
                <LockKeyhole
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280]"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder={t('Password')}
                  onChange={() => {
                    setNotice('')
                    signinMutation.reset()
                  }}
                  className="h-[clamp(32px,5.3dvh,44px)] w-full rounded-full border border-transparent bg-[#f0eff3] pl-10 pr-11 text-[12px] text-[#333] outline-none transition placeholder:text-[#656570] focus:border-[#ff7900] focus:ring-2 focus:ring-[#ff7900]/20"
                />
                <button
                  type="button"
                  aria-label={showPassword ? t('Hide password') : t('Show password')}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-[#6b7280] transition hover:text-[#ff7900] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div className="mt-[clamp(10px,2.2dvh,18px)] flex items-center justify-between text-[10px]">
                <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[#222]">
                  <input
                    type="checkbox"
                    name="remember"
                    className="size-3 accent-[#ff7900]"
                  />
                  {t('Remember Me')}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    signinMutation.reset()
                    setNotice('Password reset is not available in this frontend-only demo.')
                  }}
                  className="font-semibold text-[#f4511e] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900]"
                >
                  {t('Forgot Password?')}
                </button>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={signinMutation.isPending || voterSigninMutation.isPending}
            className="mt-[clamp(12px,3.2dvh,26px)] flex h-[clamp(30px,5.5dvh,44px)] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff7900] to-[#f45b00] text-[13px] font-bold text-white shadow-[0_4px_10px_rgba(244,91,0,0.22)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff7900] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signinMutation.isPending || voterSigninMutation.isPending ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                <span>{t('Logging in...')}</span>
              </>
            ) : (
              <>
                <span>{t('Login')}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </>
            )}
          </button>

          {loginType === 'field-executive' && signinMutation.isSuccess && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs text-emerald-800"
            >
              {t('Login successful')} ({t(getUserRoleLabel(signinMutation.data.role))}).{' '}
              {t('Redirecting...')}
            </p>
          )}

          {loginType === 'field-executive' && signinMutation.isError && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-800"
            >
              {signinMutation.error.message}
            </p>
          )}

          {notice && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 rounded-xl border border-[#f4d2b8] bg-[#fff8f1] px-3 py-2 text-center text-xs text-[#8a451b]"
            >
              {t(notice)}
            </p>
          )}
        </form>
        <p className="mt-4 text-center text-[11px] text-[#6b7280]">
          {loginType === 'field-executive' ? (
            <>
              {t('Need a Field Executive account?')}{' '}
              <Link
                href="/signup"
                className="font-semibold text-[#f4511e] hover:underline"
              >
                {t('Sign up')}
              </Link>
            </>
          ) : (
            t('Voter home is a preview; Voter ID verification is not connected yet.')
          )}
        </p>
      </section>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-0 aspect-[880/315] w-full bg-no-repeat"
        style={{
          backgroundImage: "url('/login-footer.png')",
          backgroundSize: '100% 100%',
        }}
      />
    </main>
  )
}
