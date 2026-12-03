import { DEFAULT_EXCHANGE_RATE, safeNumber } from './finance'

export const STORAGE_KEY = 'finans_biznes_plan_kaa_v1'

export const DEMO_DATA_UZS = {
  businessPlan: {
    initialInvestment: 280000000,
    monthlyRevenue: 115000000,
    fixedCosts: 34000000,
    variableCosts: 48000000,
    taxRate: 12,
  },
  balanceSheet: {
    liquidFunds: 85000000,
    fixedAssets: 220000000,
    inventory: 65000000,
    receivables: 40000000,
    equity: 240000000,
    longTermLoans: 105000000,
    shortTermLiabilities: 35000000,
    payables: 30000000,
  },
  loan: {
    amount: 140000000,
    annualRate: 22,
    termMonths: 24,
    paymentType: 'annuity',
    graceMonths: 3,
  },
}

export const EMPTY_DATA = {
  businessPlan: {
    initialInvestment: 0,
    monthlyRevenue: 0,
    fixedCosts: 0,
    variableCosts: 0,
    taxRate: 12,
  },
  balanceSheet: {
    liquidFunds: 0,
    fixedAssets: 0,
    inventory: 0,
    receivables: 0,
    equity: 0,
    longTermLoans: 0,
    shortTermLiabilities: 0,
    payables: 0,
  },
  loan: {
    amount: 0,
    annualRate: 0,
    termMonths: 12,
    paymentType: 'annuity',
    graceMonths: 0,
  },
}

export const DEFAULT_STATE = {
  currency: 'UZS',
  exchangeRate: DEFAULT_EXCHANGE_RATE,
  activeTab: 'dashboard',
  companyName: '«Арал Саўда» ЖШЖ',
  ...DEMO_DATA_UZS,
}

function convertAmount(value, fromCurrency, toCurrency, rate) {
  const num = safeNumber(value)
  if (num === 0 || fromCurrency === toCurrency) return num
  if (fromCurrency === 'UZS' && toCurrency === 'USD') {
    return Math.round(num / rate)
  }
  return Math.round(num * rate)
}

export function convertStateCurrency(state, targetCurrency) {
  const from = state.currency
  const rate = safeNumber(state.exchangeRate) || DEFAULT_EXCHANGE_RATE
  if (from === targetCurrency) return state

  const c = (val) => convertAmount(val, from, targetCurrency, rate)

  return {
    ...state,
    currency: targetCurrency,
    businessPlan: {
      ...state.businessPlan,
      initialInvestment: c(state.businessPlan.initialInvestment),
      monthlyRevenue: c(state.businessPlan.monthlyRevenue),
      fixedCosts: c(state.businessPlan.fixedCosts),
      variableCosts: c(state.businessPlan.variableCosts),
    },
    balanceSheet: {
      liquidFunds: c(state.balanceSheet.liquidFunds),
      fixedAssets: c(state.balanceSheet.fixedAssets),
      inventory: c(state.balanceSheet.inventory),
      receivables: c(state.balanceSheet.receivables),
      equity: c(state.balanceSheet.equity),
      longTermLoans: c(state.balanceSheet.longTermLoans),
      shortTermLiabilities: c(state.balanceSheet.shortTermLiabilities),
      payables: c(state.balanceSheet.payables),
    },
    loan: {
      ...state.loan,
      amount: c(state.loan.amount),
    },
  }
}

export function getDemoDataForCurrency(currency, exchangeRate = DEFAULT_EXCHANGE_RATE) {
  const base = {
    currency: 'UZS',
    exchangeRate,
    ...DEMO_DATA_UZS,
  }
  if (currency === 'USD') {
    const converted = convertStateCurrency(base, 'USD')
    return {
      businessPlan: converted.businessPlan,
      balanceSheet: converted.balanceSheet,
      loan: converted.loan,
    }
  }
  return structuredClone(DEMO_DATA_UZS)
}

export function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_STATE)
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_STATE,
      ...parsed,
      businessPlan: { ...DEFAULT_STATE.businessPlan, ...(parsed.businessPlan || {}) },
      balanceSheet: { ...DEFAULT_STATE.balanceSheet, ...(parsed.balanceSheet || {}) },
      loan: { ...DEFAULT_STATE.loan, ...(parsed.loan || {}) },
    }
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}
