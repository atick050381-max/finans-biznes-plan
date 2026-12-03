import 'dotenv/config'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createClient } from '@libsql/client'
import pg from 'pg'
import bcrypt from 'bcryptjs'
import {
  DEFAULT_EXCHANGE_RATE,
  calculateBalanceSheet,
  calculateBusinessPlan,
  calculateLoanSchedule,
} from '../src/utils/finance.js'

const { Pool } = pg
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)

export const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'finans-biznes-plan-data')
  : path.join(__dirname, 'data')
export const DB_PATH = process.env.FINANS_DB_PATH || path.join(DATA_DIR, 'finans.db')

export function nowUtc() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

function resolvePostgresUrl() {
  const candidates = [
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
  ]
  for (const url of candidates) {
    if (url && /^postgres(ql)?:\/\//i.test(url.trim())) {
      return url.trim()
    }
  }
  return null
}

function resolveTursoConfig() {
  const url = (
    process.env.TURSO_DATABASE_URL ||
    (process.env.DATABASE_URL && /^(libsql|https?):\/\//i.test(process.env.DATABASE_URL.trim())
      ? process.env.DATABASE_URL
      : '')
  ).trim()

  if (!url) return null
  return {
    url,
    authToken: (process.env.TURSO_AUTH_TOKEN || '').trim() || undefined,
  }
}

function toPgPlaceholders(sql) {
  let index = 0
  return sql.replace(/\?/g, () => `$${++index}`)
}

function normalizeRow(row) {
  if (!row) return null
  const out = {}
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === 'bigint' ? Number(v) : v
  }
  return out
}

function createAdapter() {
  const pgUrl = resolvePostgresUrl()
  if (pgUrl) {
    const isLocalPg = /localhost|127\.0\.0\.1/i.test(pgUrl) && !/sslmode=require/i.test(pgUrl)
    const pool = new Pool({
      connectionString: pgUrl,
      ssl: isLocalPg ? false : { rejectUnauthorized: false },
      max: IS_SERVERLESS ? 3 : 10,
    })

    return {
      provider: 'postgresql',
      async get(sql, params = []) {
        const res = await pool.query(toPgPlaceholders(sql), params)
        return normalizeRow(res.rows[0] || null)
      },
      async all(sql, params = []) {
        const res = await pool.query(toPgPlaceholders(sql), params)
        return res.rows.map(normalizeRow)
      },
      async run(sql, params = []) {
        const res = await pool.query(toPgPlaceholders(sql), params)
        return { changes: res.rowCount ?? 0, lastInsertRowid: null }
      },
      async insert(sql, params = []) {
        const pgSql = `${toPgPlaceholders(sql)} RETURNING id`
        const res = await pool.query(pgSql, params)
        return Number(res.rows[0]?.id)
      },
      async exec(sql) {
        await pool.query(sql)
      },
      async close() {
        await pool.end()
      },
    }
  }

  const tursoCfg = resolveTursoConfig()
  const isTurso = Boolean(tursoCfg)
  let client

  if (isTurso) {
    client = createClient(tursoCfg)
  } else {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
    client = createClient({ url: pathToFileURL(DB_PATH).href })
  }

  return {
    provider: isTurso ? 'turso' : 'sqlite',
    async get(sql, params = []) {
      const res = await client.execute({ sql, args: params })
      return normalizeRow(res.rows[0] || null)
    },
    async all(sql, params = []) {
      const res = await client.execute({ sql, args: params })
      return res.rows.map(normalizeRow)
    },
    async run(sql, params = []) {
      const res = await client.execute({ sql, args: params })
      return {
        changes: res.rowsAffected ?? 0,
        lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : null,
      }
    },
    async insert(sql, params = []) {
      const res = await client.execute({ sql, args: params })
      return Number(res.lastInsertRowid)
    },
    async exec(sql) {
      await client.executeMultiple(sql)
    },
    async close() {
      client.close()
    },
  }
}

export const db = createAdapter()
export const DB_PROVIDER = db.provider

export const DEMO_USER_EMAIL = 'demo@finans.uz'
export const DEMO_USER_PASS = 'Demo1234!'

export const STARTER_PROJECTS = [
  {
    name: '«Арал Саўда» ЖШЖ — Тийкарғы план',
    currency: 'UZS',
    exchangeRate: DEFAULT_EXCHANGE_RATE,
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
  },
  {
    name: '«Нөкис Логистика» — Кеңейтиў жойбары',
    currency: 'USD',
    exchangeRate: DEFAULT_EXCHANGE_RATE,
    businessPlan: {
      initialInvestment: 65000,
      monthlyRevenue: 24500,
      fixedCosts: 6800,
      variableCosts: 11200,
      taxRate: 12,
    },
    balanceSheet: {
      liquidFunds: 18000,
      fixedAssets: 54000,
      inventory: 9500,
      receivables: 8500,
      equity: 52000,
      longTermLoans: 24000,
      shortTermLiabilities: 8000,
      payables: 6000,
    },
    loan: {
      amount: 30000,
      annualRate: 14,
      termMonths: 36,
      paymentType: 'differentiated',
      graceMonths: 2,
    },
  },
]

