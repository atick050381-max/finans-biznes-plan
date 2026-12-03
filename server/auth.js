import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import jwt from 'jsonwebtoken'
import { DATA_DIR, db } from './db.js'
import { getServerMsg } from './messages.js'

const SECRET_FILE = path.join(DATA_DIR, '.jwt_secret')

function loadJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    return process.env.JWT_SECRET
  }
  if (process.env.VERCEL) {
    return crypto
      .createHash('sha256')
      .update(process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || 'finans-biznes-plan-vercel')
      .digest('hex')
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim()
      if (existing.length >= 32) return existing
    }
    const generated = crypto.randomBytes(48).toString('hex')
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 })
    return generated
  } catch {
    return crypto.randomBytes(32).toString('hex')
  }
}

const JWT_SECRET = loadJwtSecret()
const TOKEN_TTL = '30d'

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      fullName: user.full_name || user.fullName,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL },
  )
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET)
}

export function extractBearerToken(req) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim()
  }
  return null
}

export async function requireAuth(req, res, next) {
  const token = extractBearerToken(req)
  if (!token) {
    return res.status(401).json({
      error: getServerMsg(req, 'authRequired'),
    })
  }

  try {
    const decoded = verifyToken(token)
    const user = await db.get(
      'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
      [decoded.sub],
    )

    if (!user) {
      return res.status(401).json({
        error: getServerMsg(req, 'userNotFound'),
      })
    }

    req.user = {
      id: Number(user.id),
      fullName: user.full_name,
      email: user.email,
      createdAt: user.created_at,
    }
    next()
  } catch {
    return res.status(401).json({
      error: getServerMsg(req, 'invalidToken'),
    })
  }
}
