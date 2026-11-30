import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const AGH_REPO = process.env.AGH_REPO || 'D:/agent_sourcecode_workspace/agnes-harness';
const GENERATED = path.join(ROOT, 'src', 'data', 'generated');
const DIST = path.join(ROOT, 'dist');
const flags = new Set(process.argv.slice(2));

const errors = [];
const warnings = [];
const error = (message) => errors.push(message);
const warn = (message) => warnings.push(message);
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const exists = (file) => fs.existsSync(file);
const rel = (file) => path.relative(AGH_REPO, file).split(path.sep).join('/');

function load(name) {
  const file = path.join(GENERATED, `${name}.json`);
  if (!exists(file)) {
    error(`缺少生成数据：${name}.json（先运行 pnpm data:build）`);
    return null;
  }
  return readJson(file);
}

const repoAvailable = exists(AGH_REPO);
if (!repoAvailable) {
  warn(`AGH_REPO 不存在（${AGH_REPO}），跳过仓库路径与行号校验；设置 AGH_REPO 可执行完整校验`);
}

const overview = load('overview');
const layers = load('layers');
const modules = load('modules');
const flows = load('flows');
const diagrams = load('diagrams');
const sourceTree = load('source-tree');
const searchIndex = load('search-index');

if (layers && exists(AGH_REPO)) {
  const actualDirs = fs.readdirSync(path.join(AGH_REPO, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const assigned = new Map();
  for (const layer of layers.layers) {
    if (assigned.has(layer.id)) error(`层 id 重复：${layer.id}`);
    for (const pkg of layer.packages) {
      if (assigned.has(pkg.dir)) error(`包重复归层：${pkg.dir}`);
      assigned.set(pkg.dir, layer.id);
      const pkgFile = path.join(AGH_REPO, 'packages', pkg.dir, 'package.json');
      if (!exists(pkgFile)) error(`层 ${layer.id} 引用了不存在的包：packages/${pkg.dir}`);
      else {
        const actual = readJson(pkgFile);
        if (actual.name !== pkg.name) error(`包名不一致：packages/${pkg.dir} -> ${actual.name} / ${pkg.name}`);
      }
    }
  }
  for (const dir of actualDirs) {
    if (!assigned.has(dir)) error(`包未归层：packages/${dir}`);
  }
  if (overview && overview.counts.packages !== actualDirs.length) {
    error(`包计数不一致：overview=${overview.counts.packages} actual=${actualDirs.length}`);
  }
}

function checkCitation(citation, label) {
  if (!repoAvailable) return;
  if (!citation || !citation.path) {
    error(`${label}：引用缺少 path`);
    return;
  }
  const target = path.resolve(AGH_REPO, citation.path);
  if (!exists(target)) {
    error(`${label}：引用路径不存在 ${citation.path}`);
    return;
  }
  const stat = fs.statSync(target);
  if (stat.isDirectory()) return;
  const lines = fs.readFileSync(target, 'utf8').split(/\r?\n/);
  if (citation.lineStart != null) {
    if (!Number.isInteger(citation.lineStart) || citation.lineStart < 1) error(`${label}：${citation.path} lineStart 非法`);
    if (citation.lineEnd != null && citation.lineEnd < citation.lineStart) error(`${label}：${citation.path} lineEnd < lineStart`);
    const end = citation.lineEnd ?? citation.lineStart;
    if (end > lines.length) error(`${label}：${citation.path}:${end} 超出文件行数 ${lines.length}`);
    if (citation.symbol) {
      const snippet = lines.slice(citation.lineStart - 1, end).join('\n');
      if (!snippet.includes(citation.symbol)) error(`${label}：${citation.path}:${citation.lineStart}-${end} 未找到 symbol「${citation.symbol}」`);
    }
  } else if (citation.symbol && !citation.symbolFound) {
    error(`${label}：${citation.path} 未找到 symbol「${citation.symbol}」`);
  }
}

const moduleIds = new Set();
const flowIds = new Set();
const layerIds = new Set((layers?.layers || []).map((layer) => layer.id));

if (modules) {
  for (const module of modules.modules) {
    const label = `模块 ${module.id}`;
    if (moduleIds.has(module.id)) error(`模块 id 重复：${module.id}`);
    moduleIds.add(module.id);
    if (!module.title || !module.summary) error(`${label}：缺少标题或摘要`);
    if (!layerIds.has(module.layerId)) error(`${label}：未知层 ${module.layerId}`);
    if (!module.sources?.length) error(`${label}：至少需要 1 条来源`);
    for (const citation of module.sources || []) checkCitation(citation, label);
    if (repoAvailable) {
      for (const testPath of module.tests || []) {
        if (!exists(path.resolve(AGH_REPO, testPath))) error(`${label}：测试路径不存在 ${testPath}`);
      }
    }
  }
}

if (flows) {
  for (const flow of flows.flows) {
    const label = `流程 ${flow.id}`;
    if (flowIds.has(flow.id)) error(`流程 id 重复：${flow.id}`);
    flowIds.add(flow.id);
    if (!flow.sources?.length) error(`${label}：至少需要 1 条来源`);
    for (const citation of flow.sources || []) checkCitation(citation, label);
    const actorIds = new Set((flow.actors || []).map((actor) => actor.id));
    const stepIds = new Set();
    for (const step of flow.steps || []) {
      if (stepIds.has(step.id)) error(`${label}：步骤 id 重复 ${step.id}`);
      stepIds.add(step.id);
      if (!actorIds.has(step.actor)) error(`${label}：步骤 ${step.id} 引用未知 actor ${step.actor}`);
      for (const citation of step.sources || []) checkCitation(citation, `${label} 步骤 ${step.id}`);
    }
    for (const branch of flow.branches || []) {
      if (!stepIds.has(branch.from)) error(`${label}：分支 from 未知 ${branch.from}`);
      if (!stepIds.has(branch.to)) error(`${label}：分支 to 未知 ${branch.to}`);
    }
    for (const moduleId of flow.relatedModules || []) {
      if (modules && !modules.modules.some((module) => module.id === moduleId)) error(`${label}：关联模块不存在 ${moduleId}`);
    }
  }
}

for (const module of modules?.modules || []) {
  for (const flowId of module.relatedFlows || []) {
    if (!flowIds.has(flowId)) error(`模块 ${module.id}：关联流程不存在 ${flowId}`);
  }
}

const diagramIds = new Set();
const diagramNodeIds = new Set();
for (const diagram of diagrams?.diagrams || []) {
  if (diagramIds.has(diagram.id)) error(`图 id 重复：${diagram.id}`);
  diagramIds.add(diagram.id);
  const nodeIds = new Set();
  for (const node of diagram.nodes) {
    if (nodeIds.has(node.id)) error(`图 ${diagram.id}：节点 id 重复 ${node.id}`);
    nodeIds.add(node.id);
    diagramNodeIds.add(`${diagram.id}:${node.id}`);
    if (!node.position || typeof node.position.x !== 'number' || typeof node.position.y !== 'number') {
      error(`图 ${diagram.id}：节点 ${node.id} 缺少坐标`);
    }
  }
  for (const edge of diagram.edges) {
    if (!nodeIds.has(edge.source)) error(`图 ${diagram.id}：边 ${edge.id} source 未知 ${edge.source}`);
    if (!nodeIds.has(edge.target)) error(`图 ${diagram.id}：边 ${edge.id} target 未知 ${edge.target}`);
  }
  for (const group of diagram.groups || []) {
    if (!group.position || typeof group.size?.width !== 'number') error(`图 ${diagram.id}：分组 ${group.id} 缺少尺寸`);
  }
}

if (searchIndex) {
  for (const entry of searchIndex.entries) {
    if (!entry.route || !entry.title) error(`搜索条目缺少 title/route：${entry.id}`);
    if (entry.type === 'module' && !moduleIds.has(entry.id.replace('module:', ''))) error(`搜索模块不存在：${entry.id}`);
    if (entry.type === 'flow' && !flowIds.has(entry.id.replace('flow:', ''))) error(`搜索流程不存在：${entry.id}`);
    if (entry.type === 'diagram') {
      const [, diagramId, ...rest] = entry.id.split(':');
      const nodeId = rest.join(':');
      if (!diagramNodeIds.has(`${diagramId}:${nodeId}`)) error(`搜索图节点不存在：${entry.id}`);
    }
  }
}

if (sourceTree && exists(AGH_REPO)) {
  const walk = (nodes) => {
    for (const node of nodes || []) {
      if (node.path) {
        const target = path.resolve(AGH_REPO, node.path);
        if (!exists(target)) error(`源码树路径不存在：${node.path}`);
      }
      if (node.type === 'package' && !node.packageName) error(`源码树包节点缺少 packageName：${node.path}`);
      walk(node.children);
    }
  };
  walk(sourceTree.tree);
}

if (overview && sourceMapCounts()) {
  if (overview.counts.behaviorRows !== sourceMapCounts().behaviors) {
    error(`source-map 行为行数不一致：${overview.counts.behaviorRows} vs ${sourceMapCounts().behaviors}`);
  }
  if (overview.counts.entryRows !== sourceMapCounts().entries) {
    error(`source-map 入口行数不一致：${overview.counts.entryRows} vs ${sourceMapCounts().entries}`);
  }
}

function sourceMapCounts() {
  const file = path.join(AGH_REPO, 'docs', 'develop', 'source-map.zh-CN.md');
  if (!exists(file)) return null;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let table = null;
  let behaviors = 0;
  let entries = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) { table = null; continue; }
    if (/^\|[\s:-]+\|/.test(trimmed)) continue;
    const cells = trimmed.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    if (cells[0] === 'Behavior' || cells[0] === '行为') { table = 'behavior'; continue; }
    if (cells[0] === 'Entry' || cells[0] === '入口') { table = 'entry'; continue; }
    if (table === 'behavior' && cells.length >= 3) behaviors += 1;
    if (table === 'entry' && cells.length >= 2) entries += 1;
  }
  return { behaviors, entries };
}

