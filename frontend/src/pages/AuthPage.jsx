import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LoaderCircle, LockKeyhole, Mail, UserRound, Zap } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const { user, isLoading: checkingSession, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (user) navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
  }, [user, navigate, location.state])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      if (isSignup) {
        await register(fullName, email, password)
      } else {
        await login(email, password)
      }
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Unable to authenticate. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12"
      style={{ background: '#0A0F1E', color: '#F1F5F9', fontFamily: 'var(--font-sans)' }}>
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-8">
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <section className="rounded-2xl border p-7 sm:p-9"
          style={{ background: '#111827', borderColor: '#1E293B', boxShadow: '0 24px 70px rgba(0,0,0,0.35)' }}>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Zap size={19} className="text-white" />
            </div>
            <div>
              <p className="text-white font-bold" style={{ fontFamily: 'var(--font-display)' }}>FinSight AI</p>
              <p className="text-xs text-slate-500">Financial intelligence workspace</p>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'var(--font-display)' }}>
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-sm text-slate-400 mb-7">
            {isSignup ? 'Start turning your financial data into clear decisions.' : 'Sign in to continue to your workspace.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isSignup && (
              <label className="block">
                <span className="text-sm font-medium text-slate-300">Full name</span>
                <span className="relative block mt-2">
                  <UserRound size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    className="input pl-11"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    maxLength={120}
                    required
                  />
                </span>
              </label>
            )}

            <label className="block">
              <span className="text-sm font-medium text-slate-300">Email address</span>
              <span className="relative block mt-2">
                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  className="input pl-11"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  required
                />
              </span>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-300">Password</span>
              <span className="relative block mt-2">
                <LockKeyhole size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  className="input pl-11"
                  type="password"
                  name="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={isSignup ? 8 : 1}
                  maxLength={128}
                  required
                />
              </span>
            </label>

            {error && (
              <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary w-full py-3" disabled={isSubmitting || checkingSession}>
              {isSubmitting ? <LoaderCircle size={17} className="animate-spin" /> : null}
              {isSignup ? 'Create account' : 'Sign in'}
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-7">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link
              to={isSignup ? '/login' : '/signup'}
              className="font-semibold text-blue-400 hover:text-blue-300"
            >
              {isSignup ? 'Sign in' : 'Create one'}
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
