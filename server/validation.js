import { DEFAULT_EXCHANGE_RATE, safeNumber } from '../src/utils/finance.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim())
}

export function sanitizeBusinessPlan(raw = {}) {
  return {
    initialInvestment: Math.max(0, safeNumber(raw.initialInvestment)),
    monthlyRevenue: Math.max(0, safeNumber(raw.monthlyRevenue)),
    fixedCosts: Math.max(0, safeNumber(raw.fixedCosts)),
    variableCosts: Math.max(0, safeNumber(raw.variableCosts)),
    taxRate: Math.min(100, Math.max(0, safeNumber(raw.taxRate))),
  }
}

export function sanitizeBalanceSheet(raw = {}) {
  return {
    liquidFunds: Math.max(0, safeNumber(raw.liquidFunds)),
    fixedAssets: Math.max(0, safeNumber(raw.fixedAssets)),
    inventory: Math.max(0, safeNumber(raw.inventory)),
    receivables: Math.max(0, safeNumber(raw.receivables)),
    equity: Math.max(0, safeNumber(raw.equity)),
    longTermLoans: Math.max(0, safeNumber(raw.longTermLoans)),
    shortTermLiabilities: Math.max(0, safeNumber(raw.shortTermLiabilities)),
    payables: Math.max(0, safeNumber(raw.payables)),
  }
}

export function sanitizeLoan(raw = {}) {
  const termMonths = Math.max(1, Math.min(360, Math.round(safeNumber(raw.termMonths) || 12)))
  const graceMonths = Math.max(0, Math.min(termMonths - 1, Math.round(safeNumber(raw.graceMonths))))
  return {
    amount: Math.max(0, safeNumber(raw.amount)),
    annualRate: Math.min(200, Math.max(0, safeNumber(raw.annualRate))),
    termMonths,
    paymentType: raw.paymentType === 'differentiated' ? 'differentiated' : 'annuity',
    graceMonths,
  }
}

export function sanitizeProjectInput(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
  const currency = body.currency === 'USD' ? 'USD' : 'UZS'
  const rate = safeNumber(body.exchangeRate)
  const exchangeRate = rate >= 100 && rate <= 1_000_000 ? rate : DEFAULT_EXCHANGE_RATE

  return {
    name: name || 'Жаңа бизнес-план',
    currency,
    exchangeRate,
    businessPlan: sanitizeBusinessPlan(body.businessPlan),
    balanceSheet: sanitizeBalanceSheet(body.balanceSheet),
    loan: sanitizeLoan(body.loan),
  }
}

export function parsePositiveInt(value) {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}
