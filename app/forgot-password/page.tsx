
'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import {
  ArrowLeft,
  Mail,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  KeyRound,
} from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const supabase = createClient()

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
    })

    if (error) {
      setError(error.message)
    } else {
      setSent(true)
      setMessage('Password reset link sent! Check your email.')
    }

    setLoading(false)
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080808] px-4 py-10 sm:px-6">

      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-red-600/[0.08] blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-red-900/[0.10] blur-3xl" />
        <div className="absolute left-1/2 top-1/3 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-red-500/[0.035] blur-3xl" />
      </div>

      {/* Subtle grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
        }}
      />

      <div className="relative w-full max-w-md">

        {/* Back link */}
        <Link
          href="/login"
          className="group mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-red-400"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to Login
        </Link>

        {/* Main card */}
        <div className="overflow-hidden rounded-3xl border border-white/[0.09] bg-[#111111]/95 shadow-2xl shadow-black/50 backdrop-blur-xl">

          {/* Brand accent */}
          <div className="h-1 bg-gradient-to-r from-red-900 via-red-600 to-red-400" />

          <div className="p-7 sm:p-9">

            {/* Brand */}
            <div className="mb-8 text-center">

              <div className="relative mx-auto mb-6 inline-flex">
                <div className="absolute inset-0 rounded-3xl bg-red-600/20 blur-2xl" />

                <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-[#191919] shadow-xl">
                  <img
                    src="/player-fynder-logo.png"
                    alt="KIPIXI Logo"
                    className="h-14 w-14 object-contain"
                  />
                </div>
              </div>

              <div className="mb-3 flex items-center justify-center gap-2">
                <span className="h-px w-8 bg-red-500/50" />

                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-400">
                  Account Recovery
                </span>

                <span className="h-px w-8 bg-red-500/50" />
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                Forgot{' '}
                <span className="bg-gradient-to-r from-red-400 via-red-500 to-red-600 bg-clip-text text-transparent">
                  Password?
                </span>
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-400">
                No worries. Enter your email address and we'll send you
                a secure link to reset your password.
              </p>
            </div>

            {/* Success message */}
            {message && (
              <div className="mb-5 rounded-2xl border border-green-500/20 bg-green-500/[0.07] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-green-500/20 bg-green-500/10">
                    <CheckCircle className="h-5 w-5 text-green-400" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-green-300">
                      Reset link sent
                    </p>

                    <p className="mt-1 text-sm leading-5 text-green-400/70">
                      {message}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Error message */}
            {error && (
              <div className="mb-5 rounded-2xl border border-red-500/20 bg-red-500/[0.07] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
                    <AlertCircle className="h-5 w-5 text-red-400" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-red-300">
                      Unable to send reset link
                    </p>

                    <p className="mt-1 text-sm leading-5 text-red-400/70">
                      {error}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!sent ? (
              <form
                onSubmit={handleResetPassword}
                className="space-y-5"
              >

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-gray-300"
                  >
                    Email Address
                  </label>

                  <div className="group relative">
                    <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-600 transition-colors group-focus-within:text-red-400" />

                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.09] bg-white/[0.035] py-3.5 pl-12 pr-4 text-white outline-none placeholder:text-gray-600 transition-all focus:border-red-500/50 focus:bg-white/[0.05] focus:ring-4 focus:ring-red-500/[0.08]"
                      placeholder="your@email.com"
                      required
                    />
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-red-700 to-red-600 py-3.5 font-bold text-white shadow-lg shadow-red-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:from-red-600 hover:to-red-500 hover:shadow-xl hover:shadow-red-950/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="relative flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                        Sending...
                      </>
                    ) : (
                      <>
                        Send Reset Link
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </span>
                </button>
              </form>
            ) : (

              /* Success state */
              <div className="text-center">

                <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
                  <div className="absolute inset-0 rounded-2xl bg-green-500/10 blur-xl" />

                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-green-500/20 bg-green-500/[0.08]">
                    <Mail className="h-7 w-7 text-green-400" />
                  </div>
                </div>

                <h2 className="text-lg font-bold text-white">
                  Check your inbox
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  We've sent a password reset link to
                </p>

                <p className="mt-1 break-all text-sm font-semibold text-red-400">
                  {email}
                </p>

                <Link
                  href="/login"
                  className="group mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-3 text-sm font-semibold text-white transition hover:border-red-500/30 hover:bg-white/[0.08]"
                >
                  Return to Login
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            )}

            {/* Security note */}
            <div className="mt-7 border-t border-white/[0.06] pt-6">
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                <ShieldCheck className="h-4 w-4 text-red-500" />
                <span>Your account security is important to us</span>
              </div>
            </div>

            {/* Login */}
            <div className="mt-5 text-center">
              <p className="text-sm text-gray-500">
                Remember your password?{' '}
                <Link
                  href="/login"
                  className="font-semibold text-red-400 transition-colors hover:text-red-300 hover:underline"
                >
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 text-xs text-gray-500">
            <KeyRound className="h-3.5 w-3.5 text-red-500" />
            <span>Secure account recovery</span>
          </div>

          <p className="mt-2 text-xs text-gray-600">
            © KIPIXI. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
