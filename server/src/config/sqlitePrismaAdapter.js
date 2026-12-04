import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCHEMA_META = {
  User: {
    table: 'User',
    pk: 'id',
    bools: ['isGuest'],
    dates: ['createdAt', 'updatedAt'],
    defaults: () => ({ id: genId(), isGuest: false, createdAt: nowIso(), updatedAt: nowIso() }),
  },
  UserProfile: {
    table: 'UserProfile',
    pk: 'id',
    bools: ['soundFeedback', 'liveWpm', 'strictMode'],
    dates: ['updatedAt'],
    defaults: () => ({
      id: genId(),
      avatarColor: '#06b6d4',
      theme: 'dark',
      preferredCategory: 'science-tech',
      speechSpeed: 1.0,
      speechVoice: '',
      soundFeedback: true,
      liveWpm: true,
      strictMode: false,
      totalXp: 0,
      level: 1,
      rankTitle: 'Beginner',
      totalTests: 0,
      totalCorrectChars: 0,
      totalErrors: 0,
      avgWpm: 0,
      highestWpm: 0,
      bestAccuracy: 0,
      gkCompleted: 0,
      newsCompleted: 0,
      audioCompleted: 0,
      updatedAt: nowIso(),
    }),
  },
  DailyStreak: {
    table: 'DailyStreak',
    pk: 'id',
    bools: [],
    dates: ['updatedAt'],
    defaults: () => ({
      id: genId(),
      currentStreak: 0,
      longestStreak: 0,
      lastPracticeDate: null,
      historyJson: '[]',
      updatedAt: nowIso(),
    }),
  },
  Level: {
    table: 'Level',
    pk: 'level',
    bools: [],
    dates: [],
    defaults: () => ({}),
  },
  TypingResult: {
    table: 'TypingResult',
    pk: 'id',
    bools: ['completed'],
    dates: ['createdAt'],
    defaults: () => ({
      id: genId(),
      sourceType: 'curated',
      completed: true,
      xpEarned: 0,
      createdAt: nowIso(),
    }),
  },
  XpHistory: {
    table: 'XpHistory',
    pk: 'id',
    bools: [],
    dates: ['createdAt'],
    defaults: () => ({ id: genId(), breakdownJson: '{}', createdAt: nowIso() }),
  },
  Achievement: {
    table: 'Achievement',
    pk: 'id',
    bools: [],
    dates: [],
    defaults: () => ({ id: genId(), xpReward: 25, sortOrder: 0 }),
  },
  UserAchievement: {
    table: 'UserAchievement',
    pk: 'id',
    bools: [],
    dates: ['unlockedAt'],
    defaults: () => ({ id: genId(), unlockedAt: nowIso() }),
  },
  DailyChallenge: {
    table: 'DailyChallenge',
    pk: 'id',
    bools: [],
    dates: [],
    defaults: () => ({ id: genId() }),
  },
  UserDailyChallenge: {
    table: 'UserDailyChallenge',
    pk: 'id',
    bools: ['completed', 'xpAwarded'],
    dates: ['completedAt'],
    defaults: () => ({ id: genId(), progress: 0, completed: false, xpAwarded: false, completedAt: null }),
  },
  LeaderboardEntry: {
    table: 'LeaderboardEntry',
    pk: 'id',
    bools: [],
    dates: ['updatedAt'],
    defaults: () => ({
      id: genId(),
      level: 1,
      rankTitle: 'Beginner',
      xp: 0,
      highestWpm: 0,
      avgAccuracy: 0,
      badgeCount: 0,
      updatedAt: nowIso(),
    }),
  },
  KnowledgeItem: {
    table: 'KnowledgeItem',
    pk: 'id',
    bools: ['isLiveNews', 'isSample'],
    dates: ['publishedAt', 'createdAt'],
    defaults: () => ({
      id: genId(),
      wordList: '[]',
      sourceName: 'TypeQuest Curated Knowledge Base',
      isLiveNews: false,
      isSample: true,
      createdAt: nowIso(),
    }),
  },
  NewsCache: {
    table: 'NewsCache',
    pk: 'id',
    bools: ['isLive'],
    dates: ['publishedAt', 'fetchedAt', 'expiresAt'],
    defaults: () => ({ id: genId(), isLive: false, fetchedAt: nowIso() }),
  },
};

