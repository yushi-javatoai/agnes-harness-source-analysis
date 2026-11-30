import Fastify from 'fastify';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const cache = new Map<string, unknown>();

function dataset<T>(name: string): T {
  if (!cache.has(name)) {
    const file = path.join(DATA_DIR, `${name}.json`);
    cache.set(name, JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  return cache.get(name) as T;
}

interface SearchEntry {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  keywords: string[];
  text: string;
  route: string;
}

function normalize(value: unknown) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function score(entry: SearchEntry, query: string) {
  const q = normalize(query);
  if (!q) return 0;
  const title = normalize(entry.title);
  const subtitle = normalize(entry.subtitle);
  const text = normalize(entry.text);
  const keywords = entry.keywords.map(normalize);
  let value = 0;
  if (title === q) value += 120;
  if (title.startsWith(q)) value += 60;
  if (title.includes(q)) value += 40;
  if (keywords.some((keyword) => keyword === q)) value += 34;
  if (keywords.some((keyword) => keyword.includes(q))) value += 20;
  if (subtitle.includes(q)) value += 12;
  if (text.includes(q)) value += 6;
  for (const token of q.split(' ')) {
    if (!token) continue;
    if (title.includes(token)) value += 8;
    if (text.includes(token)) value += 2;
  }
  return value;
}

const app = Fastify({ logger: true });

app.get('/api/health', async () => ({ ok: true, mode: 'local-api' }));
app.get('/api/overview', async () => dataset('overview'));
app.get('/api/layers', async () => dataset('layers'));
app.get('/api/modules', async () => dataset('modules'));
app.get('/api/flows', async () => dataset('flows'));
app.get('/api/diagrams', async () => dataset('diagrams'));
app.get('/api/source-tree', async () => dataset('source-tree'));
app.get('/api/source-index', async () => dataset('source-index'));
app.get('/api/search-index', async () => dataset('search-index'));

app.get<{ Params: { id: string } }>('/api/modules/:id', async (request, reply) => {
  const payload = dataset<{ modules: { id: string }[] }>('modules');
  const module = payload.modules.find((item) => item.id === request.params.id);
  if (!module) return reply.code(404).send({ error: 'module_not_found', id: request.params.id });
  return module;
});

app.get<{ Params: { id: string } }>('/api/flows/:id', async (request, reply) => {
  const payload = dataset<{ flows: { id: string }[] }>('flows');
  const flow = payload.flows.find((item) => item.id === request.params.id);
  if (!flow) return reply.code(404).send({ error: 'flow_not_found', id: request.params.id });
  return flow;
});

app.get<{ Querystring: { q?: string } }>('/api/search', async (request) => {
  const query = request.query.q ?? '';
  if (!query.trim()) return { entries: [] };
  const payload = dataset<{ entries: SearchEntry[] }>('search-index');
  const entries = payload.entries
    .map((entry) => ({ entry, value: score(entry, query) }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 24)
    .map((item) => item.entry);
  return { entries };
});

const port = Number(process.env.PORT ?? 8787);

app
  .listen({ port, host: '127.0.0.1' })
  .then(() => {
    app.log.info(`AGH architecture local API listening on http://127.0.0.1:${port}`);
  })
  .catch((error) => {
    app.log.error(error);
    process.exit(1);
  });
