import { db, nowUtc } from './db.js'
import { DEFAULT_EXCHANGE_RATE } from '../src/utils/finance.js'

const CACHE_TTL_MS = 3 * 60 * 60 * 1000 // 3 hours

export const TRACKED_CURRENCIES = ['USD', 'EUR', 'RUB', 'KZT', 'JPY']

export const FALLBACK_RATES = {
  USD: { code: 'USD', nominal: 1, rate: DEFAULT_EXCHANGE_RATE, diff: 0, date: '' },
  EUR: { code: 'EUR', nominal: 1, rate: 13100, diff: 0, date: '' },
  RUB: { code: 'RUB', nominal: 1, rate: 145, diff: 0, date: '' },
  KZT: { code: 'KZT', nominal: 1, rate: 26.5, diff: 0, date: '' },
  JPY: { code: 'JPY', nominal: 1, rate: 75, diff: 0, date: '' },
}

function encodeSource(provider, diff, date) {
  return `${provider}|${Number.isFinite(diff) ? diff : 0}|${date || ''}`
}

function decodeSource(raw) {
  const str = String(raw || 'default')
  if (!str.includes('|')) {
    return { provider: str, diff: 0, date: '' }
  }
  const [provider, diffStr, date] = str.split('|')
  const diff = Number(diffStr)
  return {
    provider: provider || 'default',
    diff: Number.isFinite(diff) ? diff : 0,
    date: date || '',
  }
}

export async function getAllBankRates({ forceRefresh = false } = {}) {
  const pairs = TRACKED_CURRENCIES.map((c) => `${c}_UZS`)
  const placeholders = pairs.map(() => '?').join(', ')
  const rows = await db.all(
    `SELECT pair, rate, source, updated_at FROM exchange_rates WHERE pair IN (${placeholders})`,
    pairs,
  )

  const rowMap = new Map(rows.map((r) => [r.pair, r]))

  // Check if all 5 tracked currencies have fresh cbu.uz cached entries
  if (!forceRefresh && TRACKED_CURRENCIES.every((code) => rowMap.has(`${code}_UZS`))) {
    const usdRow = rowMap.get('USD_UZS')
    const meta = decodeSource(usdRow.source)
    const updatedMs = Date.parse(String(usdRow.updated_at).replace(' ', 'T') + 'Z')
    if (meta.provider === 'cbu.uz' && Number.isFinite(updatedMs) && Date.now() - updatedMs < CACHE_TTL_MS) {
      return {
        source: 'cbu.uz',
        date: meta.date,
        updatedAt: usdRow.updated_at,
        cached: true,
        rates: TRACKED_CURRENCIES.map((code) => {
          const r = rowMap.get(`${code}_UZS`)
          const m = decodeSource(r.source)
          return {
            code,
            nominal: 1,
            rate: Number(r.rate),
            diff: m.diff,
            date: m.date,
          }
        }),
      }
    }
  }

  // Fetch all official CBU.uz rates in one request
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4500)
    const response = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    clearTimeout(timer)

    if (response.ok) {
      const list = await response.json()
      if (Array.isArray(list)) {
        const byCode = new Map(list.map((item) => [String(item?.Ccy || '').toUpperCase(), item]))
        const ts = nowUtc()
        const freshRates = []
        let officialDate = ''

        for (const code of TRACKED_CURRENCIES) {
          const item = byCode.get(code)
          const nominal = Math.max(1, Number(item?.Nominal) || 1)
          const rawRate = Number(item?.Rate)
          const rawDiff = Number(item?.Diff)
          const date = String(item?.Date || '')
          if (date && !officialDate) officialDate = date

          if (Number.isFinite(rawRate) && rawRate > 0) {
            const perUnit = Number((rawRate / nominal).toFixed(2))
            const diffPerUnit = Number.isFinite(rawDiff) ? Number((rawDiff / nominal).toFixed(2)) : 0

            await db.run(
              `INSERT INTO exchange_rates (pair, rate, source, updated_at)
               VALUES (?, ?, ?, ?)
               ON CONFLICT (pair) DO UPDATE SET
                 rate = excluded.rate,
                 source = excluded.source,
                 updated_at = excluded.updated_at`,
              [`${code}_UZS`, perUnit, encodeSource('cbu.uz', diffPerUnit, date), ts],
            )

            freshRates.push({
              code,
              nominal: 1,
              rate: perUnit,
              diff: diffPerUnit,
              date,
            })
          }
        }

        if (freshRates.length === TRACKED_CURRENCIES.length) {
          return {
            source: 'cbu.uz',
            date: officialDate,
            updatedAt: ts,
            cached: false,
            rates: freshRates,
          }
        }
      }
    }
  } catch {
    // Offline or CBU endpoint unreachable — fall back cleanly
  }

  // Fallback to cached DB rows or default values
  const fallbackRates = TRACKED_CURRENCIES.map((code) => {
    const r = rowMap.get(`${code}_UZS`)
    if (r) {
      const m = decodeSource(r.source)
      return {
        code,
        nominal: 1,
        rate: Number(r.rate),
        diff: m.diff,
        date: m.date,
      }
    }
    return { ...FALLBACK_RATES[code] }
  })

  const usdMeta = rowMap.has('USD_UZS') ? decodeSource(rowMap.get('USD_UZS').source) : { provider: 'default', date: '' }

  return {
    source: usdMeta.provider,
    date: usdMeta.date,
    updatedAt: rowMap.get('USD_UZS')?.updated_at || nowUtc(),
    cached: true,
    rates: fallbackRates,
  }
}

export async function getUsdToUzsRate({ forceRefresh = false } = {}) {
  const all = await getAllBankRates({ forceRefresh })
  const usd = all.rates.find((r) => r.code === 'USD') || FALLBACK_RATES.USD
  return {
    pair: 'USD_UZS',
    rate: Math.round(usd.rate),
    exactRate: usd.rate,
    diff: usd.diff,
    date: usd.date || all.date,
    source: all.source,
    updatedAt: all.updatedAt,
    cached: all.cached,
  }
}
