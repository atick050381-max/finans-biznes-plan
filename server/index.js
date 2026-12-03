import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import {
  DB_PROVIDER,
  DEMO_USER_EMAIL,
  STARTER_PROJECTS,
  computeProjectSummary,
  createStarterProjectForUser,
  db,
  ensureDbReady,
  nowUtc,
  seedDemoAccount,
  serializeProjectRow,
  serializeSnapshotRow,
} from './db.js'
import { requireAuth, signToken } from './auth.js'
import { getServerMsg } from './messages.js'
import { getAllBankRates, getUsdToUzsRate } from './rates.js'
import {
  parsePositiveInt,
  sanitizeBalanceSheet,
  sanitizeBusinessPlan,
  sanitizeLoan,
  sanitizeProjectInput,
  validateEmail,
} from './validation.js'
import {
  calculateBalanceSheet,
  calculateBusinessPlan,
  calculateLoanSchedule,
} from '../src/utils/finance.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DIST_DIR = path.resolve(__dirname, '..', 'dist')

const PORT = Number(process.env.PORT || 4000)

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '1mb' }))

  // Ensure DB schema & starter demo seed are initialized before handling any API request
  app.use('/api', async (_req, _res, next) => {
    try {
      await ensureDbReady()
      next()
    } catch (err) {
      next(err)
    }
  })

  // Health Check
  app.get('/api/health', async (_req, res) => {
    const [uRow, pRow, sRow] = await Promise.all([
      db.get('SELECT COUNT(*) AS c FROM users'),
      db.get('SELECT COUNT(*) AS c FROM projects'),
      db.get('SELECT COUNT(*) AS c FROM project_snapshots'),
    ])
    res.json({
      status: 'ok',
      service: 'finans-biznes-plan-api',
      uptimeSeconds: Math.round(process.uptime()),
      database: DB_PROVIDER,
      counts: {
        users: Number(uRow?.c || 0),
        projects: Number(pRow?.c || 0),
        snapshots: Number(sRow?.c || 0),
      },
      timestamp: new Date().toISOString(),
    })
  })

  // Live Exchange Rates (CBU.uz + DB cache): USD, EUR, RUB, KZT, JPY
  app.get('/api/rates', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true'
    const result = await getAllBankRates({ forceRefresh })
    res.json(result)
  })

  app.get('/api/rates/usd', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true'
    const result = await getUsdToUzsRate({ forceRefresh })
    res.json(result)
  })

  // Server-side Financial Calculation API (public)
  app.post('/api/calculate/all', (req, res) => {
    const businessPlan = sanitizeBusinessPlan(req.body?.businessPlan)
    const balanceSheet = sanitizeBalanceSheet(req.body?.balanceSheet)
    const loan = sanitizeLoan(req.body?.loan)

    const bpCalc = calculateBusinessPlan(businessPlan)
    const bsCalc = calculateBalanceSheet(balanceSheet)
    const loanCalc = calculateLoanSchedule(loan)
    const dscr =
      loanCalc.averageMonthlyPayment > 0 && bpCalc.monthlyNetProfit > 0
        ? Number((bpCalc.monthlyNetProfit / loanCalc.averageMonthlyPayment).toFixed(2))
        : null

    res.json({
      businessPlan: bpCalc,
      balanceSheet: bsCalc,
      loan: loanCalc,
      dscr,
      calculatedAt: new Date().toISOString(),
    })
  })

  // ==================== AUTH ROUTES ====================

  app.post('/api/auth/register', async (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''

    if (fullName.length < 2) {
      return res.status(400).json({ error: getServerMsg(req, 'shortName') })
    }
    if (!validateEmail(email)) {
      return res.status(400).json({ error: getServerMsg(req, 'badEmail') })
    }
    if (password.length < 6) {
      return res.status(400).json({ error: getServerMsg(req, 'shortPassword') })
    }

    const exists = await db.get('SELECT id FROM users WHERE email = ?', [email])
    if (exists) {
      return res.status(409).json({ error: getServerMsg(req, 'emailExists') })
    }

    const passwordHash = bcrypt.hashSync(password, 10)
    const userId = await db.insert(
      'INSERT INTO users (full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
      [fullName.slice(0, 80), email, passwordHash, nowUtc()],
    )

    const initialTemplate = req.body?.initialProject
      ? sanitizeProjectInput(req.body.initialProject)
      : STARTER_PROJECTS[0]
    await createStarterProjectForUser(userId, initialTemplate)

    const userRow = await db.get(
      'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
      [userId],
    )

    const token = signToken(userRow)
    return res.status(201).json({
      token,
      user: {
        id: Number(userRow.id),
        fullName: userRow.full_name,
        email: userRow.email,
        createdAt: userRow.created_at,
      },
    })
  })

  app.post('/api/auth/login', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''

    if (!validateEmail(email) || !password) {
      return res.status(400).json({ error: getServerMsg(req, 'missingCreds') })
    }

    const userRow = await db.get(
      'SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = ?',
      [email],
    )

    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ error: getServerMsg(req, 'badCreds') })
    }

    const token = signToken(userRow)
    return res.json({
      token,
      user: {
        id: Number(userRow.id),
        fullName: userRow.full_name,
        email: userRow.email,
        createdAt: userRow.created_at,
      },
    })
  })

  app.post('/api/auth/demo', async (_req, res) => {
    await seedDemoAccount()
    const userRow = await db.get(
      'SELECT id, full_name, email, created_at FROM users WHERE email = ?',
      [DEMO_USER_EMAIL],
    )

    const token = signToken(userRow)
    return res.json({
      token,
      user: {
        id: Number(userRow.id),
        fullName: userRow.full_name,
        email: userRow.email,
        createdAt: userRow.created_at,
      },
    })
  })

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user })
  })

  // ==================== PROJECTS CRUD ====================

  app.get('/api/projects', requireAuth, async (req, res) => {
    const rows = await db.all(
      'SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC, id ASC',
      [req.user.id],
    )

    res.json({
      projects: rows.map(serializeProjectRow),
    })
  })

  app.post('/api/projects', requireAuth, async (req, res) => {
    const input = sanitizeProjectInput(req.body)
    const ts = nowUtc()

    const projectId = await db.insert(
      `INSERT INTO projects (
        user_id, name, currency, exchange_rate,
        business_plan_json, balance_sheet_json, loan_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        input.name,
        input.currency,
        input.exchangeRate,
        JSON.stringify(input.businessPlan),
        JSON.stringify(input.balanceSheet),
        JSON.stringify(input.loan),
        ts,
        ts,
      ],
    )

    const row = await db.get('SELECT * FROM projects WHERE id = ?', [projectId])
    res.status(201).json({ project: serializeProjectRow(row) })
  })

  app.get('/api/projects/:id', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) {
      return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })
    }

    const row = await db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )

    if (!row) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    const snapRows = await db.all(
      'SELECT * FROM project_snapshots WHERE project_id = ? ORDER BY created_at DESC, id DESC LIMIT 25',
      [projectId],
    )

    res.json({
      project: serializeProjectRow(row),
      snapshots: snapRows.map(serializeSnapshotRow),
    })
  })

  app.put('/api/projects/:id', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) {
      return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })
    }

    const existing = await db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )

    if (!existing) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    const current = serializeProjectRow(existing)
    const merged = sanitizeProjectInput({
      name: req.body?.name !== undefined ? req.body.name : current.name,
      currency: req.body?.currency !== undefined ? req.body.currency : current.currency,
      exchangeRate: req.body?.exchangeRate !== undefined ? req.body.exchangeRate : current.exchangeRate,
      businessPlan: req.body?.businessPlan !== undefined ? req.body.businessPlan : current.businessPlan,
      balanceSheet: req.body?.balanceSheet !== undefined ? req.body.balanceSheet : current.balanceSheet,
      loan: req.body?.loan !== undefined ? req.body.loan : current.loan,
    })

    await db.run(
      `UPDATE projects
       SET name = ?,
           currency = ?,
           exchange_rate = ?,
           business_plan_json = ?,
           balance_sheet_json = ?,
           loan_json = ?,
           updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        merged.name,
        merged.currency,
        merged.exchangeRate,
        JSON.stringify(merged.businessPlan),
        JSON.stringify(merged.balanceSheet),
        JSON.stringify(merged.loan),
        nowUtc(),
        projectId,
        req.user.id,
      ],
    )

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [projectId])
    res.json({ project: serializeProjectRow(updated) })
  })

  app.delete('/api/projects/:id', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) {
      return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })
    }

    const info = await db.run(
      'DELETE FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )

    if (info.changes === 0) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    res.json({ deleted: true, id: projectId })
  })

  // ==================== SNAPSHOTS (HISTORY) ====================

  app.get('/api/projects/:id/snapshots', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) {
      return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })
    }

    const owned = await db.get(
      'SELECT id FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )
    if (!owned) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    const rows = await db.all(
      'SELECT * FROM project_snapshots WHERE project_id = ? ORDER BY created_at DESC, id DESC LIMIT 30',
      [projectId],
    )

    res.json({ snapshots: rows.map(serializeSnapshotRow) })
  })

  app.post('/api/projects/:id/snapshots', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) {
      return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })
    }

    const row = await db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )
    if (!row) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    const project = serializeProjectRow(row)
    const rawLabel = typeof req.body?.label === 'string' ? req.body.label.trim() : ''
    const ts = nowUtc()
    const label = rawLabel.slice(0, 100) || `Нусқа (${ts.slice(0, 16)})`
    const payload = {
      businessPlan: project.businessPlan,
      balanceSheet: project.balanceSheet,
      loan: project.loan,
    }
    const summary = computeProjectSummary(payload)

    const snapId = await db.insert(
      `INSERT INTO project_snapshots (
        project_id, label, currency, exchange_rate, summary_json, payload_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        label,
        project.currency,
        project.exchangeRate,
        JSON.stringify(summary),
        JSON.stringify(payload),
        ts,
      ],
    )

    const created = await db.get('SELECT * FROM project_snapshots WHERE id = ?', [snapId])
    res.status(201).json({ snapshot: serializeSnapshotRow(created) })
  })

  app.post('/api/projects/:id/snapshots/:snapshotId/restore', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    const snapshotId = parsePositiveInt(req.params.snapshotId)
    if (!projectId || !snapshotId) {
      return res.status(400).json({ error: getServerMsg(req, 'badId') })
    }

    const projectRow = await db.get(
      'SELECT id FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )
    if (!projectRow) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    const snapRow = await db.get(
      'SELECT * FROM project_snapshots WHERE id = ? AND project_id = ?',
      [snapshotId, projectId],
    )
    if (!snapRow) {
      return res.status(404).json({ error: getServerMsg(req, 'snapshotNotFound') })
    }

    const payload = JSON.parse(snapRow.payload_json)
    await db.run(
      `UPDATE projects
       SET currency = ?,
           exchange_rate = ?,
           business_plan_json = ?,
           balance_sheet_json = ?,
           loan_json = ?,
           updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        snapRow.currency,
        snapRow.exchange_rate,
        JSON.stringify(payload.businessPlan),
        JSON.stringify(payload.balanceSheet),
        JSON.stringify(payload.loan),
        nowUtc(),
        projectId,
        req.user.id,
      ],
    )

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [projectId])
    res.json({ project: serializeProjectRow(updated) })
  })

  app.delete('/api/projects/:id/snapshots/:snapshotId', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    const snapshotId = parsePositiveInt(req.params.snapshotId)
    if (!projectId || !snapshotId) {
      return res.status(400).json({ error: getServerMsg(req, 'badId') })
    }

    const projectRow = await db.get(
      'SELECT id FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )
    if (!projectRow) {
      return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })
    }

    const info = await db.run(
      'DELETE FROM project_snapshots WHERE id = ? AND project_id = ?',
      [snapshotId, projectId],
    )
    if (info.changes === 0) {
      return res.status(404).json({ error: getServerMsg(req, 'snapshotNotFound') })
    }

    res.json({ deleted: true, id: snapshotId })
  })

  // ==================== SERVER-SIDE EXPORTS ====================

  app.get('/api/projects/:id/export/json', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })

    const row = await db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )
    if (!row) return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })

    const project = serializeProjectRow(row)
    const payload = {
      exportedAt: new Date().toISOString(),
      project,
      calculations: {
        businessPlan: calculateBusinessPlan(project.businessPlan),
        balanceSheet: calculateBalanceSheet(project.balanceSheet),
        loan: calculateLoanSchedule(project.loan),
      },
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="finans-project-${project.id}.json"`)
    res.send(JSON.stringify(payload, null, 2))
  })

  app.get('/api/projects/:id/export/csv', requireAuth, async (req, res) => {
    const projectId = parsePositiveInt(req.params.id)
    if (!projectId) return res.status(400).json({ error: getServerMsg(req, 'badProjectId') })

    const row = await db.get(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [projectId, req.user.id],
    )
    if (!row) return res.status(404).json({ error: getServerMsg(req, 'projectNotFound') })

    const p = serializeProjectRow(row)
    const bp = calculateBusinessPlan(p.businessPlan)
    const bs = calculateBalanceSheet(p.balanceSheet)
    const loan = calculateLoanSchedule(p.loan)

    const lines = [
      ['Жойбар', p.name, 'Валюта', p.currency],
      [],
      ['БИЗНЕС-ПЛАН ҲӘМ ROI'],
      ['Айлық сап пайда', Math.round(bp.monthlyNetProfit)],
      ['Жыллық сап пайда', Math.round(bp.annualNetProfit)],
      ['ROI (%)', bp.roiPercent.toFixed(1)],
      ['Өзин-өзи ақлаў (ай)', bp.paybackMonths !== null ? bp.paybackMonths.toFixed(1) : 'Ақланбайды'],
      ['Зыянсызлық ноқаты', bp.breakEvenRevenue !== null ? Math.round(bp.breakEvenRevenue) : '—'],
      [],
      ['БУХГАЛТЕРИЯЛЫҚ БАЛАНС'],
      ['Жәми активлер', Math.round(bs.totalAssets)],
      ['Жәми пассивлер', Math.round(bs.totalPassives)],
      ['Баланс жағдайы', bs.isBalanced ? 'Теңлестирилген' : `Айырмашылық: ${Math.round(Math.abs(bs.difference))}`],
      ['Ағымдағы ликвидлик', bs.currentRatio !== null && Number.isFinite(bs.currentRatio) ? bs.currentRatio.toFixed(2) : '—'],
      ['Қаржылық ғәрезсизлик (%)', bs.autonomyRatio !== null ? (bs.autonomyRatio * 100).toFixed(1) : '—'],
      [],
      ['КРЕДИТ ТӨЛЕМ ГРАФИГИ'],
      ['Ай №', 'Төлем суммасы', 'Тийкарғы қарыз', 'Процент', 'Қалдық қарыз'],
      ...loan.schedule.map((r) => [
        r.month,
        Math.round(r.payment),
        Math.round(r.principal),
        Math.round(r.interest),
        Math.round(r.remainingBalance),
      ]),
    ]

    const csv =
      '\uFEFF' +
      lines
        .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';'))
        .join('\r\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="finans-project-${p.id}.csv"`)
    res.send(csv)
  })

  // API 404 handler
  app.use('/api', (req, res) => {
    res.status(404).json({ error: getServerMsg(req, 'routeNotFound') })
  })

  // Serve built frontend in production if dist/ exists
  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR))
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'))
    })
  }

  // Global error handler
  app.use((err, req, res, _next) => {
    console.error('[API ERROR]', err)
    res.status(500).json({ error: getServerMsg(req, 'internalError') })
  })

  return app
}

// Start server only when executed directly
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)

if (isDirectRun) {
  ensureDbReady()
    .then(() => {
      const app = createApp()
      app.listen(PORT, () => {
        console.log(
          `[Finans API] Сервер http://localhost:${PORT} портында ислеп тур (База: ${DB_PROVIDER})`,
        )
      })
    })
    .catch((err) => {
      console.error('[Finans API] Базаны иске түсириўде қәтелик:', err)
      process.exit(1)
    })
}
