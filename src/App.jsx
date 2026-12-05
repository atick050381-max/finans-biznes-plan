import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard,
  TrendingUp,
  Scale,
  CreditCard,
  RotateCcw,
  Trash2,
  Database,
  Landmark,
  Cloud,
  CloudOff,
  FolderKanban,
  LogOut,
  RefreshCw,
  Check,
  Loader2,
  BookmarkPlus,
  Gavel,
  Phone,
  Clock,
} from 'lucide-react'
import DashboardTab from './components/DashboardTab'
import BusinessPlanTab from './components/BusinessPlanTab'
import BalanceSheetTab from './components/BalanceSheetTab'
import CreditCalculatorTab from './components/CreditCalculatorTab'
import NewsHubTab from './components/NewsHubTab'
import NewsTicker from './components/NewsTicker'
import AuthModal from './components/AuthModal'
import ProjectsModal from './components/ProjectsModal'
import LanguageSwitcher from './components/LanguageSwitcher'
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF } from './data/businessHubData'
import { useI18n } from './i18n'
import {
  calculateBalanceSheet,
  calculateBusinessPlan,
  calculateLoanSchedule,
} from './utils/finance'
import {
  EMPTY_DATA,
  convertStateCurrency,
  getDemoDataForCurrency,
  loadSavedState,
  saveState,
} from './utils/storage'
import {
  apiCreateProject,
  apiCreateSnapshot,
  apiDeleteProject,
  apiDeleteSnapshot,
  apiGetBankRates,
  apiGetProject,
  apiHealth,
  apiListProjects,
  apiMe,
  apiRestoreSnapshot,
  apiUpdateProject,
  getAuthToken,
  setAuthToken,
} from './utils/api'

const INITIAL_BANK_RATES = [
  { code: 'USD', nominal: 1, rate: 12850, diff: 0, date: '' },
  { code: 'EUR', nominal: 1, rate: 13100, diff: 0, date: '' },
  { code: 'RUB', nominal: 1, rate: 145, diff: 0, date: '' },
  { code: 'KZT', nominal: 1, rate: 26.5, diff: 0, date: '' },
  { code: 'JPY', nominal: 1, rate: 75, diff: 0, date: '' },
]

const ACTIVE_PROJECT_KEY = 'finans_active_project_id_v1'

function getSavedActiveProjectId() {
  try {
    const val = Number(localStorage.getItem(ACTIVE_PROJECT_KEY))
    return Number.isInteger(val) && val > 0 ? val : null
  } catch {
    return null
  }
}

function saveActiveProjectId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_PROJECT_KEY, String(id))
    else localStorage.removeItem(ACTIVE_PROJECT_KEY)
  } catch {
    // ignore storage error
  }
}

function formatStripRate(val) {
  const num = Number(val)
  if (!Number.isFinite(num)) return '—'
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

const TAB_DEFS = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'business', icon: TrendingUp },
  { id: 'balance', icon: Scale },
  { id: 'loan', icon: CreditCard },
  { id: 'news', icon: Gavel },
]

