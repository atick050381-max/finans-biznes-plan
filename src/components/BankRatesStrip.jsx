import { Landmark, RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useI18n } from '../i18n'

const CURRENCY_VISUALS = {
  USD: { symbol: '$', accent: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]' },
  EUR: { symbol: '€', accent: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  RUB: { symbol: '₽', accent: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
  KZT: { symbol: '₸', accent: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]' },
  JPY: { symbol: '¥', accent: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' },
}

function formatRateValue(val) {
  const num = Number(val)
  if (!Number.isFinite(num)) return '—'
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

export default function BankRatesStrip({
  rates = [],
  date = '',
  source = 'default',
  refreshing = false,
  canRefresh = false,
  onRefresh,
}) {
  const { t } = useI18n()

  return (
    <section
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(15,35,66,0.04)] sm:p-5"
      aria-label={t.bankRates.title}
    >
      {/* Header Row */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2342] text-white">
            <Landmark className="h-4 w-4 text-[#34D399]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#0F2342]">{t.bankRates.title}</h3>
              {source === 'cbu.uz' && (
                <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#065F46]">
                  CBU.UZ
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#64748B]">
              {date ? `${t.bankRates.datePrefix} ${date}` : t.bankRates.subtitle}
            </p>
          </div>
        </div>

        {canRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3EE] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#17345E] transition hover:bg-[#EFF6FF] disabled:opacity-60 cursor-pointer"
            title={t.refreshRateTitle}
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#0D9468] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{t.refreshBtn}</span>
          </button>
        )}
      </div>

      {/* 5 Currency Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {rates.map((item) => {
          const visual = CURRENCY_VISUALS[item.code] || CURRENCY_VISUALS.USD
          const diff = Number(item.diff) || 0
          const isUp = diff > 0
          const isDown = diff < 0

          return (
            <div
              key={item.code}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 transition hover:border-[#CBD5E1] hover:bg-white"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-sm font-extrabold ${visual.accent}`}
                  >
                    {visual.symbol}
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-[#0F2342] leading-tight">
                      1 {item.code}
                    </div>
                    <div className="text-[11px] text-[#64748B] leading-tight">
                      {t.bankRates.names[item.code] || item.code}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-1 border-t border-[#EDF2F7] pt-2.5">
                <div className="text-sm font-extrabold text-[#0F2342] tabular-nums sm:text-[15px]">
                  {formatRateValue(item.rate)}{' '}
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    {t.currencyUzsSymbol}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    isUp
                      ? 'bg-[#ECFDF5] text-[#059669]'
                      : isDown
                        ? 'bg-[#FEF2F2] text-[#DC2626]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                  }`}
                >
                  {isUp ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : isDown ? (
                    <TrendingDown className="h-2.5 w-2.5" />
                  ) : (
                    <Minus className="h-2.5 w-2.5" />
                  )}
                  <span>
                    {isUp ? '+' : ''}
                    {diff.toFixed(2)}
                  </span>
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
