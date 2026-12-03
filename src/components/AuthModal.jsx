import { useState } from 'react'
import { X, Lock, Mail, User, Sparkles, Loader2, Cloud } from 'lucide-react'
import { apiDemoLogin, apiLogin, apiRegister } from '../utils/api'
import { useI18n } from '../i18n'

export default function AuthModal({ open, onClose, onAuthSuccess, currentProjectSnapshot }) {
  const { t } = useI18n()
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const result =
        mode === 'register'
          ? await apiRegister({
              fullName,
              email,
              password,
              initialProject: currentProjectSnapshot,
            })
          : await apiLogin({ email, password })

      onAuthSuccess(result)
      onClose()
    } catch (err) {
      setError(err.message || t.auth.connectError)
    } finally {
      setBusy(false)
    }
  }

  const handleDemo = async () => {
    setError('')
    setBusy(true)
    try {
      const result = await apiDemoLogin()
      onAuthSuccess(result)
      onClose()
    } catch (err) {
      setError(err.message || t.auth.connectError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081529]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.auth.dialogLabel}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0F2342] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9468]">
              <Cloud className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{t.auth.title}</h2>
              <p className="text-[11px] text-[#94A3B8]">{t.auth.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label={t.auth.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 grid grid-cols-2 rounded-xl bg-[#F1F5F9] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`rounded-lg py-2 transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0F2342] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              {t.auth.tabLogin}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`rounded-lg py-2 transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#0F2342] shadow-xs' : 'text-[#64748B]'
              }`}
            >
              {t.auth.tabRegister}
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#334155]">{t.auth.fullName}</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.auth.fullNamePlaceholder}
                    className="w-full rounded-xl border border-[#DCE3EE] py-2 pl-9 pr-3 text-sm text-[#0F2342] outline-none focus:border-[#0D9468] focus:ring-4 focus:ring-[#0D9468]/15"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#334155]">{t.auth.email}</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.uz"
                  className="w-full rounded-xl border border-[#DCE3EE] py-2 pl-9 pr-3 text-sm text-[#0F2342] outline-none focus:border-[#0D9468] focus:ring-4 focus:ring-[#0D9468]/15"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#334155]">{t.auth.password}</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="w-full rounded-xl border border-[#DCE3EE] py-2 pl-9 pr-3 text-sm text-[#0F2342] outline-none focus:border-[#0D9468] focus:ring-4 focus:ring-[#0D9468]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2342] py-2.5 text-sm font-bold text-white transition hover:bg-[#17345E] disabled:opacity-60 cursor-pointer"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'register' ? t.auth.submitRegister : t.auth.submitLogin}</span>
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-[#94A3B8]">
            <div className="h-px flex-1 bg-[#E2E8F0]" />
            <span>{t.auth.orDemo}</span>
            <div className="h-px flex-1 bg-[#E2E8F0]" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] py-2.5 text-xs font-bold text-[#065F46] transition hover:bg-[#D1FAE5] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t.auth.demoBtn}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