if (flags.has('--dist')) {
  const indexFile = path.join(DIST, 'index.html');
  if (!exists(indexFile)) error('dist/index.html 不存在（先运行 pnpm build）');
  if (exists(DIST)) {
    let total = 0;
    let largestJson = 0;
    let apiHits = 0;
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { walk(full); continue; }
        const size = fs.statSync(full).size;
        total += size;
        if (entry.name.endsWith('.json')) largestJson = Math.max(largestJson, size);
        if (/\.(js|html|json)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          if (/["'`]\/api\//.test(text)) {
            apiHits += 1;
            error(`生产产物包含 /api 引用：${path.relative(ROOT, full)}`);
          }
        }
      }
    };
    walk(DIST);
    if (largestJson > 640 * 1024) error(`单个 JSON 超过 640KB：${(largestJson / 1024).toFixed(1)}KB`);
    if (total > 8 * 1024 * 1024) error(`dist 超过 8MB：${(total / 1024 / 1024).toFixed(2)}MB`);
    if (apiHits === 0) console.log('✓ 生产产物未发现 /api 引用');
  }
}

if (overview && overview.repo.sourceCommit && overview.repo.graphCommit && overview.repo.sourceCommit !== overview.repo.graphCommit) {
  warn(`源码 HEAD 与图谱快照不一致：${overview.repo.sourceCommit.slice(0, 12)} vs ${overview.repo.graphCommit.slice(0, 12)}`);
}

for (const message of warnings) console.warn(`⚠ ${message}`);
if (errors.length) {
  console.error(`\n✖ data:check 失败，共 ${errors.length} 项：`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}

console.log('✓ data:check 通过');
console.log(`  packages=${overview?.counts.packages} layers=${overview?.counts.layers} modules=${overview?.counts.modules} flows=${overview?.counts.flows}`);
if (repoAvailable) {
  console.log('  citations 全部有效；图谱端点、搜索索引与源码树一致');
} else {
  console.log('  citations 校验已跳过（未提供 AGH_REPO）；图谱端点与搜索索引仍已校验');
}
