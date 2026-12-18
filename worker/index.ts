import { Hono } from 'hono';
import { cors } from 'hono/cors';

type Env = {
  DB: D1Database;
  FILES: R2Bucket;
  ASSETS: Fetcher;
  TILE_ORIGIN: string;
  /** Extra origins allowed to call the API, comma-separated (besides the packaged mobile apps). */
  APP_ORIGINS?: string;
  /** Secret. Set with `wrangler secret put ADMIN_TOKEN`; without it content cannot be edited. */
  ADMIN_TOKEN?: string;
};

const LANGS = ['en', 'bg', 'cs', 'sk', 'de'];
const KINDS = ['place', 'hero', 'history'];
const GAMES: Record<string, number> = { challenge: 500 }; // game -> highest possible score
const GRADES = ['all', 'g1', 'g2', 'g3'];
// No 0/O, 1/I/L: codes are read out loud in a classroom.
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Origins a packaged (Capacitor) app runs from on iOS and Android, plus local development.
const APP_ORIGINS = ['capacitor://localhost', 'ionic://localhost', 'https://localhost', 'http://localhost'];

const app = new Hono<{ Bindings: Env }>();
/** Version 1 of the API. Breaking changes go into a new router mounted at /api/v2; this one stays. */
const v1 = new Hono<{ Bindings: Env }>();

// The website calls the API from its own address and needs none of this; the mobile apps do.
app.use('/api/*', cors({
  origin: (origin, c) => {
    const extra = (c.env.APP_ORIGINS ?? '').split(',').map((o: string) => o.trim()).filter(Boolean);
    return APP_ORIGINS.includes(origin) || extra.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin) ? origin : null;
  },
  allowMethods: ['GET', 'POST', 'PUT'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
}));
// Tiles are public map data.
app.use('/tiles/*', cors({ origin: '*', allowMethods: ['GET'] }));
const bad = (message: string, status: 400 | 401 | 404 | 503 = 400) => Response.json({ error: message }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

app.get('/api/health', (c) => c.json({ ok: true }));

/* ---------- content corrections ---------- */

v1.get('/content/overrides', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT kind, key, field, lang, value FROM content_override').all();
  return c.json(results, 200, { 'Cache-Control': 'public, max-age=60' });
});

v1.put('/content/overrides', async (c) => {
  if (!c.env.ADMIN_TOKEN) return bad('Editing is not set up on this deployment.', 503);
  if (c.req.header('Authorization') !== `Bearer ${c.env.ADMIN_TOKEN}`) return bad('Not allowed.', 401);
  const b = await c.req.json().catch(() => null) as Record<string, unknown> | null;
  const kind = text(b?.kind, 20), key = text(b?.key, 20), field = text(b?.field, 20), lang = text(b?.lang, 2);
  if (!KINDS.includes(kind) || !LANGS.includes(lang) || !key || !field) return bad('kind, key, field and lang are required.');
  if (b?.value === null) {
    await c.env.DB.prepare('DELETE FROM content_override WHERE kind = ? AND key = ? AND field = ? AND lang = ?').bind(kind, key, field, lang).run();
    return c.json({ removed: true });
  }
  const value = typeof b?.value === 'string' ? b.value.trim().slice(0, 4000) : '';
  if (!value) return bad('value must be text, or null to remove the correction.');
  await c.env.DB.prepare(
    `INSERT INTO content_override (kind, key, field, lang, value) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (kind, key, field, lang) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
  ).bind(kind, key, field, lang, value).run();
  return c.json({ saved: true });
});

/* ---------- classes and leaderboards ---------- */

v1.post('/classes', async (c) => {
  const b = await c.req.json().catch(() => null) as Record<string, unknown> | null;
  const name = text(b?.name, 40);
  if (!name) return bad('Give the class a name.');
  for (let attempt = 0; attempt < 5; attempt++) {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    const code = [...bytes].map((x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
    const r = await c.env.DB.prepare('INSERT OR IGNORE INTO class (code, name) VALUES (?, ?)').bind(code, name).run();
    if (r.meta.changes) return c.json({ code, name }, 201);
  }
  return bad('Could not create a class code, try again.', 503);
});

v1.get('/classes/:code', async (c) => {
  const code = c.req.param('code').toUpperCase();
  const cls = await c.env.DB.prepare('SELECT code, name FROM class WHERE code = ?').bind(code).first();
  if (!cls) return bad('No class with this code.', 404);
  const game = c.req.query('game') ?? 'challenge', grade = c.req.query('grade') ?? 'all';
  if (!(game in GAMES) || !GRADES.includes(grade)) return bad('Unknown game or grade.');
  const { results } = await c.env.DB.prepare(
    'SELECT nick, score FROM score WHERE class_code = ? AND game = ? AND grade = ? ORDER BY score DESC, updated_at ASC LIMIT 50',
  ).bind(code, game, grade).all();
  return c.json({ ...cls, game, grade, scores: results });
});

v1.post('/classes/:code/scores', async (c) => {
  const code = c.req.param('code').toUpperCase();
  const b = await c.req.json().catch(() => null) as Record<string, unknown> | null;
  const nick = text(b?.nick, 20), game = text(b?.game, 20), grade = text(b?.grade, 3);
  const score = typeof b?.score === 'number' && Number.isInteger(b.score) ? b.score : -1;
  if (!nick || !(game in GAMES) || !GRADES.includes(grade) || score < 0 || score > GAMES[game]) return bad('nick, game, grade and a valid score are required.');
  const cls = await c.env.DB.prepare('SELECT code FROM class WHERE code = ?').bind(code).first();
  if (!cls) return bad('No class with this code.', 404);
  // Keep only the best result of each nickname.
  await c.env.DB.prepare(
    `INSERT INTO score (class_code, nick, game, grade, score) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (class_code, nick, game, grade) DO UPDATE SET score = excluded.score, updated_at = datetime('now')
     WHERE excluded.score > score.score`,
  ).bind(code, nick, game, grade, score).run();
  return c.json({ saved: true });
});

app.route('/api/v1', v1);
app.all('/api/*', () => bad('Not found.', 404));

/* ---------- detail tiles ---------- */

// Tiles live in R2. One that is not there yet is fetched from the old site and stored,
// so the bucket fills itself as the map is used and nothing has to be uploaded by hand.
app.get('/tiles/:file{[a-z0-9_-]+\\.json}', async (c) => {
  const key = `tiles/${c.req.param('file')}`;
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400' };
  const hit = await c.env.FILES.get(key);
  if (hit) return new Response(hit.body, { headers });
  const res = await fetch(`${c.env.TILE_ORIGIN}/${key}`).catch(() => null);
  if (!res || !res.ok) return new Response(null, { status: res?.status === 404 ? 404 : 502 });
  const body = await res.arrayBuffer();
  c.executionCtx.waitUntil(c.env.FILES.put(key, body, { httpMetadata: { contentType: headers['Content-Type'] } }));
  return new Response(body, { headers });
});

app.all('/tiles/*', () => new Response(null, { status: 404 }));

export default app;
