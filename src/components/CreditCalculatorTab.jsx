import { Calendar, CreditCard, Percent, Wallet, Info } from 'lucide-react'
import NumberField from './NumberField'
import ExportBar from './ExportBar'
import { formatMoney, formatPercent, getCurrencyMeta } from '../utils/finance'
import { useI18n } from '../i18n'

const TERM_PRESETS = [12, 24, 36, 48, 60]

export default function CreditCalculatorTab({ data, calc, currency, onChange, exportPayload }) {
  const { t, locale } = useI18n()
  const curMeta = getCurrencyMeta(currency, locale)

  const updateField = (key) => (val) => {
    const next = { ...data, [key]: val }
    if (key === 'termMonths' && next.graceMonths >= val) {
      next.graceMonths = Math.max(0, val - 1)
    }
    onChange(next)
  }

  const principalShare = calc.totalPayment > 0 ? (calc.amount / calc.totalPayment) * 100 : 0
  const interestShare = calc.totalPayment > 0 ? (calc.totalInterest / calc.totalPayment) * 100 : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F2342]">{t.loan.title}</h2>
          <p className="mt-0.5 text-sm text-[#64748B]">{t.loan.subtitle}</p>
        </div>
        <ExportBar section="loan" exportPayload={exportPayload} compact />
      </div>

      {/* Inputs + Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Inputs Card */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)] lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
            <h3 className="text-sm font-bold text-[#0F2342]">{t.loan.paramsTitle}</h3>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#17345E]">
              {data.paymentType === 'annuity' ? t.loan.annuityShort : t.loan.diffShort}
            </span>
          </div>

          <div className="space-y-4">
            <NumberField
              id="loan-amount"
              label={t.loan.amount}
              hint={t.loan.amountHint}
              value={data.amount}
              onChange={updateField('amount')}
              suffix={curMeta.symbol}
              accent="emerald"
            />

            <div className="grid grid-cols-2 gap-3">
              <NumberField
                id="loan-rate"
                label={t.loan.annualRate}
                value={data.annualRate}
                onChange={updateField('annualRate')}
                suffix="%"
                min={0}
                max={200}
                allowDecimals
              />
              <NumberField
                id="loan-term"
                label={t.loan.term}
                value={data.termMonths}
                onChange={updateField('termMonths')}
                suffix={t.monthWord}
                min={1}
                max={360}
              />
            </div>

            {/* Quick Term Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#64748B] mr-1">{t.loan.quickPick}</span>
              {TERM_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateField('termMonths')(m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    Number(data.termMonths) === m
                      ? 'bg-[#0F2342] text-white'
                      : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {m} {t.monthWord}
                </button>
              ))}
            </div>

            {/* Payment Type Toggle */}
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-[#1E293B]">{t.loan.paymentType}</span>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => updateField('paymentType')('annuity')}
                  className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                    data.paymentType === 'annuity'
                      ? 'bg-white text-[#0F2342] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F2342]'
                  }`}
                >
                  {t.loan.annuityFull}
                </button>
                <button
                  type="button"
                  onClick={() => updateField('paymentType')('differentiated')}
                  className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                    data.paymentType === 'differentiated'
                      ? 'bg-white text-[#0F2342] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F2342]'
                  }`}
                >
                  {t.loan.diffFull}
                </button>
              </div>
            </div>

            <NumberField
              id="loan-grace"
              label={t.loan.gracePeriod}
              hint={t.loan.graceMax(Math.max(0, (Number(data.termMonths) || 1) - 1))}
              value={data.graceMonths}
              onChange={updateField('graceMonths')}
              suffix={t.monthWord}
              min={0}
              max={Math.max(0, (Number(data.termMonths) || 1) - 1)}
            />

            {calc.graceMonths > 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-3 text-[11px] text-[#475569]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#17345E]" />
                <span>{t.loan.graceInfo(calc.graceMonths)}</span>
              </div>
            )}
          </div>
        </section>

        {/* Results & Breakdown */}
        <div className="space-y-6 lg:col-span-7">
          {/* 3 Main Result Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.loan.avgMonthly}
                </span>
                <Calendar className="h-4 w-4 text-[#0D9468]" />
              </div>
              <div className="mt-2.5 text-xl font-extrabold text-[#0F2342] tabular-nums">
                {formatMoney(calc.averageMonthlyPayment, currency, locale)}
              </div>
              <div className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {calc.paymentType === 'differentiated' && calc.schedule.length > 0
                  ? `${formatMoney(calc.firstRepayment, currency, locale)} → ${formatMoney(calc.lastRepayment, currency, locale)}`
                  : calc.graceMonths > 0
                    ? t.loan.mainPeriodPayment(formatMoney(calc.firstRepayment, currency, locale))
                    : t.loan.duringTerm(calc.termMonths)}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.loan.totalInterest}
                </span>
                <Percent className="h-4 w-4 text-[#D97706]" />
              </div>
              <div className="mt-2.5 text-xl font-extrabold text-[#B45309] tabular-nums">
                {formatMoney(calc.totalInterest, currency, locale)}
              </div>
              <div className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                {t.loan.overpayment} <strong>{formatPercent(calc.overpaymentPercent)}</strong>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  {t.loan.totalRepay}
                </span>
                <Wallet className="h-4 w-4 text-[#17345E]" />
              </div>
              <div className="mt-2.5 text-xl font-extrabold text-[#059669] tabular-nums">
                {formatMoney(calc.totalPayment, currency, locale)}
              </div>
              <div className="mt-1 text-[11px] text-[#64748B] tabular-nums">{t.loan.principalPlusInt}</div>
            </div>
          </div>

          {/* Composition Bar */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold">
              <span className="text-[#0F2342]">{t.loan.compositionTitle}</span>
              <span className="text-[#64748B] tabular-nums">
                {principalShare.toFixed(1)}% / {interestShare.toFixed(1)}%
              </span>
            </div>
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#F2F4F6]">
              <div
                className="bg-[#0F2544] transition-all duration-300"
                style={{ width: `${principalShare}%` }}
              />
              <div
                className="bg-[#006C4A] transition-all duration-300"
                style={{ width: `${interestShare}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0F2342]" />
                <span className="text-[#475569]">
                  {t.loan.principalLabel}{' '}
                  <strong className="text-[#0F2342] tabular-nums">{formatMoney(calc.amount, currency, locale)}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0D9468]" />
                <span className="text-[#475569]">
                  {t.loan.interestLabel}{' '}
                  <strong className="text-[#0F2342] tabular-nums">
                    {formatMoney(calc.totalInterest, currency, locale)}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Payment Schedule Table */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,35,66,0.04)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#0F2342]" />
                <h3 className="text-sm font-bold text-[#0F2342]">{t.loan.scheduleTitle}</h3>
              </div>
              <span className="text-xs font-medium text-[#64748B] tabular-nums">
                {t.loan.totalMonths(calc.schedule.length)}
              </span>
            </div>

            {calc.schedule.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-[#64748B]">{t.loan.emptySchedule}</div>
            ) : (
              <div className="fin-scroll max-h-[430px] overflow-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-[#0F2544] text-white">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{t.loan.colMonth}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.loan.colPayment}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.loan.colPrincipal}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.loan.colInterest}</th>
                      <th className="px-4 py-3 text-right font-semibold">{t.loan.colBalance}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF0] font-mono tabular-nums">
                    {calc.schedule.map((row) => (
                      <tr
                        key={row.month}
                        className={`transition-colors hover:bg-[#F8FAFC] ${
                          row.isGrace ? 'bg-[#FFFBEB]/60' : ''
                        }`}
                      >
                        <td className="px-4 py-2.5 font-semibold text-[#0F2342]">
                          <span>{row.month}</span>
                          {row.isGrace && (
                            <span className="ml-2 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                              {t.loan.graceBadge}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#0F2342]">
                          {formatMoney(row.payment, currency, locale)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#334155]">
                          {formatMoney(row.principal, currency, locale)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#B45309]">
                          {formatMoney(row.interest, currency, locale)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium text-[#059669]">
                          {formatMoney(row.remainingBalance, currency, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="sticky bottom-0 border-t-2 border-[#CBD5E1] bg-[#F1F5F9] font-bold text-[#0F2342] tabular-nums">
                    <tr>
                      <td className="px-4 py-3">{t.loan.footerTotal(calc.schedule.length)}</td>
                      <td className="px-4 py-3 text-right">{formatMoney(calc.totalPayment, currency, locale)}</td>
                      <td className="px-4 py-3 text-right">{formatMoney(calc.amount, currency, locale)}</td>
                      <td className="px-4 py-3 text-right text-[#B45309]">
                        {formatMoney(calc.totalInterest, currency, locale)}
                      </td>
                      <td className="px-4 py-3 text-right">{formatMoney(0, currency, locale)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