function genId() {
  return 'tq_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
}

function nowIso() {
  return new Date().toISOString();
}

function toDbVal(val) {
  if (val === undefined) return null;
  if (val === null) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val instanceof Date) return val.toISOString();
  return val;
}

function hydrateRow(modelName, row) {
  if (!row) return null;
  const meta = SCHEMA_META[modelName];
  const out = { ...row };
  for (const b of meta.bools) {
    if (b in out && out[b] !== null && out[b] !== undefined) {
      out[b] = Boolean(out[b]);
    }
  }
  for (const d of meta.dates) {
    if (d in out && out[d] !== null && out[d] !== undefined) {
      out[d] = new Date(out[d]);
    }
  }
  return out;
}

function expandWhere(where = {}) {
  const clauses = [];
  const params = [];

  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;

    if (key === 'OR' && Array.isArray(val)) {
      const orParts = [];
      for (const sub of val) {
        const subRes = expandWhere(sub);
        if (subRes.sql) {
          orParts.push(`(${subRes.sql})`);
          params.push(...subRes.params);
        }
      }
      if (orParts.length > 0) {
        clauses.push(`(${orParts.join(' OR ')})`);
      }
      continue;
    }

    if (key === 'NOT' && val && typeof val === 'object') {
      const notRes = expandWhere(val);
      if (notRes.sql) {
        clauses.push(`NOT (${notRes.sql})`);
        params.push(...notRes.params);
      }
      continue;
    }

    // Compound unique keys
    if (key === 'userId_period_periodKey' && val && typeof val === 'object') {
      clauses.push('"userId" = ? AND "period" = ? AND "periodKey" = ?');
      params.push(val.userId, val.period, val.periodKey);
      continue;
    }
    if (key === 'userId_achievementId' && val && typeof val === 'object') {
      clauses.push('"userId" = ? AND "achievementId" = ?');
      params.push(val.userId, val.achievementId);
      continue;
    }
    if (key === 'userId_challengeId_dateKey' && val && typeof val === 'object') {
      clauses.push('"userId" = ? AND "challengeId" = ? AND "dateKey" = ?');
      params.push(val.userId, val.challengeId, val.dateKey);
      continue;
    }

    if (val && typeof val === 'object' && !(val instanceof Date)) {
      if ('in' in val && Array.isArray(val.in)) {
        if (val.in.length === 0) {
          clauses.push('1 = 0');
        } else {
          const placeholders = val.in.map(() => '?').join(', ');
          clauses.push(`"${key}" IN (${placeholders})`);
          params.push(...val.in.map(toDbVal));
        }
        continue;
      }
      if ('gt' in val) {
        clauses.push(`"${key}" > ?`);
        params.push(toDbVal(val.gt));
        continue;
      }
      if ('gte' in val) {
        clauses.push(`"${key}" >= ?`);
        params.push(toDbVal(val.gte));
        continue;
      }
      if ('lt' in val) {
        clauses.push(`"${key}" < ?`);
        params.push(toDbVal(val.lt));
        continue;
      }
    }

    if (val === null) {
      clauses.push(`"${key}" IS NULL`);
    } else {
      clauses.push(`"${key}" = ?`);
      params.push(toDbVal(val));
    }
  }

  return { sql: clauses.join(' AND '), params };
}

function buildOrderBy(orderBy) {
  if (!orderBy) return '';
  const list = Array.isArray(orderBy) ? orderBy : [orderBy];
  const parts = [];
  for (const item of list) {
    for (const [k, dir] of Object.entries(item)) {
      if (typeof dir === 'string') {
        parts.push(`"${k}" ${dir.toUpperCase() === 'DESC' ? 'DESC' : 'ASC'}`);
      }
    }
  }
  return parts.length ? `ORDER BY ${parts.join(', ')}` : '';
}

