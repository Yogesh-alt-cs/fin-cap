import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'fincap-data')
  : path.resolve(process.cwd(), 'server', 'data');
const DB_PATH = path.join(DATA_DIR, 'fincap_connected.json');

const EMPTY_DB = {
  users: {},
  financial_connections: [],
  financial_accounts: [],
  consents: [],
  transactions: [],
  transaction_categories: [],
  budgets: [],
  savings_goals: [],
  sync_jobs: [],
  audit_logs: [],
};

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDb() {
  ensureDir();
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(EMPTY_DB, null, 2), 'utf8');
      return structuredClone(EMPTY_DB);
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(EMPTY_DB),
      ...parsed,
    };
  } catch {
    return structuredClone(EMPTY_DB);
  }
}

export function writeDb(db) {
  ensureDir();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function ensureUser(db, userId) {
  const cleanId = String(userId || '').trim().slice(0, 80);
  if (!cleanId) {
    const err = new Error('Missing or invalid user identity');
    err.status = 401;
    err.code = 'UNAUTHORIZED';
    throw err;
  }
  if (!db.users[cleanId]) {
    db.users[cleanId] = {
      id: cleanId,
      createdAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString(),
    };
  } else {
    db.users[cleanId].lastSeenAt = new Date().toISOString();
  }
  return cleanId;
}

export function appendAuditLog(db, { userId, action, targetType, targetId, details }) {
  db.audit_logs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId,
    action,
    targetType,
    targetId: targetId || null,
    details: details || '',
    timestamp: new Date().toISOString(),
  });
  db.audit_logs = db.audit_logs.slice(0, 120);
}

export function maskAccountNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  const last4 = digits.slice(-4) || '0000';
  return `XXXX ${last4}`;
}
