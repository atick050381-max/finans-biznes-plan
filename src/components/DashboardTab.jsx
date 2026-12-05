import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts'
import {
  TrendingUp,
  Scale,
  CreditCard,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  ShieldCheck,
} from 'lucide-react'
import ExportBar from './ExportBar'
import BankRatesStrip from './BankRatesStrip'
import AdBannerSlider from './AdBannerSlider'
import CasesPartnersSection from './CasesPartnersSection'
import { formatCompactMoney, formatMoney, formatPercent, formatRatio } from '../utils/finance'
import { useI18n } from '../i18n'

export default function DashboardTab({
  bpCalc,
  bsCalc,
  loanCalc,
  currency,
  onNavigate,
  exportPayload,
  bankRates,
  ratesDate,
  ratesSource,
  rateRefreshing,
  canRefreshRates,
  onRefreshRates,
}) {
  const { t, locale } = useI18n()

  const revenueBreakdown = [
    { name: t.dash.chartRevenue, value: Math.round(bpCalc.monthlyRevenue), color: '#0D9468' },
    { name: t.dash.chartFixed, value: Math.round(bpCalc.fixedCosts), color: '#17345E' },
    { name: t.dash.chartVariable, value: Math.round(bpCalc.variableCosts), color: '#3B6BA5' },
    { name: t.dash.chartTax, value: Math.round(bpCalc.monthlyTax), color: '#D97706' },
    {
      name: t.dash.chartNetProfit,
      value: Math.round(bpCalc.monthlyNetProfit),
      color: bpCalc.monthlyNetProfit >= 0 ? '#059669' : '#DC2626',
    },
  ]

  const balanceCompare = [
    { name: t.dash.chartAssets, value: Math.round(bsCalc.totalAssets), color: '#0F2342' },
    { name: t.dash.chartEquity, value: Math.round(bsCalc.equity), color: '#0D9468' },
    { name: t.dash.chartTotalDebt, value: Math.round(bsCalc.totalDebt), color: '#64748B' },
  ]

  const debtCoverage =
    loanCalc.averageMonthlyPayment > 0 && bpCalc.monthlyNetProfit > 0
      ? bpCalc.monthlyNetProfit / loanCalc.averageMonthlyPayment
      : null

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#0F2342] via-[#132D54] to-[#0E3B43] p-6 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#A7F3D0]">
            {t.dash.badge}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{t.dash.title}</h2>
          <p className="mt-1 text-sm text-[#CBD5E1]">{t.dash.subtitle}</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className="text-[11px] font-medium text-[#94A3B8]">{t.dash.fullReportLabel}</span>
          <ExportBar section="all" exportPayload={exportPayload} />
        </div>
      </div>

      {/* Bank Exchange Rates Strip (USD, EUR, RUB, KZT, JPY) */}
      <BankRatesStrip
        rates={bankRates}
        date={ratesDate}
        source={ratesSource}
        refreshing={rateRefreshing}
        canRefresh={canRefreshRates}
        onRefresh={onRefreshRates}
      />

      {/* Advertising Web-Banner & Interactive Slider */}
      <AdBannerSlider onOpenNews={() => onNavigate('news')} />

      {/* Consolidated KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Net Profit & ROI */}
        <button
          type="button"
          onClick={() => onNavigate('business')}
          className="group text-left rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] transition hover:border-[#0D9468]/50 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#059669]" />
          </div>
          <div className="mt-3 text-xs font-semibold text-[#64748B]">{t.dash.monthlyNetProfit}</div>
          <div
            className={`mt-1 text-2xl font-extrabold tracking-tight tabular-nums ${
              bpCalc.monthlyNetProfit >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
            }`}
          >
            {formatMoney(bpCalc.monthlyNetProfit, currency, locale)}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-xs text-[#64748B] tabular-nums">
            <span>{t.dash.annualRoi}</span>
            <strong className="text-[#0F2342]">{formatPercent(bpCalc.roiPercent)}</strong>
          </div>
        </button>

        {/* Card 2: Payback & Break-even */}
        <button
          type="button"
          onClick={() => onNavigate('business')}
          className="group text-left rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] transition hover:border-[#17345E]/40 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#17345E]">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F2342]" />
          </div>
          <div className="mt-3 text-xs font-semibold text-[#64748B]">{t.dash.paybackPeriod}</div>
          <div className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F2342] tabular-nums">
            {bpCalc.paybackMonths !== null ? `${bpCalc.paybackMonths.toFixed(1)} ${t.monthWord}` : t.dash.notRecoverable}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-xs text-[#64748B] tabular-nums">
            <span>{t.dash.breakEvenShort}</span>
            <strong className="text-[#0F2342]">
              {bpCalc.breakEvenRevenue !== null ? formatCompactMoney(bpCalc.breakEvenRevenue, currency, locale) : '—'}
            </strong>
          </div>
        </button>

        {/* Card 3: Balance Health */}
        <button
          type="button"
          onClick={() => onNavigate('balance')}
          className="group text-left rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] transition hover:border-[#17345E]/40 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                bsCalc.isBalanced
                  ? 'bg-[#ECFDF5] text-[#059669]'
                  : bsCalc.isEmpty
                    ? 'bg-[#F1F5F9] text-[#64748B]'
                    : 'bg-[#FEF2F2] text-[#DC2626]'
              }`}
            >
              <Scale className="h-4.5 w-4.5" />
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                bsCalc.isBalanced
                  ? 'bg-[#ECFDF5] text-[#065F46]'
                  : bsCalc.isEmpty
                    ? 'bg-[#F1F5F9] text-[#64748B]'
                    : 'bg-[#FEF2F2] text-[#991B1B]'
              }`}
            >
              {bsCalc.isBalanced ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> {t.dash.balancedShort}
                </>
              ) : bsCalc.isEmpty ? (
                t.dash.emptyShort
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3" /> {t.dash.unbalancedShort}
                </>
              )}
            </span>
          </div>
          <div className="mt-3 text-xs font-semibold text-[#64748B]">{t.dash.balanceAssets}</div>
          <div className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F2342] tabular-nums">
            {formatMoney(bsCalc.totalAssets, currency, locale)}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-xs text-[#64748B] tabular-nums">
            <span>{t.dash.ratiosShort}</span>
            <strong className="text-[#0F2342]">
              {formatRatio(bsCalc.currentRatio)} ·{' '}
              {bsCalc.autonomyRatio !== null ? `${Math.round(bsCalc.autonomyRatio * 100)}%` : '—'}
            </strong>
          </div>
        </button>

        {/* Card 4: Credit Burden */}
        <button
          type="button"
          onClick={() => onNavigate('loan')}
          className="group text-left rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] transition hover:border-[#17345E]/40 hover:shadow-md cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <CreditCard className="h-4.5 w-4.5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F2342]" />
          </div>
          <div className="mt-3 text-xs font-semibold text-[#64748B]">{t.dash.avgLoanPayment}</div>
          <div className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F2342] tabular-nums">
            {formatMoney(loanCalc.averageMonthlyPayment, currency, locale)}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-xs text-[#64748B] tabular-nums">
            <span>{t.dash.totalRepayShort}</span>
            <strong className="text-[#0F2342]">{formatCompactMoney(loanCalc.totalPayment, currency, locale)}</strong>
          </div>
        </button>
      </div>

      {/* Overview Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Revenue & Costs Structure */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#0F2342]">{t.dash.revStructureTitle}</h3>
              <p className="text-xs text-[#64748B]">{t.dash.revStructureSub}</p>
            </div>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart key={`rev-${locale}`} data={revenueBreakdown} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactMoney(v, currency, locale)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(val) => [formatMoney(val, currency, locale), t.dash.chartSumLabel]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={52} isAnimationActive={false}>
                  {revenueBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Balance & Debt Coverage Summary */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] lg:col-span-5">
          <div>
            <h3 className="text-sm font-bold text-[#0F2342]">{t.dash.capDebtTitle}</h3>
            <p className="text-xs text-[#64748B]">{t.dash.capDebtSub}</p>
          </div>

          <div className="my-4 h-[160px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart key={`bal-${locale}`} data={balanceCompare} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCompactMoney(v, currency, locale)}
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  width={122}
                />
                <Tooltip
                  formatter={(val) => [formatMoney(val, currency, locale), t.dash.chartSumLabel]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={22} isAnimationActive={false}>
                  {balanceCompare.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Debt Coverage Indicator */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[#0F2342]">
                <ShieldCheck className="h-4 w-4 text-[#0D9468]" />
                {t.dash.dscrTitle}
              </span>
              <span className="font-extrabold text-[#0F2342] tabular-nums">
                {debtCoverage !== null ? `${debtCoverage.toFixed(2)}x` : '—'}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">
              {debtCoverage === null
                ? t.dash.dscrEmpty
                : debtCoverage >= 1.5
                  ? t.dash.dscrGood
                  : debtCoverage >= 1.0
                    ? t.dash.dscrMedium
                    : t.dash.dscrRisk}
            </p>
          </div>
        </section>
      </div>

      {/* Dedicated Export Center */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
        <div className="mb-4 flex items-center gap-2.5 border-b border-[#F1F5F9] pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F2342]">{t.dash.exportCenterTitle}</h3>
            <p className="text-xs text-[#64748B]">{t.dash.exportCenterSub}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold text-[#0F2342]">{t.dash.expAllTitle}</div>
              <div className="text-[11px] text-[#64748B]">{t.dash.expAllSub}</div>
            </div>
            <ExportBar section="all" exportPayload={exportPayload} compact />
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold text-[#0F2342]">{t.dash.expBpTitle}</div>
              <div className="text-[11px] text-[#64748B]">{t.dash.expBpSub}</div>
            </div>
            <ExportBar section="business" exportPayload={exportPayload} compact />
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold text-[#0F2342]">{t.dash.expBsTitle}</div>
              <div className="text-[11px] text-[#64748B]">{t.dash.expBsSub}</div>
            </div>
            <ExportBar section="balance" exportPayload={exportPayload} compact />
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold text-[#0F2342]">{t.dash.expLoanTitle}</div>
              <div className="text-[11px] text-[#64748B]">{t.dash.expLoanSub}</div>
            </div>
            <ExportBar section="loan" exportPayload={exportPayload} compact />
          </div>
        </div>
      </section>

      {/* Tax News Preview, Testimonials/Cases, Partner Logos & Contact */}
      <CasesPartnersSection onOpenNews={() => onNavigate('news')} />
    </div>
  )
}