export default function App() {
  const { t, locale } = useI18n()
  const [state, setState] = useState(() => loadSavedState())
  const [currencySnapshot, setCurrencySnapshot] = useState(null)
  const [notice, setNotice] = useState(null)

  // Backend & Cloud State
  const [apiOnline, setApiOnline] = useState(false)
  const [dbProvider, setDbProvider] = useState('sqlite')
  const [bankRates, setBankRates] = useState(INITIAL_BANK_RATES)
  const [ratesDate, setRatesDate] = useState('')
  const [rateSource, setRateSource] = useState('default')
  const [rateRefreshing, setRateRefreshing] = useState(false)
  const [user, setUser] = useState(null)
  const [projects, setProjects] = useState([])
  const [activeProjectId, setActiveProjectId] = useState(null)
  const [snapshots, setSnapshots] = useState([])
  const [syncStatus, setSyncStatus] = useState('local')
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [projectsModalOpen, setProjectsModalOpen] = useState(false)
  const [cloudBusy, setCloudBusy] = useState(false)

  const skipNextCloudSyncRef = useRef(false)
  const saveTimerRef = useRef(null)

  const showNotice = useCallback((text) => {
    setNotice(text)
    window.clearTimeout(window.__finNoticeTimer)
    window.__finNoticeTimer = window.setTimeout(() => setNotice(null), 2800)
  }, [])

  useEffect(() => {
    saveState(state)
  }, [state])

  const hydrateFromProject = useCallback((project, projectSnapshots = []) => {
    skipNextCloudSyncRef.current = true
    setCurrencySnapshot(null)
    setActiveProjectId(project.id)
    saveActiveProjectId(project.id)
    setSnapshots(projectSnapshots)
    setState((prev) => ({
      ...prev,
      companyName: project.name,
      currency: project.currency,
      exchangeRate: project.exchangeRate || prev.exchangeRate,
      businessPlan: project.businessPlan,
      balanceSheet: project.balanceSheet,
      loan: project.loan,
    }))
    setSyncStatus('saved')
  }, [])

  const loadUserProjects = useCallback(
    async (preferredProjectId = null) => {
      const { projects: list } = await apiListProjects()
      setProjects(list)
      if (list.length > 0) {
        const savedId = preferredProjectId || getSavedActiveProjectId()
        const target = list.find((p) => p.id === savedId) || list[0]
        const details = await apiGetProject(target.id)
        hydrateFromProject(details.project, details.snapshots || [])
      }
    },
    [hydrateFromProject],
  )

  useEffect(() => {
    let cancelled = false

    async function bootstrapBackend() {
      try {
        const health = await apiHealth()
        if (cancelled) return
        setApiOnline(true)
        if (health?.database) setDbProvider(health.database)

        try {
          const ratesInfo = await apiGetBankRates(false)
          if (!cancelled && Array.isArray(ratesInfo?.rates) && ratesInfo.rates.length > 0) {
            setBankRates(ratesInfo.rates)
            setRatesDate(ratesInfo.date || '')
            setRateSource(ratesInfo.source || 'default')
            const usd = ratesInfo.rates.find((r) => r.code === 'USD')
            if (usd?.rate) {
              setState((prev) => ({ ...prev, exchangeRate: Math.round(usd.rate) }))
            }
          }
        } catch {
          // Keep default rates
        }

        if (getAuthToken()) {
          try {
            const { user: currentUser } = await apiMe()
            if (cancelled) return
            setUser(currentUser)
            await loadUserProjects()
          } catch {
            setAuthToken(null)
          }
        }
      } catch {
        if (!cancelled) setApiOnline(false)
      }
    }

    bootstrapBackend()
    return () => {
      cancelled = true
    }
  }, [loadUserProjects])

  useEffect(() => {
    if (!user || !activeProjectId || !apiOnline) return

    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false
      return
    }

    setSyncStatus('saving')
    window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const { project } = await apiUpdateProject(activeProjectId, {
          name: state.companyName,
          currency: state.currency,
          exchangeRate: state.exchangeRate,
          businessPlan: state.businessPlan,
          balanceSheet: state.balanceSheet,
          loan: state.loan,
        })
        setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)))
        setSyncStatus('saved')
      } catch {
        setSyncStatus('error')
      }
    }, 650)

    return () => window.clearTimeout(saveTimerRef.current)
  }, [
    user,
    activeProjectId,
    apiOnline,
    state.companyName,
    state.currency,
    state.exchangeRate,
    state.businessPlan,
    state.balanceSheet,
    state.loan,
  ])

  const bpCalc = useMemo(() => calculateBusinessPlan(state.businessPlan, locale), [state.businessPlan, locale])
  const bsCalc = useMemo(() => calculateBalanceSheet(state.balanceSheet, locale), [state.balanceSheet, locale])
  const loanCalc = useMemo(() => calculateLoanSchedule(state.loan), [state.loan])

  const handleAuthSuccess = async ({ token, user: signedInUser }) => {
    setAuthToken(token)
    setUser(signedInUser)
    setCloudBusy(true)
    try {
      await loadUserProjects()
      showNotice(t.notices.welcome(signedInUser.fullName))
    } finally {
      setCloudBusy(false)
    }
  }

  const handleLogout = () => {
    setAuthToken(null)
    saveActiveProjectId(null)
    setUser(null)
    setProjects([])
    setActiveProjectId(null)
    setSnapshots([])
    setSyncStatus('local')
    showNotice(t.notices.loggedOut)
  }

  const handleSelectProject = async (projectId) => {
    setCloudBusy(true)
    try {
      const details = await apiGetProject(projectId)
      hydrateFromProject(details.project, details.snapshots || [])
      setProjectsModalOpen(false)
      showNotice(t.notices.projectOpened(details.project.name))
    } catch (err) {
      showNotice(err.message)
    } finally {
      setCloudBusy(false)
    }
  }

  const handleCreateProject = async (name) => {
    setCloudBusy(true)
    try {
      const { project } = await apiCreateProject({
        name,
        currency: state.currency,
        exchangeRate: state.exchangeRate,
        businessPlan: state.businessPlan,
        balanceSheet: state.balanceSheet,
        loan: state.loan,
      })
      setProjects((prev) => [project, ...prev])
      hydrateFromProject(project, [])
      showNotice(t.notices.projectCreated(project.name))
    } catch (err) {
      showNotice(err.message)
    } finally {
      setCloudBusy(false)
    }
  }

  const handleDeleteProject = async (projectId) => {
    setCloudBusy(true)
    try {
      await apiDeleteProject(projectId)
      const remaining = projects.filter((p) => p.id !== projectId)
      setProjects(remaining)
      if (projectId === activeProjectId && remaining.length > 0) {
        const details = await apiGetProject(remaining[0].id)
        hydrateFromProject(details.project, details.snapshots || [])
      }
      showNotice(t.notices.projectDeleted)
    } catch (err) {
      showNotice(err.message)
    } finally {
      setCloudBusy(false)
    }
  }

  const handleSaveSnapshot = async (label = '') => {
    if (!activeProjectId) return
    setCloudBusy(true)
    try {
      await apiUpdateProject(activeProjectId, {
        name: state.companyName,
        currency: state.currency,
        exchangeRate: state.exchangeRate,
        businessPlan: state.businessPlan,
        balanceSheet: state.balanceSheet,
        loan: state.loan,
      })
      const { snapshot } = await apiCreateSnapshot(activeProjectId, label)
      setSnapshots((prev) => [snapshot, ...prev])
      setSyncStatus('saved')
      showNotice(t.notices.snapshotSaved(snapshot.label))
    } catch (err) {
      showNotice(err.message)
    } finally {
      setCloudBusy(false)
    }
  }

  const handleRestoreSnapshot = async (snapshotId) => {
    if (!activeProjectId) return
    setCloudBusy(true)
    try {
      const { project } = await apiRestoreSnapshot(activeProjectId, snapshotId)
      setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)))
      hydrateFromProject(project, snapshots)
      showNotice(t.notices.snapshotRestored)
    } catch (err) {
      showNotice(err.message)
    } finally {
      setCloudBusy(false)
    }
  }

  const handleDeleteSnapshot = async (snapshotId) => {
    if (!activeProjectId) return
    setCloudBusy(true)
    try {
      await apiDeleteSnapshot(activeProjectId, snapshotId)
      setSnapshots((prev) => prev.filter((s) => s.id !== snapshotId))
      showNotice(t.notices.snapshotDeleted)
    } catch (err) {
      showNotice(err.message)
    } finally {
      setCloudBusy(false)
    }
  }

  const handleRefreshRate = async () => {
    if (rateRefreshing || !apiOnline) return
    setRateRefreshing(true)
    try {
      const info = await apiGetBankRates(true)
      if (Array.isArray(info?.rates) && info.rates.length > 0) {
        setBankRates(info.rates)
        setRatesDate(info.date || '')
        setRateSource(info.source || 'default')
        const usd = info.rates.find((r) => r.code === 'USD')
        if (usd?.rate) {
          const roundedUsd = Math.round(usd.rate)
          setState((prev) => ({ ...prev, exchangeRate: roundedUsd }))
          showNotice(t.notices.rateUpdated(roundedUsd.toLocaleString('ru-RU')))
        }
      }
    } catch {
      showNotice(t.notices.rateError)
    } finally {
      setRateRefreshing(false)
    }
  }

  const handleCurrencyChange = (targetCurrency) => {
    if (targetCurrency === state.currency) return
    if (currencySnapshot && currencySnapshot.currency === targetCurrency) {
      setState((prev) => ({
        ...prev,
        currency: targetCurrency,
        businessPlan: structuredClone(currencySnapshot.businessPlan),
        balanceSheet: structuredClone(currencySnapshot.balanceSheet),
        loan: structuredClone(currencySnapshot.loan),
      }))
      setCurrencySnapshot(null)
    } else {
      setCurrencySnapshot({
        currency: state.currency,
        businessPlan: structuredClone(state.businessPlan),
        balanceSheet: structuredClone(state.balanceSheet),
        loan: structuredClone(state.loan),
      })
      setState((prev) => convertStateCurrency(prev, targetCurrency))
    }
    const rateStr = state.exchangeRate.toLocaleString('ru-RU')
    showNotice(
      targetCurrency === 'USD' ? t.notices.currencyChangedUsd(rateStr) : t.notices.currencyChangedUzs(rateStr),
    )
  }

  const handleClearAll = () => {
    setCurrencySnapshot(null)
    setState((prev) => ({
      ...prev,
      ...structuredClone(EMPTY_DATA),
    }))
    showNotice(t.notices.cleared)
  }

  const handleLoadDemo = () => {
    setCurrencySnapshot(null)
    setState((prev) => ({
      ...prev,
      ...getDemoDataForCurrency(prev.currency, prev.exchangeRate),
    }))
    showNotice(t.notices.demoLoaded)
  }

  const exportPayload = useMemo(
    () => ({
      bpCalc,
      bsCalc,
      loanCalc,
      currency: state.currency,
      companyName: state.companyName,
      locale,
    }),
    [bpCalc, bsCalc, loanCalc, state.currency, state.companyName, locale],
  )

  const dbLabel =
    dbProvider === 'postgresql' ? 'PostgreSQL' : dbProvider === 'turso' ? 'Turso' : 'SQLite'

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FB] text-[#191C1E]">
      {/* Stitch Row 1: Ink-Navy Live Currency Ticker (#001028) */}
      <div className="bg-[#001028] text-white border-b border-[#0F2544]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 overflow-x-auto no-scrollbar sm:px-6">
          <div className="flex items-center gap-5 shrink-0">
            <div className="flex items-center gap-2">
              <span
                role="status"
                aria-label="Live rate"
                className="inline-block h-2 w-2 rounded-full bg-[#006C4A] ring-2 ring-[#68DBA9]/40"
              />
              <span className="text-xs font-semibold text-[#D6E3FF]">CBU.UZ:</span>
            </div>

            {bankRates.map((r) => {
              const diff = Number(r.diff) || 0
              return (
                <div key={r.code} className="flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-white">{r.code}</span>
                  <span className="font-mono text-[13px] font-medium text-white tabular-nums">
                    {formatStripRate(r.rate)}
                  </span>
                  {diff !== 0 && (
                    <span
                      className={`font-mono text-[12px] font-medium tabular-nums ${
                        diff > 0 ? 'text-[#68DBA9]' : 'text-[#FFB4AB]'
                      }`}
                    >
                      {diff > 0 ? '+' : ''}
                      {diff.toFixed(2)}
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          <div className="hidden md:flex items-center gap-1.5 shrink-0 text-[#D6E3FF]">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono text-[12px] tabular-nums">
              {ratesDate || new Date().toLocaleDateString('ru-RU')}
            </span>
          </div>
        </div>
      </div>

      {/* Stitch Row 2 & 3: Portal Header (#0F2544) + Crisp White Underline Tabs */}
      <header className="sticky top-0 z-30 shadow-[0_1px_2px_rgba(0,16,40,0.06)]">
        <div className="bg-[#0F2544] text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            {/* Brand Identity */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#006C4A] text-white">
                <Landmark className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] font-bold tracking-tight text-white leading-tight sm:text-[18px]">
                  {t.appTitle}
                </h1>
                <p className="truncate text-[12px] text-[#D6E3FF] hidden sm:block">
                  Qaraqalpaqstan FinHub · {t.appSubtitle}
                </p>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <LanguageSwitcher />

              {/* Currency Switcher */}
              <div
                className="inline-flex items-center rounded-lg border border-white/15 bg-[#001028]/45 p-0.5 text-xs font-semibold"
                title={`1 USD = ${state.exchangeRate.toLocaleString('ru-RU')} UZS`}
              >
                <button
                  type="button"
                  onClick={() => handleCurrencyChange('UZS')}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 transition duration-150 cursor-pointer ${
                    state.currency === 'UZS'
                      ? 'bg-[#006C4A] text-white'
                      : 'text-[#D6E3FF] hover:text-white'
                  }`}
                >
                  {t.currencyUzsLabel}
                </button>
                <button
                  type="button"
                  onClick={() => handleCurrencyChange('USD')}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 transition duration-150 cursor-pointer ${
                    state.currency === 'USD'
                      ? 'bg-[#006C4A] text-white'
                      : 'text-[#D6E3FF] hover:text-white'
                  }`}
                >
                  {t.currencyUsdLabel}
                </button>
              </div>

              {/* Auth / Cloud Projects */}
              {user ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProjectsModalOpen(true)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#68DBA9]/35 bg-[#005049]/50 px-3 py-2 text-xs font-semibold text-[#BEFFDC] transition duration-150 hover:bg-[#006C4A] hover:text-white cursor-pointer"
                    title={t.projectsBtnTitle}
                  >
                    <FolderKanban className="h-3.5 w-3.5" />
                    <span>
                      {t.projectsBtn} ({projects.length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center rounded-lg border border-white/15 bg-white/8 p-2 text-[#D6E3FF] transition duration-150 hover:bg-white/15 hover:text-white cursor-pointer"
                    title={`${user.fullName} — ${t.logoutTitle}`}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-[#D6E3FF] transition duration-150 hover:bg-white/20 hover:text-white cursor-pointer"
                  title={t.loginServerTitle}
                >
                  <Cloud className="h-3.5 w-3.5 text-[#68DBA9]" />
                  <span>{t.loginServer}</span>
                </button>
              )}

              {/* Demo & Clear */}
              <button
                type="button"
                onClick={handleLoadDemo}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/8 px-2.5 py-2 text-xs font-semibold text-[#D6E3FF] transition duration-150 hover:bg-white/15 hover:text-white cursor-pointer"
                title={t.demoBtnTitle}
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#68DBA9]" />
                <span className="hidden xl:inline">{t.demoBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#FFB4AB]/35 bg-[#BA1A1A]/20 px-2.5 py-2 text-xs font-semibold text-[#FFDAD6] transition duration-150 hover:bg-[#BA1A1A] hover:text-white cursor-pointer"
                title={t.clearBtnTitle}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.clearBtn}</span>
              </button>

              {/* Signature Stitch Emerald Phone CTA */}
              <a
                href={CONTACT_PHONE_HREF}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#006C4A] px-3.5 py-2 text-xs font-semibold text-white transition duration-150 hover:bg-[#005049]"
                title={CONTACT_PHONE_DISPLAY}
              >
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline font-mono text-[13px] tabular-nums">
                  {CONTACT_PHONE_DISPLAY}
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Stitch White Underline Navigation Tabs */}
        <nav
          aria-label={t.navAria}
          className="bg-white border-b border-[#C4C6CF]"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div role="tablist" className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {TAB_DEFS.map((tab) => {
                const Icon = tab.icon
                const active = state.activeTab === tab.id
                const tabCopy = t.tabs[tab.id]
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setState((prev) => ({ ...prev, activeTab: tab.id }))}
                    className={`shrink-0 inline-flex items-center gap-2 px-4 py-3.5 border-b-2 text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer sm:text-[14px] ${
                      active
                        ? 'border-[#0F2544] text-[#0F2544]'
                        : 'border-transparent text-[#44474E] hover:text-[#191C1E]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-[#006C4A]' : 'text-[#74777E]'}`}
                    />
                    <span className="hidden sm:inline">{tabCopy.label}</span>
                    <span className="sm:hidden">{tabCopy.short}</span>
                    {tab.id === 'balance' && !bsCalc.isEmpty && !bsCalc.isBalanced && (
                      <span
                        className="h-2 w-2 rounded-full bg-[#BA1A1A]"
                        title={t.unbalancedDotTitle}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </nav>
      </header>

      {/* Running News Ticker (Бегущая строка) */}
      <NewsTicker onOpenNews={() => setState((prev) => ({ ...prev, activeTab: 'news' }))} />

      {/* Active Cloud Project Strip (when signed in) */}
      {user && (
        <div className="border-b border-[#C4C6CF]/70 bg-[#F2F4F6]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-[#0F2544] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {t.activeProjectBadge}
              </span>
              <input
                type="text"
                value={state.companyName}
                onChange={(e) => setState((prev) => ({ ...prev, companyName: e.target.value }))}
                aria-label={t.projectNameAria}
                className="w-56 rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-[#0F2544] transition hover:border-[#C4C6CF] focus:border-[#006C4A] focus:bg-white focus:outline-none sm:w-72"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSaveSnapshot()}
                disabled={cloudBusy}
                className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6CF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F2544] transition hover:bg-[#ECEEF0] cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-[#006C4A]" />
                <span>{t.saveSnapshotBtn}</span>
              </button>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                {syncStatus === 'saving' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#006C4A]" />
                    <span className="text-[#44474E]">{t.syncSaving}</span>
                  </>
                ) : syncStatus === 'saved' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#006C4A]" />
                    <span className="text-[#006C4A]">{t.syncSaved}</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <>
                    <CloudOff className="h-3.5 w-3.5 text-[#BA1A1A]" />
                    <span className="text-[#BA1A1A]">{t.syncError}</span>
                  </>
                ) : null}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {state.activeTab === 'dashboard' && (
          <DashboardTab
            bpCalc={bpCalc}
            bsCalc={bsCalc}
            loanCalc={loanCalc}
            currency={state.currency}
            onNavigate={(tabId) => setState((prev) => ({ ...prev, activeTab: tabId }))}
            exportPayload={exportPayload}
            bankRates={bankRates}
            ratesDate={ratesDate}
            ratesSource={rateSource}
            rateRefreshing={rateRefreshing}
            canRefreshRates={apiOnline}
            onRefreshRates={handleRefreshRate}
          />
        )}

        {state.activeTab === 'business' && (
          <BusinessPlanTab
            data={state.businessPlan}
            calc={bpCalc}
            currency={state.currency}
            onChange={(businessPlan) => {
              setCurrencySnapshot(null)
              setState((prev) => ({ ...prev, businessPlan }))
            }}
            exportPayload={exportPayload}
          />
        )}

        {state.activeTab === 'balance' && (
          <BalanceSheetTab
            data={state.balanceSheet}
            calc={bsCalc}
            currency={state.currency}
            onChange={(balanceSheet) => {
              setCurrencySnapshot(null)
              setState((prev) => ({ ...prev, balanceSheet }))
            }}
            exportPayload={exportPayload}
          />
        )}

        {state.activeTab === 'loan' && (
          <CreditCalculatorTab
            data={state.loan}
            calc={loanCalc}
            currency={state.currency}
            onChange={(loan) => {
              setCurrencySnapshot(null)
              setState((prev) => ({ ...prev, loan }))
            }}
            exportPayload={exportPayload}
          />
        )}

        {state.activeTab === 'news' && <NewsHubTab />}
      </main>

      {/* Stitch Clean Footer */}
      <footer className="mt-8 border-t border-[#C4C6CF] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-[#44474E] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[#0F2544]">© 2026 Qaraqalpaqstan FinHub</span>
            <span className="hidden sm:inline text-[#C4C6CF]">|</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${apiOnline ? 'bg-[#006C4A]' : 'bg-[#74777E]'}`}
              />
              <span>
                {apiOnline
                  ? user
                    ? `${t.apiRunning.replace('SQLite', dbLabel)} · ${user.email}`
                    : t.apiConnected.replace('SQLite', dbLabel)
                  : t.localMode}
              </span>
            </span>
            <span className="hidden sm:inline text-[#C4C6CF]">|</span>
            <span className="inline-flex items-center gap-1">
              <Database className="h-3.5 w-3.5 text-[#006C4A]" />
              <span>{t.autoSaveOn}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <a
              href={CONTACT_PHONE_HREF}
              className="inline-flex items-center gap-1.5 font-mono text-[13px] font-medium text-[#0F2544] transition hover:text-[#006C4A]"
            >
              <Phone className="h-3.5 w-3.5 text-[#006C4A]" />
              <span>{CONTACT_PHONE_DISPLAY}</span>
            </a>
            <span className="hidden sm:inline text-[#C4C6CF]">|</span>
            <span className="font-mono text-[12px]">
              1 USD = <strong className="text-[#0F2544]">{state.exchangeRate.toLocaleString('ru-RU')} UZS</strong>
              {rateSource === 'cbu.uz' && (
                <span className="ml-1 font-sans text-[11px] font-semibold text-[#006C4A]">{t.cbuTag}</span>
              )}
            </span>
            {apiOnline && (
              <button
                type="button"
                onClick={handleRefreshRate}
                disabled={rateRefreshing}
                className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6CF] bg-[#F2F4F6] px-2.5 py-1 text-[11px] font-semibold text-[#0F2544] transition hover:bg-[#ECEEF0] cursor-pointer"
                title={t.refreshRateTitle}
              >
                <RefreshCw className={`h-3 w-3 text-[#006C4A] ${rateRefreshing ? 'animate-spin' : ''}`} />
                <span>{t.refreshBtn}</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        currentProjectSnapshot={{
          name: state.companyName,
          currency: state.currency,
          exchangeRate: state.exchangeRate,
          businessPlan: state.businessPlan,
          balanceSheet: state.balanceSheet,
          loan: state.loan,
        }}
      />

      {/* Projects & History Modal */}
      <ProjectsModal
        open={projectsModalOpen}
        onClose={() => setProjectsModalOpen(false)}
        projects={projects}
        activeProjectId={activeProjectId}
        snapshots={snapshots}
        busy={cloudBusy}
        onSelectProject={handleSelectProject}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />

      {/* Toast Notification */}
      {notice && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#001028] px-4 py-2.5 text-xs font-semibold text-white shadow-lg ring-1 ring-white/10">
          {notice}
        </div>
      )}
    </div>
  )
}
