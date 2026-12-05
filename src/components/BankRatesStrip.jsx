import { Landmark, RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useI18n } from '../i18n'

const CURRENCY_VISUALS = {
  USD: { symbol: '$', accent: 'bg-[#BEFFDC] text-[#003825]' },
  EUR: { symbol: '€', accent: 'bg-[#D6E3FF] text-[#0F2544]' },
  RUB: { symbol: '₽', accent: 'bg-[#FFDAD6] text-[#93000A]' },
  KZT: { symbol: '₸', accent: 'bg-[#E6E8EA] text-[#0F2544]' },
  JPY: { symbol: '¥', accent: 'bg-[#F2F4F6] text-[#005049]' },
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
      className="rounded-2xl border border-[#C4C6CF] bg-white p-4 sm:p-5"
      aria-label={t.bankRates.title}
    >
      {/* Header Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F2544] text-white">
            <Landmark className="h-4.5 w-4.5 text-[#68DBA9]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-bold text-[#0F2544]">{t.bankRates.title}</h3>
              {source === 'cbu.uz' && (
                <span className="rounded-full bg-[#BEFFDC] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#003825]">
                  CBU.UZ
                </span>
              )}
            </div>
            <p className="text-[12px] text-[#44474E]">
              {date ? (
                <>
                  {t.bankRates.datePrefix}{' '}
                  <span className="font-mono font-medium text-[#0F2544] tabular-nums">{date}</span>
                </>
              ) : (
                t.bankRates.subtitle
              )}
            </p>
          </div>
        </div>

        {canRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F4F6] px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] transition-colors duration-150 hover:bg-[#ECEEF0] disabled:opacity-60 cursor-pointer"
            title={t.refreshRateTitle}
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#006C4A] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{t.refreshBtn}</span>
          </button>
        )}
      </div>

      {/* 5 Currency Cards Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {rates.map((item) => {
          const visual = CURRENCY_VISUALS[item.code] || CURRENCY_VISUALS.USD
          const diff = Number(item.diff) || 0
          const isUp = diff > 0
          const isDown = diff < 0

          return (
            <div
              key={item.code}
              className="flex flex-col justify-between rounded-xl border border-[#C4C6CF]/70 bg-[#F7F9FB] p-3.5 transition-colors duration-150 hover:border-[#0F2544]/40 hover:bg-white"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-sm font-bold ${visual.accent}`}
                  >
                    {visual.symbol}
                  </span>
                  <div>
                    <div className="font-mono text-[13px] font-semibold text-[#0F2544] leading-tight">
                      1 {item.code}
                    </div>
                    <div className="text-[12px] text-[#44474E] leading-tight">
                      {t.bankRates.names[item.code] || item.code}
                    </div>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                    isUp
                      ? 'bg-[#BEFFDC] text-[#003825]'
                      : isDown
                        ? 'bg-[#FFDAD6] text-[#93000A]'
                        : 'bg-[#E6E8EA] text-[#44474E]'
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

              <div className="mt-3 border-t border-[#ECEEF0] pt-2.5">
                <div className="font-mono text-[16px] font-semibold text-[#0F2544] tabular-nums">
                  {formatRateValue(item.rate)}{' '}
                  <span className="font-sans text-[11px] font-medium text-[#44474E]">
                    {t.currencyUzsSymbol}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
