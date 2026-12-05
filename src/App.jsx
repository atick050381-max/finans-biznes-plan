import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard,
  TrendingUp,
  Scale,
  CreditCard,
  RotateCcw,
  Trash2,
  Database,
  Building2,
  Cloud,
  CloudOff,
  FolderKanban,
  LogOut,
  RefreshCw,
  Check,
  Loader2,
  BookmarkPlus,
  Newspaper,
  Phone,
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

const TAB_DEFS = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'business', icon: TrendingUp },
  { id: 'balance', icon: Scale },
  { id: 'loan', icon: CreditCard },
  { id: 'news', icon: Newspaper },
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0F2342]">
      {/* Corporate Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F2342] text-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0D9468] to-[#059669] shadow-sm">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight sm:text-base leading-tight">
                {t.appTitle}
              </h1>
              <p className="text-[11px] text-[#94A3B8] hidden lg:block">{t.appSubtitle}</p>
            </div>
          </div>

          {/* Right Controls: Language/Script + Currency + Cloud Auth/Projects + Demo + Clear */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Language & Script Switcher */}
            <LanguageSwitcher />

            {/* Currency Switcher */}
            <div
              className="inline-flex items-center rounded-xl border border-white/15 bg-white/8 p-0.5 text-xs font-bold"
              title={`1 USD = ${state.exchangeRate.toLocaleString('ru-RU')} UZS`}
            >
              <button
                type="button"
                onClick={() => handleCurrencyChange('UZS')}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                  state.currency === 'UZS'
                    ? 'bg-[#0D9468] text-white shadow-xs'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {t.currencyUzsLabel}
              </button>
              <button
                type="button"
                onClick={() => handleCurrencyChange('USD')}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                  state.currency === 'USD'
                    ? 'bg-[#0D9468] text-white shadow-xs'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {t.currencyUsdLabel}
              </button>
            </div>

            {/* Auth / Cloud Projects Button */}
            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setProjectsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#34D399]/35 bg-[#0D9468]/20 px-3 py-2 text-xs font-semibold text-[#A7F3D0] transition hover:bg-[#0D9468]/35 cursor-pointer"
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
                  className="inline-flex items-center rounded-xl border border-white/15 bg-white/8 p-2 text-[#CBD5E1] transition hover:bg-white/15 hover:text-white cursor-pointer"
                  title={`${user.fullName} — ${t.logoutTitle}`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#34D399]/40 bg-[#0D9468]/20 px-3 py-2 text-xs font-semibold text-[#A7F3D0] transition hover:bg-[#0D9468] hover:text-white cursor-pointer"
                title={t.loginServerTitle}
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>{t.loginServer}</span>
              </button>
            )}

            {/* Load Demo */}
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs font-semibold text-[#E2E8F0] transition hover:bg-white/15 cursor-pointer"
              title={t.demoBtnTitle}
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#34D399]" />
              <span className="hidden xl:inline">{t.demoBtn}</span>
            </button>

            {/* Clear Button */}
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#FCA5A5]/30 bg-[#DC2626]/15 px-3 py-2 text-xs font-semibold text-[#FECACA] transition hover:bg-[#DC2626] hover:text-white cursor-pointer"
              title={t.clearBtnTitle}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.clearBtn}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-t border-white/10 bg-[#132B4E]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <nav className="flex gap-1 overflow-x-auto py-1.5" aria-label={t.navAria}>
              {TAB_DEFS.map((tab) => {
                const Icon = tab.icon
                const active = state.activeTab === tab.id
                const tabCopy = t.tabs[tab.id]
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, activeTab: tab.id }))}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer sm:text-[13px] ${
                      active
                        ? 'bg-white text-[#0F2342] shadow-xs'
                        : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-[#0D9468]' : 'text-[#94A3B8]'}`} />
                    <span className="hidden sm:inline">{tabCopy.label}</span>
                    <span className="sm:hidden">{tabCopy.short}</span>
                    {tab.id === 'balance' && !bsCalc.isEmpty && !bsCalc.isBalanced && (
                      <span
                        className="h-2 w-2 rounded-full bg-[#EF4444]"
                        title={t.unbalancedDotTitle}
                      />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Running News Ticker (Бегущая строка) */}
      <NewsTicker onOpenNews={() => setState((prev) => ({ ...prev, activeTab: 'news' }))} />

      {/* Active Cloud Project Strip (when signed in) */}
      {user && (
        <div className="border-b border-[#E2E8F0] bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-bold text-[#17345E]">
                {t.activeProjectBadge}
              </span>
              <input
                type="text"
                value={state.companyName}
                onChange={(e) => setState((prev) => ({ ...prev, companyName: e.target.value }))}
                aria-label={t.projectNameAria}
                className="w-56 rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-[#0F2342] transition hover:border-[#DCE3EE] focus:border-[#0D9468] focus:bg-white focus:outline-none sm:w-72"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleSaveSnapshot()}
                disabled={cloudBusy}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3EE] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#17345E] transition hover:bg-[#EFF6FF] cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-[#0D9468]" />
                <span>{t.saveSnapshotBtn}</span>
              </button>

              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                {syncStatus === 'saving' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0D9468]" />
                    <span className="text-[#475569]">{t.syncSaving}</span>
                  </>
                ) : syncStatus === 'saved' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    <span className="text-[#059669]">{t.syncSaved}</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <>
                    <CloudOff className="h-3.5 w-3.5 text-[#DC2626]" />
                    <span className="text-[#DC2626]">{t.syncError}</span>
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

      {/* Corporate Footer with API & Exchange Rate status */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${apiOnline ? 'bg-[#059669]' : 'bg-[#94A3B8]'}`}
              />
              <span>
                {apiOnline
                  ? user
                    ? `${t.apiRunning.replace('SQLite', dbProvider === 'postgresql' ? 'PostgreSQL' : dbProvider === 'turso' ? 'Turso' : 'SQLite')} · ${user.email}`
                    : t.apiConnected.replace('SQLite', dbProvider === 'postgresql' ? 'PostgreSQL' : dbProvider === 'turso' ? 'Turso' : 'SQLite')
                  : t.localMode}
              </span>
            </span>
            <span className="hidden sm:inline text-[#CBD5E1]">|</span>
            <span className="inline-flex items-center gap-1">
              <Database className="h-3.5 w-3.5 text-[#0D9468]" />
              <span>{t.autoSaveOn}</span>
            </span>
            <span className="hidden sm:inline text-[#CBD5E1]">|</span>
            <a
              href={CONTACT_PHONE_HREF}
              className="inline-flex items-center gap-1.5 font-bold text-[#0F2342] transition hover:text-[#0D9468] tabular-nums"
            >
              <Phone className="h-3.5 w-3.5 text-[#0D9468]" />
              <span>{CONTACT_PHONE_DISPLAY}</span>
            </a>
          </div>

          <div className="flex items-center gap-2 tabular-nums">
            <span>
              {t.exchangeRateLabel}{' '}
              <strong>1 USD = {state.exchangeRate.toLocaleString('ru-RU')} UZS</strong>
              {rateSource === 'cbu.uz' && (
                <span className="ml-1 text-[10px] text-[#059669]">{t.cbuTag}</span>
              )}
            </span>
            {apiOnline && (
              <button
                type="button"
                onClick={handleRefreshRate}
                disabled={rateRefreshing}
                className="inline-flex items-center gap-1 rounded-md border border-[#DCE3EE] px-2 py-0.5 text-[11px] font-semibold text-[#17345E] transition hover:bg-[#F1F5F9] cursor-pointer"
                title={t.refreshRateTitle}
              >
                <RefreshCw className={`h-3 w-3 ${rateRefreshing ? 'animate-spin' : ''}`} />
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
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0F2342] px-4 py-2.5 text-xs font-semibold text-white shadow-lg ring-1 ring-white/10">
          {notice}
        </div>
      )}
    </div>
  )
}
