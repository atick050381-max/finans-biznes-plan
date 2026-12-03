import { DEFAULT_LOCALE, getT } from '../i18n/translations.js'

export const DEFAULT_EXCHANGE_RATE = 12850 // 1 USD = 12 850 UZS

export const CURRENCIES = {
  UZS: {
    code: 'UZS',
    symbol: 'сўм',
    label: 'UZS (Сўм)',
    decimals: 0,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD ($)',
    decimals: 0,
  },
}

export function getCurrencyMeta(currency = 'UZS', locale = DEFAULT_LOCALE) {
  const t = getT(locale)
  if (currency === 'USD') {
    return { code: 'USD', symbol: '$', label: t.currencyUsdLabel, decimals: 0 }
  }
  return { code: 'UZS', symbol: t.currencyUzsSymbol, label: t.currencyUzsLabel, decimals: 0 }
}

export function safeNumber(value) {
  if (value === '' || value === null || value === undefined) return 0
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatMoney(amount, currency = 'UZS', options = {}, locale = DEFAULT_LOCALE) {
  const num = safeNumber(amount)
  const opts = typeof options === 'string' ? {} : options || {}
  const activeLocale = typeof options === 'string' ? options : opts.locale || locale
  const { showSign = false, decimals } = opts
  const isUsd = currency === 'USD'
  const frac = decimals !== undefined ? decimals : isUsd ? (Math.abs(num) < 100 && num % 1 !== 0 ? 2 : 0) : 0

  const absFormatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: frac,
    maximumFractionDigits: frac,
  }).format(Math.abs(num))

  const sign = num < 0 ? '−' : showSign && num > 0 ? '+' : ''

  if (isUsd) {
    return `${sign}$${absFormatted}`
  }
  const t = getT(activeLocale)
  return `${sign}${absFormatted} ${t.currencyUzsSymbol}`
}

export function formatCompactMoney(amount, currency = 'UZS', locale = DEFAULT_LOCALE) {
  const num = safeNumber(amount)
  const abs = Math.abs(num)
  const sign = num < 0 ? '−' : ''

  if (currency === 'USD') {
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
    if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`
    return `${sign}$${Math.round(abs)}`
  }

  const t = getT(locale)
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)} ${t.unitB}`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)} ${t.unitM}`
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)} ${t.unitK}`
  return `${sign}${Math.round(abs)}`
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return `${value.toFixed(decimals)}%`
}

export function formatRatio(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  if (!Number.isFinite(value)) return '∞'
  return value.toFixed(2)
}

export function calculateBusinessPlan(bp, locale = DEFAULT_LOCALE) {
  const t = getT(locale)
  const initialInvestment = Math.max(0, safeNumber(bp.initialInvestment))
  const monthlyRevenue = Math.max(0, safeNumber(bp.monthlyRevenue))
  const fixedCosts = Math.max(0, safeNumber(bp.fixedCosts))
  const variableCosts = Math.max(0, safeNumber(bp.variableCosts))
  const taxRate = Math.min(100, Math.max(0, safeNumber(bp.taxRate)))

  const totalMonthlyCosts = fixedCosts + variableCosts
  const operatingProfit = monthlyRevenue - totalMonthlyCosts
  const monthlyTax = operatingProfit > 0 ? operatingProfit * (taxRate / 100) : 0
  const monthlyNetProfit = operatingProfit - monthlyTax

  const annualRevenue = monthlyRevenue * 12
  const annualCosts = totalMonthlyCosts * 12
  const annualTax = monthlyTax * 12
  const annualNetProfit = monthlyNetProfit * 12

  const profitMargin = monthlyRevenue > 0 ? (monthlyNetProfit / monthlyRevenue) * 100 : 0
  const roiPercent = initialInvestment > 0 ? (annualNetProfit / initialInvestment) * 100 : 0

  let paybackMonths = null
  if (initialInvestment === 0 && monthlyNetProfit >= 0) {
    paybackMonths = 0
  } else if (monthlyNetProfit > 0) {
    paybackMonths = initialInvestment / monthlyNetProfit
  }

  let breakEvenRevenue = null
  if (fixedCosts === 0 && variableCosts <= monthlyRevenue) {
    breakEvenRevenue = 0
  } else if (monthlyRevenue > 0 && variableCosts < monthlyRevenue) {
    const contributionRatio = 1 - variableCosts / monthlyRevenue
    breakEvenRevenue = fixedCosts / contributionRatio
  }

  const safetyMarginPercent =
    breakEvenRevenue !== null && monthlyRevenue > 0
      ? ((monthlyRevenue - breakEvenRevenue) / monthlyRevenue) * 100
      : null

  const totalMonthlyOutflow = totalMonthlyCosts + monthlyTax

  const monthlySeries = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1
    const cumRevenue = monthlyRevenue * month
    const cumExpenses = totalMonthlyOutflow * month
    const cumTotalOutflow = initialInvestment + cumExpenses
    const cumNetCashFlow = monthlyNetProfit * month - initialInvestment
    return {
      month,
      label: `${month}${t.monthSuffix}`,
      revenue: Math.round(monthlyRevenue),
      expenses: Math.round(totalMonthlyOutflow),
      operatingCosts: Math.round(totalMonthlyCosts),
      netProfit: Math.round(monthlyNetProfit),
      cumRevenue: Math.round(cumRevenue),
      cumExpenses: Math.round(cumExpenses),
      cumTotalOutflow: Math.round(cumTotalOutflow),
      cumNetCashFlow: Math.round(cumNetCashFlow),
    }
  })

  return {
    initialInvestment,
    monthlyRevenue,
    fixedCosts,
    variableCosts,
    taxRate,
    totalMonthlyCosts,
    operatingProfit,
    monthlyTax,
    monthlyNetProfit,
    annualRevenue,
    annualCosts,
    annualTax,
    annualNetProfit,
    profitMargin,
    roiPercent,
    paybackMonths,
    breakEvenRevenue,
    safetyMarginPercent,
    monthlySeries,
  }
}

