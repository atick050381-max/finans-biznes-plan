import { useState } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts'
import { TrendingUp, Percent, Clock, Target, AlertCircle, CheckCircle2 } from 'lucide-react'
import NumberField from './NumberField'
import ExportBar from './ExportBar'
import { formatCompactMoney, formatMoney, formatPercent, getCurrencyMeta } from '../utils/finance'
import { useI18n } from '../i18n'

export default function BusinessPlanTab({ data, calc, currency, onChange, exportPayload }) {
  const { t, locale } = useI18n()
  const [chartMode, setChartMode] = useState('cumulative')
  const curMeta = getCurrencyMeta(currency, locale)

  const updateField = (key) => (val) => {
    onChange({ ...data, [key]: val })
  }

  const isProfitable = calc.monthlyNetProfit > 0

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F2342]">{t.bp.title}</h2>
          <p className="mt-0.5 text-sm text-[#64748B]">{t.bp.subtitle}</p>
        </div>
        <ExportBar section="business" exportPayload={exportPayload} compact />
      </div>

      {/* Main Split: Inputs + KPIs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-bold text-[#0F2342]">{t.bp.inputsTitle}</h3>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#17345E]">
              {curMeta.label}
            </span>
          </div>

          <div className="space-y-4">
            <NumberField
              id="bp-investment"
              label={t.bp.investment}
              hint={t.bp.investmentHint}
              value={data.initialInvestment}
              onChange={updateField('initialInvestment')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bp-revenue"
              label={t.bp.revenue}
              hint={t.bp.revenueHint}
              value={data.monthlyRevenue}
              onChange={updateField('monthlyRevenue')}
              suffix={curMeta.symbol}
              accent="emerald"
            />
            <NumberField
              id="bp-fixed"
              label={t.bp.fixedCosts}
              hint={t.bp.fixedCostsHint}
              value={data.fixedCosts}
              onChange={updateField('fixedCosts')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bp-variable"
              label={t.bp.variableCosts}
              hint={t.bp.variableCostsHint}
              value={data.variableCosts}
              onChange={updateField('variableCosts')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bp-tax"
              label={t.bp.taxRate}
              hint={t.bp.taxRateHint}
              value={data.taxRate}
              onChange={updateField('taxRate')}
              suffix="%"
              min={0}
              max={100}
              allowDecimals
            />
          </div>

          {/* Monthly breakdown strip */}
          <div className="mt-5 rounded-xl bg-[#F8FAFC] p-3.5 text-xs space-y-2 border border-[#EDF2F7]">
            <div className="flex items-center justify-between text-[#475569]">
              <span>{t.bp.totalMonthlyCosts}</span>
              <span className="font-semibold text-[#0F2342] tabular-nums">
                {formatMoney(calc.totalMonthlyCosts, currency, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#475569]">
              <span>{t.bp.monthlyTax(calc.taxRate)}</span>
              <span className="font-semibold text-[#0F2342] tabular-nums">
                {formatMoney(calc.monthlyTax, currency, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2 text-[#0F2342] font-semibold">
              <span>{t.bp.operatingMargin}</span>
              <span className={`tabular-nums ${calc.profitMargin >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'}`}>
                {formatPercent(calc.profitMargin)}
              </span>
            </div>
          </div>
        </section>

        {/* Right Side: KPI Cards + Chart */}
        <div className="space-y-6 lg:col-span-7">
          {/* 4 Automatic KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Net Profit */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.bp.netProfitCard}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    isProfitable ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FEF2F2] text-[#DC2626]'
                  }`}
                >
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div
                className={`mt-2.5 text-2xl font-extrabold tracking-tight tabular-nums ${
                  isProfitable ? 'text-[#059669]' : 'text-[#DC2626]'
                }`}
              >
                {formatMoney(calc.monthlyNetProfit, currency, locale)}
                <span className="ml-1 text-xs font-medium text-[#64748B]">{t.bp.perMonth}</span>
              </div>
              <div className="mt-1.5 text-xs text-[#64748B] tabular-nums">
                {t.bp.annualLabel}{' '}
                <strong className="text-[#0F2342]">{formatMoney(calc.annualNetProfit, currency, locale)}</strong>
              </div>
            </div>

            {/* ROI % */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.bp.roiCard}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#17345E]">
                  <Percent className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0F2342] tabular-nums">
                {calc.initialInvestment > 0 ? formatPercent(calc.roiPercent) : '—'}
              </div>
              <div className="mt-1.5 text-xs text-[#64748B]">{t.bp.roiSub}</div>
            </div>

            {/* Payback Period */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.bp.paybackCard}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#0D9468]">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0F2342] tabular-nums">
                {calc.paybackMonths !== null ? `${calc.paybackMonths.toFixed(1)} ${t.monthWord}` : t.dash.notRecoverable}
              </div>
              <div className="mt-1.5 text-xs text-[#64748B]">
                {calc.paybackMonths !== null && calc.paybackMonths > 0
                  ? t.bp.paybackYears((calc.paybackMonths / 12).toFixed(1))
                  : calc.paybackMonths === 0
                    ? t.bp.paybackZeroInv
                    : t.bp.paybackNegative}
              </div>
            </div>

            {/* Break-even Point */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.bp.bepCard}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEFCE8] text-[#B45309]">
                  <Target className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0F2342] tabular-nums">
                {calc.breakEvenRevenue !== null
                  ? formatMoney(calc.breakEvenRevenue, currency, locale)
                  : t.bp.unreachable}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                {calc.safetyMarginPercent !== null ? (
                  calc.safetyMarginPercent >= 0 ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                      <span className="text-[#059669] font-medium">
                        {t.bp.safetyMargin(formatPercent(calc.safetyMarginPercent))}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                      <span className="text-[#DC2626] font-medium">{t.bp.belowBep}</span>
                    </>
                  )
                ) : (
                  <span className="text-[#64748B]">{t.bp.minMonthlySales}</span>
                )}
              </div>
            </div>
          </div>

          {/* 12-Month Line Chart */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F2342]">{t.bp.chartTitle}</h3>
                <p className="text-xs text-[#64748B]">
                  {chartMode === 'cumulative' ? t.bp.chartSubCum : t.bp.chartSubMonthly}
                </p>
              </div>
              <div className="inline-flex shrink-0 rounded-lg bg-[#F1F5F9] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setChartMode('cumulative')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 transition cursor-pointer ${
                    chartMode === 'cumulative'
                      ? 'bg-white text-[#0F2342] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F2342]'
                  }`}
                >
                  {t.bp.modeCum}
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('monthly')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 transition cursor-pointer ${
                    chartMode === 'monthly'
                      ? 'bg-white text-[#0F2342] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F2342]'
                  }`}
                >
                  {t.bp.modeMonthly}
                </button>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'cumulative' ? (
                  <LineChart key={`cumulative-${locale}`} data={calc.monthlySeries} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactMoney(v, currency, locale)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={76}
                    />
                    <Tooltip
                      formatter={(value, name) => [formatMoney(value, currency, locale), name]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 10px 25px -5px rgba(15, 35, 66, 0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Line
                        type="monotone"
                        dataKey="cumRevenue"
                        name={t.bp.lineCumRev}
                        stroke="#006C4A"
                        strokeWidth={2.75}
                        dot={{ r: 3.5, fill: '#006C4A' }}
                        activeDot={{ r: 5 }}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="cumTotalOutflow"
                        name={t.bp.lineCumOutflow}
                        stroke="#0F2544"
                        strokeWidth={2.5}
                        strokeDasharray="6 3"
                        dot={{ r: 3.5, fill: '#0F2544' }}
                        activeDot={{ r: 5 }}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="cumNetCashFlow"
                        name={t.bp.lineCumCash}
                        stroke="#005049"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="2 2" />
                  </LineChart>
                ) : (
                  <LineChart key={`monthly-${locale}`} data={calc.monthlySeries} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactMoney(v, currency, locale)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={76}
                    />
                    <Tooltip
                      formatter={(value, name) => [formatMoney(value, currency, locale), name]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 10px 25px -5px rgba(15, 35, 66, 0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name={t.bp.lineMonRev}
                      stroke="#0D9468"
                      strokeWidth={2.75}
                      dot={{ r: 3.5, fill: '#0D9468' }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name={t.bp.lineMonExp}
                      stroke="#DC2626"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#DC2626' }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="netProfit"
                      name={t.bp.lineMonProfit}
                      stroke="#0F2342"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#0F2342' }}
                      isAnimationActive={false}
                    />
                    {calc.breakEvenRevenue !== null && calc.breakEvenRevenue > 0 && (
                      <ReferenceLine
                        y={calc.breakEvenRevenue}
                        stroke="#D97706"
                        strokeDasharray="5 4"
                        label={{
                          value: t.bp.bepRefLabel,
                          position: 'insideTopRight',
                          fill: '#B45309',
                          fontSize: 11,
                        }}
                      />
                    )}
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
