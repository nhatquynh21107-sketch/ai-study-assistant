// Vector store kept in the MySQL/TiDB database, used when QDRANT_URL=mysql.
// It implements only the Qdrant calls this app makes. Fine for small, personal-scale data.
import { pool } from '../db/mysql.js';

const KEYS = ['user_id', 'document_id', 'room_id'] as const;

function where(filter: any): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  const params: unknown[] = [];
  for (const c of filter?.must ?? []) {
    if (!(KEYS as readonly string[]).includes(c.key)) throw new Error(`Unsupported filter key: ${c.key}`);
    const values: unknown[] = c.match.any ?? [c.match.value];
    if (values.length === 0) return { sql: '1 = 0', params: [] };
    parts.push(`${c.key} IN (${values.map(() => '?').join(',')})`);
    params.push(...values);
  }
  // an empty filter must never match every row
  return { sql: parts.join(' AND ') || '1 = 0', params };
}

const toBuffer = (v: number[]) => Buffer.from(new Float32Array(v).buffer);
const toVector = (b: Buffer) => new Float32Array(new Uint8Array(b).buffer);

function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    dot += x * y; na += x * x; nb += y * y;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export const dbVectorClient = {
  collections: {
    getCollection: async (_name: string) => {},
    createCollection: async (_name: string, _config: unknown) => {},

    upsertPoints: async (_name: string, body: { points: any[] }) => {
      for (const p of body.points) {
        await pool.query(
          'REPLACE INTO vector_points (id, user_id, document_id, room_id, embedding) VALUES (?, ?, ?, ?, ?)',
          [p.id, p.payload.user_id, p.payload.document_id, p.payload.room_id ?? null, toBuffer(p.vector)],
        );
      }
    },

    deletePoints: async (_name: string, body: { filter: unknown }) => {
      const { sql, params } = where(body.filter);
      await pool.query(`DELETE FROM vector_points WHERE ${sql}`, params);
    },

    searchPoints: async (_name: string, body: { vector: number[]; filter?: unknown; limit: number }) => {
      const { sql, params } = where(body.filter);
      const [rows] = await pool.query(`SELECT id, embedding FROM vector_points WHERE ${sql}`, params);
      const result = (rows as Array<{ id: string; embedding: Buffer }>)
        .map((r) => ({ id: r.id, score: cosine(body.vector, toVector(r.embedding)) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, body.limit);
      return { data: { result } };
    },
  },
};