export function calculateBalanceSheet(bs, locale = DEFAULT_LOCALE) {
  const t = getT(locale)
  const liquidFunds = Math.max(0, safeNumber(bs.liquidFunds))
  const fixedAssets = Math.max(0, safeNumber(bs.fixedAssets))
  const inventory = Math.max(0, safeNumber(bs.inventory))
  const receivables = Math.max(0, safeNumber(bs.receivables))

  const equity = Math.max(0, safeNumber(bs.equity))
  const longTermLoans = Math.max(0, safeNumber(bs.longTermLoans))
  const shortTermLiabilities = Math.max(0, safeNumber(bs.shortTermLiabilities))
  const payables = Math.max(0, safeNumber(bs.payables))

  const totalAssets = liquidFunds + fixedAssets + inventory + receivables
  const totalPassives = equity + longTermLoans + shortTermLiabilities + payables
  const difference = totalAssets - totalPassives
  const isEmpty = totalAssets === 0 && totalPassives === 0
  const isBalanced = !isEmpty && Math.abs(difference) < 0.01

  const currentAssets = liquidFunds + inventory + receivables
  const currentLiabilities = shortTermLiabilities + payables
  const totalDebt = longTermLoans + shortTermLiabilities + payables

  let currentRatio = null
  if (currentLiabilities > 0) {
    currentRatio = currentAssets / currentLiabilities
  } else if (currentAssets > 0) {
    currentRatio = Infinity
  }

  let currentRatioStatus = {
    level: 'neutral',
    label: t.bs.statusLabels.neutral,
    note: t.bs.ratioNotes.crNeutral,
  }
  if (currentRatio !== null) {
    if (!Number.isFinite(currentRatio) || currentRatio >= 1.5) {
      currentRatioStatus = {
        level: 'good',
        label: t.bs.statusLabels.good,
        note: !Number.isFinite(currentRatio) ? t.bs.ratioNotes.crNoDebt : t.bs.ratioNotes.crGood,
      }
    } else if (currentRatio >= 1.0) {
      currentRatioStatus = {
        level: 'medium',
        label: t.bs.statusLabels.medium,
        note: t.bs.ratioNotes.crMedium,
      }
    } else {
      currentRatioStatus = {
        level: 'risk',
        label: t.bs.statusLabels.risk,
        note: t.bs.ratioNotes.crRisk,
      }
    }
  }

  const baseCapital = totalAssets > 0 ? totalAssets : totalPassives
  const autonomyRatio = baseCapital > 0 ? equity / baseCapital : null

  let autonomyStatus = {
    level: 'neutral',
    label: t.bs.statusLabels.neutral,
    note: t.bs.ratioNotes.autoNeutral,
  }
  if (autonomyRatio !== null) {
    if (autonomyRatio >= 0.5) {
      autonomyStatus = {
        level: 'good',
        label: t.bs.statusLabels.good,
        note: t.bs.ratioNotes.autoGood,
      }
    } else if (autonomyRatio >= 0.3) {
      autonomyStatus = {
        level: 'medium',
        label: t.bs.statusLabels.medium,
        note: t.bs.ratioNotes.autoMedium,
      }
    } else {
      autonomyStatus = {
        level: 'risk',
        label: t.bs.statusLabels.risk,
        note: t.bs.ratioNotes.autoRisk,
      }
    }
  }

  return {
    liquidFunds,
    fixedAssets,
    inventory,
    receivables,
    equity,
    longTermLoans,
    shortTermLiabilities,
    payables,
    totalAssets,
    totalPassives,
    difference,
    isEmpty,
    isBalanced,
    currentAssets,
    currentLiabilities,
    totalDebt,
    currentRatio,
    currentRatioStatus,
    autonomyRatio,
    autonomyStatus,
  }
}