export function computeProjectSummary(payload) {
  const bp = calculateBusinessPlan(payload.businessPlan)
  const bs = calculateBalanceSheet(payload.balanceSheet)
  const loan = calculateLoanSchedule(payload.loan)

  return {
    monthlyNetProfit: Math.round(bp.monthlyNetProfit),
    annualNetProfit: Math.round(bp.annualNetProfit),
    roiPercent: Number(bp.roiPercent.toFixed(1)),
    paybackMonths: bp.paybackMonths !== null ? Number(bp.paybackMonths.toFixed(1)) : null,
    breakEvenRevenue: bp.breakEvenRevenue !== null ? Math.round(bp.breakEvenRevenue) : null,
    totalAssets: Math.round(bs.totalAssets),
    totalPassives: Math.round(bs.totalPassives),
    isBalanced: bs.isBalanced,
    currentRatio:
      bs.currentRatio === null
        ? null
        : Number.isFinite(bs.currentRatio)
          ? Number(bs.currentRatio.toFixed(2))
          : 'Infinity',
    autonomyPercent: bs.autonomyRatio !== null ? Number((bs.autonomyRatio * 100).toFixed(1)) : null,
    averageMonthlyLoanPayment: Math.round(loan.averageMonthlyPayment),
    totalLoanPayment: Math.round(loan.totalPayment),
  }
}

export async function createStarterProjectForUser(userId, projectTemplate = STARTER_PROJECTS[0]) {
  const ts = nowUtc()
  return db.insert(
    `INSERT INTO projects (
      user_id, name, currency, exchange_rate,
      business_plan_json, balance_sheet_json, loan_json,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      projectTemplate.name,
      projectTemplate.currency,
      projectTemplate.exchangeRate || DEFAULT_EXCHANGE_RATE,
      JSON.stringify(projectTemplate.businessPlan),
      JSON.stringify(projectTemplate.balanceSheet),
      JSON.stringify(projectTemplate.loan),
      ts,
      ts,
    ],
  )
}

async function initSchema() {
  if (db.provider === 'postgresql') {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        currency TEXT NOT NULL DEFAULT 'UZS' CHECK (currency IN ('UZS', 'USD')),
        exchange_rate DOUBLE PRECISION NOT NULL DEFAULT 12850,
        business_plan_json TEXT NOT NULL,
        balance_sheet_json TEXT NOT NULL,
        loan_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_projects_user_updated
        ON projects(user_id, updated_at DESC);

      CREATE TABLE IF NOT EXISTS project_snapshots (
        id SERIAL PRIMARY KEY,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        currency TEXT NOT NULL DEFAULT 'UZS',
        exchange_rate DOUBLE PRECISION NOT NULL DEFAULT 12850,
        summary_json TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_snapshots_project
        ON project_snapshots(project_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS exchange_rates (
        pair TEXT PRIMARY KEY,
        rate DOUBLE PRECISION NOT NULL,
        source TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
    return
  }

  // SQLite / Turso (libSQL)
  if (db.provider === 'sqlite') {
    await db.exec('PRAGMA journal_mode = WAL;')
  }
  await db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'UZS' CHECK (currency IN ('UZS', 'USD')),
      exchange_rate REAL NOT NULL DEFAULT 12850,
      business_plan_json TEXT NOT NULL,
      balance_sheet_json TEXT NOT NULL,
      loan_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_projects_user_updated
      ON projects(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS project_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      label TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'UZS',
      exchange_rate REAL NOT NULL DEFAULT 12850,
      summary_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_snapshots_project
      ON project_snapshots(project_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS exchange_rates (
      pair TEXT PRIMARY KEY,
      rate REAL NOT NULL,
      source TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)
}

export async function seedDemoAccount() {
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [DEMO_USER_EMAIL])
  if (existing) return existing.id

  const hash = bcrypt.hashSync(DEMO_USER_PASS, 10)
  const ts = nowUtc()
  const userId = await db.insert(
    'INSERT INTO users (full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
    ['Демо Пайдаланыўшы', DEMO_USER_EMAIL, hash, ts],
  )

  const firstProjectId = await createStarterProjectForUser(userId, STARTER_PROJECTS[0])
  await createStarterProjectForUser(userId, STARTER_PROJECTS[1])

  const firstPayload = {
    businessPlan: STARTER_PROJECTS[0].businessPlan,
    balanceSheet: STARTER_PROJECTS[0].balanceSheet,
    loan: STARTER_PROJECTS[0].loan,
  }
  await db.insert(
    `INSERT INTO project_snapshots (
      project_id, label, currency, exchange_rate, summary_json, payload_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      firstProjectId,
      'Баслаңғыш тастыйықланған нусқа',
      STARTER_PROJECTS[0].currency,
      STARTER_PROJECTS[0].exchangeRate,
      JSON.stringify(computeProjectSummary(firstPayload)),
      JSON.stringify(firstPayload),
      ts,
    ],
  )

  await db.run(
    `INSERT INTO exchange_rates (pair, rate, source, updated_at)
     VALUES ('USD_UZS', ?, 'default', ?)
     ON CONFLICT (pair) DO NOTHING`,
    [DEFAULT_EXCHANGE_RATE, ts],
  )

  return userId
}

let readyPromise = null

export function ensureDbReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await initSchema()
      await seedDemoAccount()
    })().catch((err) => {
      readyPromise = null
      throw err
    })
  }
  return readyPromise
}

export function serializeProjectRow(row) {
  if (!row) return null
  const businessPlan = JSON.parse(row.business_plan_json)
  const balanceSheet = JSON.parse(row.balance_sheet_json)
  const loan = JSON.parse(row.loan_json)

  return {
    id: Number(row.id),
    name: row.name,
    currency: row.currency,
    exchangeRate: Number(row.exchange_rate),
    businessPlan,
    balanceSheet,
    loan,
    summary: computeProjectSummary({ businessPlan, balanceSheet, loan }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function serializeSnapshotRow(row) {
  if (!row) return null
  return {
    id: Number(row.id),
    projectId: Number(row.project_id),
    label: row.label,
    currency: row.currency,
    exchangeRate: Number(row.exchange_rate),
    summary: JSON.parse(row.summary_json),
    payload: JSON.parse(row.payload_json),
    createdAt: row.created_at,
  }
}
