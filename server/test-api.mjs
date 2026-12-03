import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Use an isolated temporary SQLite database for automated API tests
const tmpDb = path.join(os.tmpdir(), `finans-test-${Date.now()}.db`)
process.env.FINANS_DB_PATH = tmpDb

const { createApp } = await import('./index.js')
const { db } = await import('./db.js')

const app = createApp()
const server = app.listen(0)
const port = server.address().port
const base = `http://127.0.0.1:${port}`

async function req(p, opts = {}) {
  const res = await fetch(`${base}${p}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  })
  const text = await res.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
    // non-json (e.g. CSV)
  }
  return { status: res.status, json, text, headers: res.headers }
}

try {
  // 1. Health check
  const health = await req('/api/health')
  assert.equal(health.status, 200)
  assert.equal(health.json.status, 'ok')
  assert.equal(health.json.database, 'sqlite')
  assert.ok(health.json.counts.users >= 1)

  // 1b. Bank exchange rates (USD, EUR, RUB, KZT, JPY)
  const ratesRes = await req('/api/rates')
  assert.equal(ratesRes.status, 200)
  assert.deepEqual(
    ratesRes.json.rates.map((r) => r.code),
    ['USD', 'EUR', 'RUB', 'KZT', 'JPY'],
  )
  assert.ok(ratesRes.json.rates.every((r) => r.rate > 0))

  // 2. Unauthorized guard
  const unauth = await req('/api/projects')
  assert.equal(unauth.status, 401)

  // 3. Server-side calculation
  const calcRes = await req('/api/calculate/all', {
    method: 'POST',
    body: JSON.stringify({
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
    }),
  })
  assert.equal(calcRes.status, 200)
  assert.equal(calcRes.json.businessPlan.monthlyNetProfit, 29040000)
  assert.equal(calcRes.json.balanceSheet.isBalanced, true)
  assert.equal(calcRes.json.loan.schedule.length, 24)
  assert.equal(calcRes.json.dscr, 3.92)

  // 4. Demo login + seeded projects
  const demo = await req('/api/auth/demo', { method: 'POST' })
  assert.equal(demo.status, 200)
  assert.ok(demo.json.token)
  const demoAuth = { Authorization: `Bearer ${demo.json.token}` }

  const demoProjects = await req('/api/projects', { headers: demoAuth })
  assert.equal(demoProjects.status, 200)
  assert.equal(demoProjects.json.projects.length, 2)

  // 5. Register + duplicate rejection + login
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Тест Пайдаланыўшы',
      email: 'testuser@example.uz',
      password: 'Password123',
    }),
  })
  assert.equal(reg.status, 201)
  assert.ok(reg.json.token)

  const dup = await req('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Тест 2',
      email: 'testuser@example.uz',
      password: 'Password123',
    }),
  })
  assert.equal(dup.status, 409)

  const login = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'testuser@example.uz', password: 'Password123' }),
  })
  assert.equal(login.status, 200)
  const authHeader = { Authorization: `Bearer ${login.json.token}` }

  // 6. Create, Update, Snapshot, Restore, Export, Delete Project
  const created = await req('/api/projects', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      name: '«Қараөзек Агро» ЖШЖ',
      currency: 'UZS',
      businessPlan: {
        initialInvestment: 100000000,
        monthlyRevenue: 50000000,
        fixedCosts: 15000000,
        variableCosts: 15000000,
        taxRate: 12,
      },
      balanceSheet: {
        liquidFunds: 50000000,
        fixedAssets: 50000000,
        inventory: 0,
        receivables: 0,
        equity: 100000000,
        longTermLoans: 0,
        shortTermLiabilities: 0,
        payables: 0,
      },
      loan: { amount: 50000000, annualRate: 20, termMonths: 12, paymentType: 'annuity', graceMonths: 0 },
    }),
  })
  assert.equal(created.status, 201)
  const pid = created.json.project.id

  const snap = await req(`/api/projects/${pid}/snapshots`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ label: '1-квартал нусқасы' }),
  })
  assert.equal(snap.status, 201)
  const sid = snap.json.snapshot.id

  const updated = await req(`/api/projects/${pid}`, {
    method: 'PUT',
    headers: authHeader,
    body: JSON.stringify({
      businessPlan: {
        initialInvestment: 100000000,
        monthlyRevenue: 80000000,
        fixedCosts: 15000000,
        variableCosts: 15000000,
        taxRate: 12,
      },
    }),
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.project.businessPlan.monthlyRevenue, 80000000)

  const restored = await req(`/api/projects/${pid}/snapshots/${sid}/restore`, {
    method: 'POST',
    headers: authHeader,
  })
  assert.equal(restored.status, 200)
  assert.equal(restored.json.project.businessPlan.monthlyRevenue, 50000000)

  const csvRes = await req(`/api/projects/${pid}/export/csv`, { headers: authHeader })
  assert.equal(csvRes.status, 200)
  assert.ok(csvRes.text.includes('Қараөзек Агро'))

  const jsonRes = await req(`/api/projects/${pid}/export/json`, { headers: authHeader })
  assert.equal(jsonRes.status, 200)
  assert.equal(jsonRes.json.project.id, pid)

  // Ownership isolation check: demo user cannot access testuser's project
  const forbidden = await req(`/api/projects/${pid}`, { headers: demoAuth })
  assert.equal(forbidden.status, 404)

  const del = await req(`/api/projects/${pid}`, { method: 'DELETE', headers: authHeader })
  assert.equal(del.status, 200)
  assert.equal(del.json.deleted, true)

  console.log('ALL 12 BACKEND API INTEGRATION TESTS PASSED!')
} finally {
  server.close()
  await db.close()
  try {
    fs.rmSync(tmpDb, { force: true })
    fs.rmSync(`${tmpDb}-wal`, { force: true })
    fs.rmSync(`${tmpDb}-shm`, { force: true })
  } catch {
    // ignore cleanup issues on Windows file handle timing
  }
}