export function calculateLoanSchedule(loan) {
  const amount = Math.max(0, safeNumber(loan.amount))
  const annualRate = Math.min(200, Math.max(0, safeNumber(loan.annualRate)))
  const rawTerm = Math.round(safeNumber(loan.termMonths))
  const termMonths = amount > 0 ? Math.max(1, Math.min(360, rawTerm || 1)) : Math.max(0, Math.min(360, rawTerm))
  const paymentType = loan.paymentType === 'differentiated' ? 'differentiated' : 'annuity'
  const rawGrace = Math.round(safeNumber(loan.graceMonths))
  const graceMonths = termMonths > 1 ? Math.max(0, Math.min(termMonths - 1, rawGrace)) : 0

  if (amount <= 0 || termMonths <= 0) {
    return {
      amount,
      annualRate,
      termMonths,
      paymentType,
      graceMonths,
      averageMonthlyPayment: 0,
      firstRepayment: 0,
      lastRepayment: 0,
      totalInterest: 0,
      totalPayment: 0,
      overpaymentPercent: 0,
      schedule: [],
    }
  }

  const monthlyRate = annualRate / 100 / 12
  const repayMonths = termMonths - graceMonths
  const schedule = []
  let balance = amount

  let annuityPayment = 0
  if (paymentType === 'annuity') {
    if (monthlyRate === 0) {
      annuityPayment = amount / repayMonths
    } else {
      const factor = Math.pow(1 + monthlyRate, repayMonths)
      annuityPayment = (amount * (monthlyRate * factor)) / (factor - 1)
    }
  }

  const diffBasePrincipal = amount / repayMonths

  let totalPayment = 0
  let totalInterest = 0

  for (let m = 1; m <= termMonths; m++) {
    const isGrace = m <= graceMonths
    const interest = balance * monthlyRate
    let principal = 0
    let payment = 0

    if (isGrace) {
      principal = 0
      payment = interest
    } else if (paymentType === 'annuity') {
      if (m === termMonths) {
        principal = balance
        payment = principal + interest
      } else {
        principal = Math.min(balance, Math.max(0, annuityPayment - interest))
        payment = principal + interest
      }
    } else {
      principal = m === termMonths ? balance : Math.min(balance, diffBasePrincipal)
      payment = principal + interest
    }

    balance = Math.max(0, balance - principal)
    if (balance < 0.005) balance = 0

    totalPayment += payment
    totalInterest += interest

    schedule.push({
      month: m,
      isGrace,
      payment,
      principal,
      interest,
      remainingBalance: balance,
    })
  }

  const averageMonthlyPayment = totalPayment / termMonths
  const firstRepayment = schedule[graceMonths]?.payment ?? schedule[0]?.payment ?? 0
  const lastRepayment = schedule[schedule.length - 1]?.payment ?? 0
  const overpaymentPercent = amount > 0 ? (totalInterest / amount) * 100 : 0

  return {
    amount,
    annualRate,
    termMonths,
    paymentType,
    graceMonths,
    averageMonthlyPayment,
    firstRepayment,
    lastRepayment,
    totalInterest,
    totalPayment,
    overpaymentPercent,
    schedule,
  }
}
