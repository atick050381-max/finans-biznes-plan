import * as XLSX from 'xlsx'
import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'
import { formatMoney, formatPercent, formatRatio } from './finance'
import { DEFAULT_LOCALE, getT } from '../i18n/translations'

function getDateStamp() {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function rowsToCsv(rows) {
  const escaped = rows.map((row) =>
    row
      .map((cell) => {
        const str = String(cell ?? '')
        if (str.includes('"') || str.includes(';') || str.includes(',') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`
        }
        return str
      })
      .join(';'),
  )
  return '\uFEFF' + escaped.join('\r\n')
}

function buildBusinessPlanRows(bpCalc, currency, locale = DEFAULT_LOCALE) {
  const t = getT(locale)
  const fm = (v) => formatMoney(v, currency, locale)
  return [
    [t.exp.bpHeader, `${t.exp.currency}: ${currency}`, `${t.exp.date}: ${getDateStamp()}`],
    [],
    [t.exp.indicator, t.exp.value, t.exp.note],
    [t.bp.investment, Math.round(bpCalc.initialInvestment), fm(bpCalc.initialInvestment)],
    [t.bp.revenue, Math.round(bpCalc.monthlyRevenue), fm(bpCalc.monthlyRevenue)],
    [t.bp.fixedCosts, Math.round(bpCalc.fixedCosts), fm(bpCalc.fixedCosts)],
    [t.bp.variableCosts, Math.round(bpCalc.variableCosts), fm(bpCalc.variableCosts)],
    [`${t.bp.taxRate} (%)`, bpCalc.taxRate, `${bpCalc.taxRate}%`],
    [t.bp.monthlyTax(bpCalc.taxRate), Math.round(bpCalc.monthlyTax), fm(bpCalc.monthlyTax)],
    [t.dash.monthlyNetProfit, Math.round(bpCalc.monthlyNetProfit), fm(bpCalc.monthlyNetProfit)],
    [`${t.bp.netProfitCard} (${t.exp.annualCol})`, Math.round(bpCalc.annualNetProfit), fm(bpCalc.annualNetProfit)],
    [t.bp.roiCard, Number(bpCalc.roiPercent.toFixed(1)), formatPercent(bpCalc.roiPercent)],
    [
      t.bp.paybackCard,
      bpCalc.paybackMonths !== null ? Number(bpCalc.paybackMonths.toFixed(1)) : t.dash.notRecoverable,
      bpCalc.paybackMonths !== null ? `${bpCalc.paybackMonths.toFixed(1)} ${t.monthWord}` : t.dash.notRecoverable,
    ],
    [
      t.bp.bepCard,
      bpCalc.breakEvenRevenue !== null ? Math.round(bpCalc.breakEvenRevenue) : t.bp.unreachable,
      bpCalc.breakEvenRevenue !== null ? fm(bpCalc.breakEvenRevenue) : t.bp.unreachable,
    ],
    [],
    [t.exp.dynamics12],
    [t.loan.colMonth, t.bp.lineMonRev, t.bp.lineMonExp, t.bp.lineMonProfit, t.bp.lineCumRev, t.bp.lineCumCash],
    ...bpCalc.monthlySeries.map((row) => [
      row.label,
      row.revenue,
      row.expenses,
      row.netProfit,
      row.cumRevenue,
      row.cumNetCashFlow,
    ]),
  ]
}

function buildBalanceRows(bsCalc, currency, locale = DEFAULT_LOCALE) {
  const t = getT(locale)
  const fm = (v) => formatMoney(v, currency, locale)
  return [
    [t.exp.bsHeader, `${t.exp.currency}: ${currency}`, `${t.exp.date}: ${getDateStamp()}`],
    [],
    [t.bs.assetsHeader, t.dash.chartSumLabel, t.bs.passivesHeader, t.dash.chartSumLabel],
    [t.bs.liquidFunds, Math.round(bsCalc.liquidFunds), t.bs.equity, Math.round(bsCalc.equity)],
    [t.bs.fixedAssets, Math.round(bsCalc.fixedAssets), t.bs.longTermLoans, Math.round(bsCalc.longTermLoans)],
    [t.bs.inventory, Math.round(bsCalc.inventory), t.bs.shortTermLiabilities, Math.round(bsCalc.shortTermLiabilities)],
    [t.bs.receivables, Math.round(bsCalc.receivables), t.bs.payables, Math.round(bsCalc.payables)],
    [t.bs.totalAssets, Math.round(bsCalc.totalAssets), t.bs.totalPassives, Math.round(bsCalc.totalPassives)],
    [],
    [
      t.exp.balanceStatus,
      bsCalc.isBalanced
        ? t.exp.balancedVal
        : `${t.exp.diffPrefix} ${fm(Math.abs(bsCalc.difference))}`,
    ],
    [],
    [t.exp.ratiosHeader, t.exp.value, t.exp.ratingCol, t.exp.conclusionCol],
    [
      t.bs.currentRatioTitle,
      formatRatio(bsCalc.currentRatio),
      bsCalc.currentRatioStatus.label,
      bsCalc.currentRatioStatus.note,
    ],
    [
      t.bs.autonomyTitle,
      bsCalc.autonomyRatio !== null ? `${(bsCalc.autonomyRatio * 100).toFixed(1)}%` : '—',
      bsCalc.autonomyStatus.label,
      bsCalc.autonomyStatus.note,
    ],
  ]
}

function buildLoanRows(loanCalc, currency, locale = DEFAULT_LOCALE) {
  const t = getT(locale)
  const fm = (v) => formatMoney(v, currency, locale)
  return [
    [t.exp.loanHeader, `${t.exp.currency}: ${currency}`, `${t.exp.date}: ${getDateStamp()}`],
    [],
    [t.loan.amount, Math.round(loanCalc.amount), fm(loanCalc.amount)],
    [`${t.loan.annualRate} (%)`, loanCalc.annualRate, `${loanCalc.annualRate}%`],
    [`${t.loan.term} (${t.monthWord})`, loanCalc.termMonths, `${loanCalc.termMonths} ${t.monthWord}`],
    [t.loan.paymentType, loanCalc.paymentType === 'annuity' ? t.loan.annuityShort : t.loan.diffShort],
    [t.loan.gracePeriod, loanCalc.graceMonths, `${loanCalc.graceMonths} ${t.monthWord}`],
    [t.loan.avgMonthly, Math.round(loanCalc.averageMonthlyPayment), fm(loanCalc.averageMonthlyPayment)],
    [t.loan.totalInterest, Math.round(loanCalc.totalInterest), fm(loanCalc.totalInterest)],
    [t.loan.totalRepay, Math.round(loanCalc.totalPayment), fm(loanCalc.totalPayment)],
    [],
    [t.loan.colMonth, t.loan.colPayment, t.loan.colPrincipal, t.loan.colInterest, t.loan.colBalance, t.exp.periodCol],
    ...loanCalc.schedule.map((row) => [
      row.month,
      Math.round(row.payment),
      Math.round(row.principal),
      Math.round(row.interest),
      Math.round(row.remainingBalance),
      row.isGrace ? t.exp.gracePeriodVal : t.exp.regularPeriodVal,
    ]),
  ]
}

export function exportSectionExcel(section, { bpCalc, bsCalc, loanCalc, currency, locale = DEFAULT_LOCALE }) {
  const t = getT(locale)
  const wb = XLSX.utils.book_new()
  const stamp = getDateStamp()

  if (section === 'business' || section === 'all') {
    const ws = XLSX.utils.aoa_to_sheet(buildBusinessPlanRows(bpCalc, currency, locale))
    ws['!cols'] = [{ wch: 36 }, { wch: 20 }, { wch: 24 }, { wch: 20 }, { wch: 22 }, { wch: 22 }]
    XLSX.utils.book_append_sheet(wb, ws, t.exp.sheetBp.slice(0, 31))
  }

  if (section === 'balance' || section === 'all') {
    const ws = XLSX.utils.aoa_to_sheet(buildBalanceRows(bsCalc, currency, locale))
    ws['!cols'] = [{ wch: 34 }, { wch: 20 }, { wch: 34 }, { wch: 46 }]
    XLSX.utils.book_append_sheet(wb, ws, t.exp.sheetBs.slice(0, 31))
  }

  if (section === 'loan' || section === 'all') {
    const ws = XLSX.utils.aoa_to_sheet(buildLoanRows(loanCalc, currency, locale))
    ws['!cols'] = [{ wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 22 }]
    XLSX.utils.book_append_sheet(wb, ws, t.exp.sheetLoan.slice(0, 31))
  }

  const names = {
    business: `biznes-plan-roi-${stamp}.xlsx`,
    balance: `balance-sheet-${stamp}.xlsx`,
    loan: `credit-schedule-${stamp}.xlsx`,
    all: `financial-report-${stamp}.xlsx`,
  }

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  downloadBlob(
    new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    names[section] || `report-${stamp}.xlsx`,
  )
}

export function exportSectionCsv(section, { bpCalc, bsCalc, loanCalc, currency, locale = DEFAULT_LOCALE }) {
  const stamp = getDateStamp()
  let rows = []

  if (section === 'business') {
    rows = buildBusinessPlanRows(bpCalc, currency, locale)
  } else if (section === 'balance') {
    rows = buildBalanceRows(bsCalc, currency, locale)
  } else if (section === 'loan') {
    rows = buildLoanRows(loanCalc, currency, locale)
  } else {
    rows = [
      ...buildBusinessPlanRows(bpCalc, currency, locale),
      [],
      ['===================================='],
      [],
      ...buildBalanceRows(bsCalc, currency, locale),
      [],
      ['===================================='],
      [],
      ...buildLoanRows(loanCalc, currency, locale),
    ]
  }

  const csv = rowsToCsv(rows)
  const names = {
    business: `biznes-plan-roi-${stamp}.csv`,
    balance: `balance-sheet-${stamp}.csv`,
    loan: `credit-schedule-${stamp}.csv`,
    all: `financial-report-${stamp}.csv`,
  }

  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), names[section] || `report-${stamp}.csv`)
}

function buildPrintableHtml(section, { bpCalc, bsCalc, loanCalc, currency, companyName, locale = DEFAULT_LOCALE }) {
  const t = getT(locale)
  const cur = currency
  const stamp = getDateStamp()
  const fm = (v) => formatMoney(v, cur, locale)

  const bpBlock = `
    <div style="margin-bottom:24px;">
      <h2 style="font-size:15px;font-weight:700;color:#0F2342;border-bottom:2px solid #0D9468;padding-bottom:6px;margin:0 0 12px 0;">
        1. ${t.bp.title}
      </h2>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.dash.monthlyNetProfit}</div>
          <div style="font-size:14px;font-weight:700;color:${bpCalc.monthlyNetProfit >= 0 ? '#059669' : '#DC2626'};margin-top:3px;">${fm(bpCalc.monthlyNetProfit)}</div>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.bp.roiCard}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2342;margin-top:3px;">${formatPercent(bpCalc.roiPercent)}</div>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.bp.paybackCard}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2342;margin-top:3px;">${bpCalc.paybackMonths !== null ? `${bpCalc.paybackMonths.toFixed(1)} ${t.monthWord}` : t.dash.notRecoverable}</div>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.bp.bepCard}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2342;margin-top:3px;">${bpCalc.breakEvenRevenue !== null ? fm(bpCalc.breakEvenRevenue) : '—'}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11px;">
        <thead>
          <tr style="background:#0F2342;color:#FFFFFF;">
            <th style="text-align:left;padding:7px 10px;">${t.exp.indicator}</th>
            <th style="text-align:right;padding:7px 10px;">${t.exp.monthlyCol}</th>
            <th style="text-align:right;padding:7px 10px;">${t.exp.annualCol}</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid #E2E8F0;"><td style="padding:6px 10px;">${t.bp.investment}</td><td style="text-align:right;padding:6px 10px;">—</td><td style="text-align:right;padding:6px 10px;font-weight:600;">${fm(bpCalc.initialInvestment)}</td></tr>
          <tr style="border-bottom:1px solid #E2E8F0;background:#F8FAFC;"><td style="padding:6px 10px;">${t.dash.chartRevenue}</td><td style="text-align:right;padding:6px 10px;">${fm(bpCalc.monthlyRevenue)}</td><td style="text-align:right;padding:6px 10px;">${fm(bpCalc.annualRevenue)}</td></tr>
          <tr style="border-bottom:1px solid #E2E8F0;"><td style="padding:6px 10px;">${t.bp.totalMonthlyCosts}</td><td style="text-align:right;padding:6px 10px;">${fm(bpCalc.totalMonthlyCosts)}</td><td style="text-align:right;padding:6px 10px;">${fm(bpCalc.annualCosts)}</td></tr>
          <tr style="border-bottom:1px solid #E2E8F0;background:#F8FAFC;"><td style="padding:6px 10px;">${t.bp.monthlyTax(bpCalc.taxRate)}</td><td style="text-align:right;padding:6px 10px;">${fm(bpCalc.monthlyTax)}</td><td style="text-align:right;padding:6px 10px;">${fm(bpCalc.annualTax)}</td></tr>
          <tr style="background:#ECFDF5;font-weight:700;"><td style="padding:7px 10px;color:#065F46;">${t.bp.netProfitCard}</td><td style="text-align:right;padding:7px 10px;color:#065F46;">${fm(bpCalc.monthlyNetProfit)}</td><td style="text-align:right;padding:7px 10px;color:#065F46;">${fm(bpCalc.annualNetProfit)}</td></tr>
        </tbody>
      </table>
    </div>
  `

  const bsBlock = `
    <div style="margin-bottom:24px;">
      <h2 style="font-size:15px;font-weight:700;color:#0F2342;border-bottom:2px solid #0D9468;padding-bottom:6px;margin:0 0 12px 0;">
        2. ${t.bs.title}
      </h2>
      <div style="padding:8px 12px;border-radius:8px;margin-bottom:12px;font-size:11px;font-weight:600;background:${bsCalc.isBalanced ? '#ECFDF5' : '#FEF2F2'};color:${bsCalc.isBalanced ? '#065F46' : '#991B1B'};border:1px solid ${bsCalc.isBalanced ? '#A7F3D0' : '#FECACA'};">
        ${bsCalc.isBalanced ? t.bs.balancedTitle : `${t.bs.unbalancedTitle} — ${t.exp.diffPrefix} ${fm(Math.abs(bsCalc.difference))}`}
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:12px;">
        <thead>
          <tr style="background:#0F2342;color:#FFFFFF;">
            <th style="text-align:left;padding:7px 10px;">${t.bs.assetsHeader}</th>
            <th style="text-align:right;padding:7px 10px;">${t.dash.chartSumLabel}</th>
            <th style="text-align:left;padding:7px 10px;">${t.bs.passivesHeader}</th>
            <th style="text-align:right;padding:7px 10px;">${t.dash.chartSumLabel}</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid #E2E8F0;"><td style="padding:6px 10px;">${t.bs.liquidFunds}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.liquidFunds)}</td><td style="padding:6px 10px;">${t.bs.equity}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.equity)}</td></tr>
          <tr style="border-bottom:1px solid #E2E8F0;background:#F8FAFC;"><td style="padding:6px 10px;">${t.bs.fixedAssets}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.fixedAssets)}</td><td style="padding:6px 10px;">${t.bs.longTermLoans}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.longTermLoans)}</td></tr>
          <tr style="border-bottom:1px solid #E2E8F0;"><td style="padding:6px 10px;">${t.bs.inventory}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.inventory)}</td><td style="padding:6px 10px;">${t.bs.shortTermLiabilities}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.shortTermLiabilities)}</td></tr>
          <tr style="border-bottom:1px solid #E2E8F0;background:#F8FAFC;"><td style="padding:6px 10px;">${t.bs.receivables}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.receivables)}</td><td style="padding:6px 10px;">${t.bs.payables}</td><td style="text-align:right;padding:6px 10px;">${fm(bsCalc.payables)}</td></tr>
          <tr style="background:#EFF6FF;font-weight:700;"><td style="padding:7px 10px;">${t.bs.totalAssets}</td><td style="text-align:right;padding:7px 10px;">${fm(bsCalc.totalAssets)}</td><td style="padding:7px 10px;">${t.bs.totalPassives}</td><td style="text-align:right;padding:7px 10px;">${fm(bsCalc.totalPassives)}</td></tr>
        </tbody>
      </table>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:11px;">
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="color:#64748B;">${t.bs.currentRatioTitle}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2342;margin:3px 0;">${formatRatio(bsCalc.currentRatio)} — ${bsCalc.currentRatioStatus.label}</div>
          <div style="font-size:10px;color:#475569;">${bsCalc.currentRatioStatus.note}</div>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="color:#64748B;">${t.bs.autonomyTitle}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2342;margin:3px 0;">${bsCalc.autonomyRatio !== null ? `${(bsCalc.autonomyRatio * 100).toFixed(1)}%` : '—'} — ${bsCalc.autonomyStatus.label}</div>
          <div style="font-size:10px;color:#475569;">${bsCalc.autonomyStatus.note}</div>
        </div>
      </div>
    </div>
  `

  const loanRowsHtml = loanCalc.schedule
    .slice(0, 36)
    .map(
      (r, i) => `
      <tr style="border-bottom:1px solid #E2E8F0;${i % 2 === 1 ? 'background:#F8FAFC;' : ''}">
        <td style="padding:5px 8px;">${r.month}${r.isGrace ? ` (${t.loan.graceBadge})` : ''}</td>
        <td style="text-align:right;padding:5px 8px;font-weight:600;">${fm(r.payment)}</td>
        <td style="text-align:right;padding:5px 8px;">${fm(r.principal)}</td>
        <td style="text-align:right;padding:5px 8px;">${fm(r.interest)}</td>
        <td style="text-align:right;padding:5px 8px;">${fm(r.remainingBalance)}</td>
      </tr>`,
    )
    .join('')

  const loanBlock = `
    <div style="margin-bottom:12px;">
      <h2 style="font-size:15px;font-weight:700;color:#0F2342;border-bottom:2px solid #0D9468;padding-bottom:6px;margin:0 0 12px 0;">
        3. ${t.loan.title}
      </h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px;">
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.loan.avgMonthly}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2342;margin-top:3px;">${fm(loanCalc.averageMonthlyPayment)}</div>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.loan.totalInterest}</div>
          <div style="font-size:14px;font-weight:700;color:#B45309;margin-top:3px;">${fm(loanCalc.totalInterest)}</div>
        </div>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;">
          <div style="font-size:10px;color:#64748B;">${t.loan.totalRepay}</div>
          <div style="font-size:14px;font-weight:700;color:#059669;margin-top:3px;">${fm(loanCalc.totalPayment)}</div>
        </div>
      </div>
      <div style="font-size:10px;color:#475569;margin-bottom:10px;">
        ${t.loan.amount}: <strong>${fm(loanCalc.amount)}</strong> · ${t.loan.annualRate}: <strong>${loanCalc.annualRate}%</strong> · ${t.loan.term}: <strong>${loanCalc.termMonths} ${t.monthWord}</strong> · ${t.loan.paymentType}: <strong>${loanCalc.paymentType === 'annuity' ? t.loan.annuityShort : t.loan.diffShort}</strong> · ${t.loan.gracePeriod}: <strong>${loanCalc.graceMonths} ${t.monthWord}</strong>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:10px;">
        <thead>
          <tr style="background:#0F2342;color:#FFFFFF;">
            <th style="text-align:left;padding:6px 8px;">${t.loan.colMonth}</th>
            <th style="text-align:right;padding:6px 8px;">${t.loan.colPayment}</th>
            <th style="text-align:right;padding:6px 8px;">${t.loan.colPrincipal}</th>
            <th style="text-align:right;padding:6px 8px;">${t.loan.colInterest}</th>
            <th style="text-align:right;padding:6px 8px;">${t.loan.colBalance}</th>
          </tr>
        </thead>
        <tbody>${loanRowsHtml}</tbody>
      </table>
      ${loanCalc.schedule.length > 36 ? `<div style="font-size:10px;color:#64748B;margin-top:6px;">${t.exp.pdfLimitNote(loanCalc.schedule.length)}</div>` : ''}
    </div>
  `

  let bodyContent = ''
  if (section === 'business') bodyContent = bpBlock
  else if (section === 'balance') bodyContent = bsBlock
  else if (section === 'loan') bodyContent = loanBlock
  else bodyContent = `${bpBlock}${bsBlock}${loanBlock}`

  return `
    <div style="width:794px;padding:34px 38px;background:#FFFFFF;color:#0F2342;font-family:Inter,Arial,sans-serif;box-sizing:border-box;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0F2342;padding-bottom:12px;margin-bottom:20px;">
        <div>
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#0D9468;font-weight:700;">${t.appTitle}</div>
          <h1 style="font-size:20px;font-weight:800;margin:4px 0 0 0;color:#0F2342;">${companyName || t.exp.defaultCompany}</h1>
        </div>
        <div style="text-align:right;font-size:11px;color:#475569;">
          <div>${t.exp.date}: <strong>${stamp}</strong></div>
          <div>${t.exp.currency}: <strong>${cur}</strong></div>
        </div>
      </div>
      ${bodyContent}
      <div style="margin-top:20px;padding-top:10px;border-top:1px solid #E2E8F0;font-size:9px;color:#94A3B8;display:flex;justify-content:space-between;">
        <span>${t.exp.pdfFooter}</span>
        <span>${stamp}</span>
      </div>
    </div>
  `
}

export async function exportSectionPdf(section, payload) {
  const stamp = getDateStamp()
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-10000px'
  container.style.top = '0'
  container.style.zIndex = '-1'
  container.innerHTML = buildPrintableHtml(section, payload)
  document.body.appendChild(container)

  try {
    const target = container.firstElementChild
    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FFFFFF',
    })

    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()
    const imgWidth = pdfWidth
    const imgHeight = (canvas.height * imgWidth) / canvas.width

    let heightLeft = imgHeight
    let position = 0

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= pdfHeight

    while (heightLeft > 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pdfHeight
    }

    const names = {
      business: `biznes-plan-roi-${stamp}.pdf`,
      balance: `balance-sheet-${stamp}.pdf`,
      loan: `credit-schedule-${stamp}.pdf`,
      all: `financial-report-${stamp}.pdf`,
    }
    pdf.save(names[section] || `report-${stamp}.pdf`)
  } finally {
    document.body.removeChild(container)
  }
}
