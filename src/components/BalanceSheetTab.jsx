import { CheckCircle2, AlertTriangle, Scale, ShieldCheck, Activity, Sparkles } from 'lucide-react'
import NumberField from './NumberField'
import ExportBar from './ExportBar'
import { formatMoney, formatRatio, getCurrencyMeta } from '../utils/finance'
import { useI18n } from '../i18n'

function StatusBadge({ status }) {
  const styles = {
    good: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
    medium: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    risk: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
  }
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        styles[status.level] || styles.neutral
      }`}
    >
      {status.label}
    </span>
  )
}

export default function BalanceSheetTab({ data, calc, currency, onChange, exportPayload }) {
  const { t, locale } = useI18n()
  const curMeta = getCurrencyMeta(currency, locale)

  const updateField = (key) => (val) => {
    onChange({ ...data, [key]: val })
  }

  const autoBalanceEquity = () => {
    const nonEquityPassives = calc.longTermLoans + calc.shortTermLiabilities + calc.payables
    const targetEquity = Math.max(0, calc.totalAssets - nonEquityPassives)
    onChange({ ...data, equity: Math.round(targetEquity) })
  }

  const sharePct = (part, total) => (total > 0 ? `${((part / total) * 100).toFixed(1)}%` : '0%')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0F2342]">{t.bs.title}</h2>
          <p className="mt-0.5 text-sm text-[#64748B]">{t.bs.subtitle}</p>
        </div>
        <ExportBar section="balance" exportPayload={exportPayload} compact />
      </div>

      {/* Real-time Balance Verification Banner */}
      {calc.isEmpty ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#DCE3EE] bg-white px-5 py-4 text-sm text-[#475569]">
          <Scale className="h-5 w-5 shrink-0 text-[#64748B]" />
          <span>{t.bs.emptyBanner}</span>
        </div>
      ) : calc.isBalanced ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
            <div>
              <div className="text-sm font-bold text-[#065F46]">{t.bs.balancedTitle}</div>
              <div className="text-xs text-[#047857] tabular-nums">
                {t.bs.balancedTotal} <strong>{formatMoney(calc.totalAssets, currency, locale)}</strong>
              </div>
            </div>
          </div>
          <span className="inline-flex w-fit items-center rounded-full bg-white px-3 py-1 text-xs font-bold text-[#059669] shadow-2xs">
            {t.bs.diffZero}
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
            <div>
              <div className="text-sm font-bold text-[#991B1B]">{t.bs.unbalancedTitle}</div>
              <div className="mt-0.5 text-xs text-[#B91C1C] tabular-nums">
                {t.bs.diffLabel}{' '}
                <strong className="text-sm underline decoration-[#DC2626]/40">
                  {formatMoney(Math.abs(calc.difference), currency, locale)}
                </strong>{' '}
                ({calc.difference > 0 ? t.bs.assetsHigher : t.bs.passivesHigher})
              </div>
            </div>
          </div>
          {calc.totalAssets >= calc.longTermLoans + calc.shortTermLiabilities + calc.payables && (
            <button
              type="button"
              onClick={autoBalanceEquity}
              className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#B91C1C] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.bs.autoBalanceBtn}</span>
            </button>
          )}
        </div>
      )}

      {/* Two-column Interactive Balance Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ASSETS */}
        <section className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,35,66,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#0F2342] px-5 py-3.5 text-white">
            <div>
              <h3 className="text-sm font-bold tracking-wide uppercase">{t.bs.assetsHeader}</h3>
              <p className="text-[11px] text-[#94A3B8]">{t.bs.assetsSub}</p>
            </div>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold tabular-nums">
              {formatMoney(calc.totalAssets, currency, locale)}
            </span>
          </div>

          <div className="flex-1 space-y-4 p-5">
            <NumberField
              id="bs-liquid"
              label={t.bs.liquidFunds}
              hint={`${t.bs.liquidHint} · ${sharePct(calc.liquidFunds, calc.totalAssets)}`}
              value={data.liquidFunds}
              onChange={updateField('liquidFunds')}
              suffix={curMeta.symbol}
              accent="emerald"
            />
            <NumberField
              id="bs-fixed"
              label={t.bs.fixedAssets}
              hint={`${t.bs.fixedHint} · ${sharePct(calc.fixedAssets, calc.totalAssets)}`}
              value={data.fixedAssets}
              onChange={updateField('fixedAssets')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bs-inventory"
              label={t.bs.inventory}
              hint={`${t.bs.inventoryHint} · ${sharePct(calc.inventory, calc.totalAssets)}`}
              value={data.inventory}
              onChange={updateField('inventory')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bs-receivables"
              label={t.bs.receivables}
              hint={`${t.bs.receivablesHint} · ${sharePct(calc.receivables, calc.totalAssets)}`}
              value={data.receivables}
              onChange={updateField('receivables')}
              suffix={curMeta.symbol}
            />
          </div>

          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase text-[#475569]">{t.bs.totalAssets}</div>
              <div className="text-[11px] text-[#64748B] tabular-nums">
                {t.bs.currentAssetsLabel} {formatMoney(calc.currentAssets, currency, locale)}
              </div>
            </div>
            <div className="text-lg font-extrabold text-[#0F2342] tabular-nums">
              {formatMoney(calc.totalAssets, currency, locale)}
            </div>
          </div>
        </section>

        {/* PASSIVES */}
        <section className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,35,66,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#0D9468] px-5 py-3.5 text-white">
            <div>
              <h3 className="text-sm font-bold tracking-wide uppercase">{t.bs.passivesHeader}</h3>
              <p className="text-[11px] text-[#D1FAE5]">{t.bs.passivesSub}</p>
            </div>
            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold tabular-nums">
              {formatMoney(calc.totalPassives, currency, locale)}
            </span>
          </div>

          <div className="flex-1 space-y-4 p-5">
            <NumberField
              id="bs-equity"
              label={t.bs.equity}
              hint={`${t.bs.equityHint} · ${sharePct(calc.equity, calc.totalPassives)}`}
              value={data.equity}
              onChange={updateField('equity')}
              suffix={curMeta.symbol}
              accent="emerald"
            />
            <NumberField
              id="bs-longterm"
              label={t.bs.longTermLoans}
              hint={`${t.bs.longTermHint} · ${sharePct(calc.longTermLoans, calc.totalPassives)}`}
              value={data.longTermLoans}
              onChange={updateField('longTermLoans')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bs-shortterm"
              label={t.bs.shortTermLiabilities}
              hint={`${t.bs.shortTermHint} · ${sharePct(calc.shortTermLiabilities, calc.totalPassives)}`}
              value={data.shortTermLiabilities}
              onChange={updateField('shortTermLiabilities')}
              suffix={curMeta.symbol}
            />
            <NumberField
              id="bs-payables"
              label={t.bs.payables}
              hint={`${t.bs.payablesHint} · ${sharePct(calc.payables, calc.totalPassives)}`}
              value={data.payables}
              onChange={updateField('payables')}
              suffix={curMeta.symbol}
            />
          </div>

          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase text-[#475569]">{t.bs.totalPassives}</div>
              <div className="text-[11px] text-[#64748B] tabular-nums">
                {t.bs.currentLiabilitiesLabel} {formatMoney(calc.currentLiabilities, currency, locale)}
              </div>
            </div>
            <div className="text-lg font-extrabold text-[#0F2342] tabular-nums">
              {formatMoney(calc.totalPassives, currency, locale)}
            </div>
          </div>
        </section>
      </div>

      {/* Financial Ratios Analysis */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Current Ratio */}
        <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#17345E]">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F2342]">{t.bs.currentRatioTitle}</h3>
                <p className="text-[11px] text-[#64748B]">{t.bs.currentRatioFormula}</p>
              </div>
            </div>
            <StatusBadge status={calc.currentRatioStatus} />
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[#0F2342] tabular-nums">
              {formatRatio(calc.currentRatio)}
            </span>
            <span className="text-xs text-[#64748B]">{t.bs.normCurrent}</span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                calc.currentRatioStatus.level === 'good'
                  ? 'bg-[#059669]'
                  : calc.currentRatioStatus.level === 'medium'
                    ? 'bg-[#D97706]'
                    : calc.currentRatioStatus.level === 'risk'
                      ? 'bg-[#DC2626]'
                      : 'bg-[#94A3B8]'
              }`}
              style={{
                width: `${
                  calc.currentRatio === null
                    ? 0
                    : !Number.isFinite(calc.currentRatio)
                      ? 100
                      : Math.min(100, (calc.currentRatio / 2.5) * 100)
                }%`,
              }}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#475569]">{calc.currentRatioStatus.note}</p>
        </article>

        {/* Financial Autonomy Ratio */}
        <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(15,35,66,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F2342]">{t.bs.autonomyTitle}</h3>
                <p className="text-[11px] text-[#64748B]">{t.bs.autonomyFormula}</p>
              </div>
            </div>
            <StatusBadge status={calc.autonomyStatus} />
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[#0F2342] tabular-nums">
              {calc.autonomyRatio !== null ? `${(calc.autonomyRatio * 100).toFixed(1)}%` : '—'}
            </span>
            {calc.autonomyRatio !== null && (
              <span className="text-xs text-[#64748B] tabular-nums">
                ({calc.autonomyRatio.toFixed(2)}) · {t.bs.normAutonomy}
              </span>
            )}
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                calc.autonomyStatus.level === 'good'
                  ? 'bg-[#059669]'
                  : calc.autonomyStatus.level === 'medium'
                    ? 'bg-[#D97706]'
                    : calc.autonomyStatus.level === 'risk'
                      ? 'bg-[#DC2626]'
                      : 'bg-[#94A3B8]'
              }`}
              style={{
                width: `${calc.autonomyRatio !== null ? Math.min(100, calc.autonomyRatio * 100) : 0}%`,
              }}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#475569]">{calc.autonomyStatus.note}</p>
        </article>
      </div>
    </div>
  )
}
