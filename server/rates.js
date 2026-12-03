import { db, nowUtc } from './db.js'
import { DEFAULT_EXCHANGE_RATE } from '../src/utils/finance.js'

const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

export async function getUsdToUzsRate({ forceRefresh = false } = {}) {
  const cached = await db.get(
    "SELECT rate, source, updated_at FROM exchange_rates WHERE pair = 'USD_UZS'",
  )

  if (!forceRefresh && cached && cached.source === 'cbu.uz') {
    const updatedMs = Date.parse(String(cached.updated_at).replace(' ', 'T') + 'Z')
    if (Number.isFinite(updatedMs) && Date.now() - updatedMs < CACHE_TTL_MS) {
      return {
        pair: 'USD_UZS',
        rate: Number(cached.rate),
        source: cached.source,
        updatedAt: cached.updated_at,
        cached: true,
      }
    }
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3500)
    const response = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    clearTimeout(timer)

    if (response.ok) {
      const json = await response.json()
      const item = Array.isArray(json) ? json[0] : json
      const parsedRate = Number(item?.Rate)
      if (Number.isFinite(parsedRate) && parsedRate > 1000) {
        const rounded = Math.round(parsedRate)
        const ts = nowUtc()
        await db.run(
          `INSERT INTO exchange_rates (pair, rate, source, updated_at)
           VALUES ('USD_UZS', ?, 'cbu.uz', ?)
           ON CONFLICT (pair) DO UPDATE SET
             rate = excluded.rate,
             source = excluded.source,
             updated_at = excluded.updated_at`,
          [rounded, ts],
        )

        return {
          pair: 'USD_UZS',
          rate: rounded,
          source: 'cbu.uz',
          updatedAt: ts,
          cached: false,
        }
      }
    }
  } catch {
    // Offline or CBU endpoint unreachable — fall back cleanly
  }

  const fallbackRate = Number(cached?.rate) || DEFAULT_EXCHANGE_RATE
  return {
    pair: 'USD_UZS',
    rate: fallbackRate,
    source: cached?.source || 'default',
    updatedAt: cached?.updated_at || nowUtc(),
    cached: true,
  }
}