export function createSqlitePrismaAdapter() {
  const dbPath = path.resolve(__dirname, '../../prisma/dev.db');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  const migrationPath = path.resolve(__dirname, '../../prisma/migrations/0001_init/migration.sql');
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  db.exec(migrationSql);

  const client = {
    async $queryRaw() {
      return db.prepare('SELECT 1 AS ok').all();
    },
    async $disconnect() {
      db.close();
    },
  };

  function insertRow(modelName, data) {
    const meta = SCHEMA_META[modelName];
    const rowData = { ...meta.defaults(), ...data };
    if (meta.dates.includes('updatedAt') && !data.updatedAt) {
      rowData.updatedAt = nowIso();
    }
    const keys = Object.keys(rowData);
    const cols = keys.map((k) => `"${k}"`).join(', ');
    const placeholders = keys.map(() => '?').join(', ');
    const vals = keys.map((k) => toDbVal(rowData[k]));
    db.prepare(`INSERT INTO "${meta.table}" (${cols}) VALUES (${placeholders})`).run(...vals);
    return hydrateRow(modelName, rowData);
  }

  function applyRelations(modelName, rows, include, select) {
    if (!rows.length) return rows;

    return rows.map((row) => {
      let result = row;

      if (select) {
        const picked = {};
        for (const [k, v] of Object.entries(select)) {
          if (v === true && k in row) {
            picked[k] = row[k];
          } else if (v && typeof v === 'object') {
            if (modelName === 'LeaderboardEntry' && k === 'user') {
              const u = findOne('User', { id: row.userId });
              picked.user = u ? applyRelations('User', [u], null, v.select)[0] : null;
            } else if (modelName === 'User' && k === 'profile') {
              const p = findOne('UserProfile', { userId: row.id });
              picked.profile = p ? applyRelations('UserProfile', [p], null, v.select)[0] : null;
            }
          }
        }
        result = picked;
      }

      if (include) {
        if (modelName === 'User') {
          if (include.profile) {
            result.profile = findOne('UserProfile', { userId: row.id });
          }
          if (include.streak) {
            result.streak = findOne('DailyStreak', { userId: row.id });
          }
          if (include.unlockedMedals) {
            const meds = findAll('UserAchievement', { userId: row.id });
            result.unlockedMedals = include.unlockedMedals.include?.achievement
              ? applyRelations('UserAchievement', meds, include.unlockedMedals.include)
              : meds;
          }
        } else if (modelName === 'UserAchievement' && include.achievement) {
          result.achievement = findOne('Achievement', { id: row.achievementId });
        } else if (modelName === 'UserDailyChallenge' && include.challenge) {
          result.challenge = findOne('DailyChallenge', { id: row.challengeId });
        } else if (modelName === 'LeaderboardEntry' && include.user) {
          const u = findOne('User', { id: row.userId });
          result.user = u ? applyRelations('User', [u], null, include.user.select)[0] : null;
        }
      }

      return result;
    });
  }

  function findOne(modelName, where) {
    const meta = SCHEMA_META[modelName];
    const w = expandWhere(where);
    const sql = `SELECT * FROM "${meta.table}" ${w.sql ? `WHERE ${w.sql}` : ''} LIMIT 1`;
    const row = db.prepare(sql).get(...w.params);
    return hydrateRow(modelName, row);
  }

  function findAll(modelName, where = {}, orderBy = null, take = null) {
    const meta = SCHEMA_META[modelName];
    const w = expandWhere(where);
    const ord = buildOrderBy(orderBy);
    const lim = take ? `LIMIT ${Number(take)}` : '';
    const sql = `SELECT * FROM "${meta.table}" ${w.sql ? `WHERE ${w.sql}` : ''} ${ord} ${lim}`;
    const rows = db.prepare(sql).all(...w.params);
    return rows.map((r) => hydrateRow(modelName, r));
  }

  for (const modelName of Object.keys(SCHEMA_META)) {
    const propName = modelName.charAt(0).toLowerCase() + modelName.slice(1);
    const meta = SCHEMA_META[modelName];

    client[propName] = {
      async findUnique({ where, include, select }) {
        const row = findOne(modelName, where);
        if (!row) return null;
        return applyRelations(modelName, [row], include, select)[0];
      },

      async findFirst({ where = {}, include, select, orderBy } = {}) {
        const rows = findAll(modelName, where, orderBy, 1);
        if (!rows.length) return null;
        return applyRelations(modelName, rows, include, select)[0];
      },

      async findMany({ where = {}, include, select, orderBy, take } = {}) {
        let rows = findAll(modelName, where, orderBy, take);
        rows = applyRelations(modelName, rows, include, select);
        // Handle nested orderBy like { challenge: { xpReward: 'asc' } }
        if (orderBy && !Array.isArray(orderBy) && orderBy.challenge?.xpReward) {
          const dir = orderBy.challenge.xpReward === 'desc' ? -1 : 1;
          rows.sort((a, b) => ((a.challenge?.xpReward || 0) - (b.challenge?.xpReward || 0)) * dir);
        }
        return rows;
      },

      async count({ where = {} } = {}) {
        const w = expandWhere(where);
        const sql = `SELECT COUNT(*) AS cnt FROM "${meta.table}" ${w.sql ? `WHERE ${w.sql}` : ''}`;
        const res = db.prepare(sql).get(...w.params);
        return Number(res?.cnt || 0);
      },

      async create({ data, include }) {
        const cleanData = { ...data };
        const nestedProfile = cleanData.profile?.create;
        const nestedStreak = cleanData.streak?.create;
        delete cleanData.profile;
        delete cleanData.streak;

        const created = insertRow(modelName, cleanData);

        if (modelName === 'User') {
          if (nestedProfile) insertRow('UserProfile', { ...nestedProfile, userId: created.id });
          if (nestedStreak) insertRow('DailyStreak', { ...nestedStreak, userId: created.id });
        }

        return applyRelations(modelName, [created], include)[0];
      },

      async createMany({ data }) {
        if (!Array.isArray(data) || data.length === 0) return { count: 0 };
        db.exec('BEGIN');
        try {
          for (const item of data) {
            insertRow(modelName, item);
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        return { count: data.length };
      },

      async update({ where, data, include }) {
        const existing = findOne(modelName, where);
        if (!existing) throw new Error(`${modelName} record not found for update`);

        const cleanData = { ...data };
        const nestedProfileUpdate = cleanData.profile?.update;
        delete cleanData.profile;

        if (meta.dates.includes('updatedAt')) {
          cleanData.updatedAt = nowIso();
        }

        const keys = Object.keys(cleanData);
        if (keys.length > 0) {
          const sets = keys.map((k) => `"${k}" = ?`).join(', ');
          const vals = keys.map((k) => toDbVal(cleanData[k]));
          db.prepare(`UPDATE "${meta.table}" SET ${sets} WHERE "${meta.pk}" = ?`).run(
            ...vals,
            toDbVal(existing[meta.pk])
          );
        }

        if (modelName === 'User' && nestedProfileUpdate) {
          await client.userProfile.update({
            where: { userId: existing.id },
            data: nestedProfileUpdate,
          });
        }

        const updated = findOne(modelName, { [meta.pk]: existing[meta.pk] });
        return applyRelations(modelName, [updated], include)[0];
      },

      async updateMany({ where = {}, data }) {
        const cleanData = { ...data };
        if (meta.dates.includes('updatedAt')) {
          cleanData.updatedAt = nowIso();
        }
        const keys = Object.keys(cleanData);
        if (!keys.length) return { count: 0 };
        const sets = keys.map((k) => `"${k}" = ?`).join(', ');
        const vals = keys.map((k) => toDbVal(cleanData[k]));
        const w = expandWhere(where);
        const sql = `UPDATE "${meta.table}" SET ${sets} ${w.sql ? `WHERE ${w.sql}` : ''}`;
        const info = db.prepare(sql).run(...vals, ...w.params);
        return { count: Number(info.changes || 0) };
      },

      async upsert({ where, update, create }) {
        const existing = findOne(modelName, where);
        if (existing) {
          return client[propName].update({ where: { [meta.pk]: existing[meta.pk] }, data: update });
        }
        return client[propName].create({ data: create });
      },

      async deleteMany({ where = {} } = {}) {
        const w = expandWhere(where);
        const sql = `DELETE FROM "${meta.table}" ${w.sql ? `WHERE ${w.sql}` : ''}`;
        const info = db.prepare(sql).run(...w.params);
        return { count: Number(info.changes || 0) };
      },
    };
  }

  return client;
}
