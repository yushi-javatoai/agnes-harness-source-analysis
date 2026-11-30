import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const AGH_REPO = process.env.AGH_REPO || 'D:/agent_sourcecode_workspace/agnes-harness';
const CURATED = path.join(ROOT, 'data', 'curated');
const GENERATED = path.join(ROOT, 'src', 'data', 'generated');
const PUBLIC_DATA = path.join(ROOT, 'public', 'data');
const DIAGRAM_SRC = path.join(AGH_REPO, 'docs', 'qgraphflow', 'agnes-harness-architecture');
const DIAGRAM_OUT = path.join(ROOT, 'public', 'assets', 'diagrams');

const readText = (file) => fs.readFileSync(file, 'utf8');
const readJson = (file) => JSON.parse(readText(file));
const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });
const rel = (file) => path.relative(AGH_REPO, file).split(path.sep).join('/');
const exists = (file) => fs.existsSync(file);

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

if (!exists(AGH_REPO)) fail(`AGH_REPO 不存在：${AGH_REPO}`);

const curatedLayers = readJson(path.join(CURATED, 'layers.json'));
const curatedModules = readJson(path.join(CURATED, 'modules.json'));
const curatedFlows = readJson(path.join(CURATED, 'flows.json'));
const curatedSite = readJson(path.join(CURATED, 'site.json'));

const layerByPackage = new Map();
for (const layer of curatedLayers.layers) {
  for (const pkg of layer.packages) {
    if (layerByPackage.has(pkg)) fail(`包重复分层：${pkg}`);
    layerByPackage.set(pkg, layer.id);
  }
}

function listPackageDirs() {
  return fs.readdirSync(path.join(AGH_REPO, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function loadPackage(dir) {
  const file = path.join(AGH_REPO, 'packages', dir, 'package.json');
  if (!exists(file)) fail(`缺少 package.json：packages/${dir}`);
  const pkg = readJson(file);
  return {
    dir,
    name: pkg.name || `packages/${dir}`,
    description: pkg.description || '',
    version: pkg.version || '',
    exports: Object.keys(pkg.exports || {}),
    dependencies: Object.keys(pkg.dependencies || {}),
    layerId: layerByPackage.get(dir) || 'supporting',
  };
}

const packageDirs = listPackageDirs();
for (const dir of packageDirs) {
  if (!layerByPackage.has(dir)) fail(`包未归层：packages/${dir}`);
}
for (const pkg of layerByPackage.keys()) {
  if (!packageDirs.includes(pkg)) fail(`分层引用了不存在的包：packages/${pkg}`);
}
const packages = packageDirs.map(loadPackage);
const packageByDir = new Map(packages.map((pkg) => [pkg.dir, pkg]));

function normalizeLink(href, baseDir) {
  if (!href || /^(https?:|mailto:)/.test(href)) return null;
  const clean = href.split('#')[0].trim();
  if (!clean) return null;
  const joined = path.posix.normalize(path.posix.join(baseDir, clean));
  return joined.replace(/^\.\//, '');
}

function extractLinks(cell, baseDir) {
  const links = [];
  for (const match of cell.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    const target = normalizeLink(match[2], baseDir);
    if (target) links.push({ text: match[1].trim(), path: target });
  }
  return links;
}

function parseSourceMap() {
  const file = path.join(AGH_REPO, 'docs', 'develop', 'source-map.zh-CN.md');
  if (!exists(file)) fail('缺少 docs/develop/source-map.zh-CN.md');
  const lines = readText(file).split(/\r?\n/);
  const behaviors = [];
  const entries = [];
  let table = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) { table = null; continue; }
    if (/^\|[\s:-]+\|/.test(trimmed)) continue;
    const cells = trimmed.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    if (cells[0] === 'Behavior' || cells[0] === '行为') { table = 'behavior'; continue; }
    if (cells[0] === 'Entry' || cells[0] === '入口') { table = 'entry'; continue; }
    if (table === 'behavior' && cells.length >= 3) {
      behaviors.push({
        behavior: cells[0],
        mainSources: extractLinks(cells[1], 'docs/develop'),
        verification: extractLinks(cells[2], 'docs/develop'),
      });
    }
    if (table === 'entry' && cells.length >= 2) {
      entries.push({ entry: cells[0], owners: extractLinks(cells[1], 'docs/develop') });
    }
  }
  return { file: rel(file), behaviors, entries };
}

function resolveCitation(source) {
  const resolved = { ...source };
  const target = path.resolve(AGH_REPO, source.path);
  if (!exists(target)) {
    resolved.exists = false;
    return resolved;
  }
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    return { ...resolved, exists: true, kind: 'dir' };
  }
  const text = readText(target);
  const lines = text.split(/\r?\n/);
  resolved.exists = true;
  resolved.kind = 'file';
  resolved.lineCount = lines.length;
  if (source.symbol && !source.lineStart) {
    const index = lines.findIndex((line) => line.includes(source.symbol));
    if (index >= 0) {
      resolved.lineStart = index + 1;
      resolved.lineEnd = index + 1;
    }
  }
  if (resolved.lineStart) {
    const snippet = lines.slice(resolved.lineStart - 1, resolved.lineEnd || resolved.lineStart).join('\n');
    resolved.symbolFound = source.symbol ? snippet.includes(source.symbol) : true;
  }
  return resolved;
}

function resolveCitations(list = []) {
  return list.map(resolveCitation);
}

const sourceMap = parseSourceMap();

const modules = curatedModules.modules.map((module) => ({
  ...module,
  sources: resolveCitations(module.sources),
}));

const flows = curatedFlows.flows.map((flow) => ({
  ...flow,
  steps: flow.steps.map((step) => ({ ...step, sources: resolveCitations(step.sources || []) })),
  sources: resolveCitations(flow.sources),
}));

const graphFile = path.join(DIAGRAM_SRC, 'graph.json');
if (!exists(graphFile)) fail('缺少 qgraphflow graph.json');
const graph = readJson(graphFile);
const diagrams = graph.diagrams.map((diagram) => {
  const id = diagram.meta?.viewId || `diagram-${diagram.meta?.title || 'untitled'}`;
  return {
    id,
    title: diagram.meta?.title || id,
    type: diagram.meta?.diagramType || 'architecture',
    meta: diagram.meta || {},
    layout: diagram.layout || {},
    groups: diagram.groups || [],
    nodes: diagram.nodes || [],
    edges: diagram.edges || [],
    executions: diagram.executions || [],
  };
});

ensureDir(DIAGRAM_OUT);
ensureDir(PUBLIC_DATA);
ensureDir(GENERATED);

const svgFiles = [
  'diagram-1-architecture.svg',
  'diagram-2-sequence.svg',
  'diagram-3-state.svg',
  'diagram-4-deployment.svg',
];
for (const file of svgFiles) {
  const source = path.join(DIAGRAM_SRC, file);
  if (exists(source)) fs.copyFileSync(source, path.join(DIAGRAM_OUT, file));
}
fs.copyFileSync(graphFile, path.join(DIAGRAM_OUT, 'graph.json'));
fs.writeFileSync(
  path.join(DIAGRAM_OUT, 'ATTRIBUTIONS.md'),
  [
    '# 架构图资产归属',
    '',
    '- 四张 SVG 与 `graph.json` 来自 Agnes Harness 仓库 `docs/qgraphflow/agnes-harness-architecture/`。',
    '- Agnes Harness 以 Apache-2.0 许可发布。',
    '- SVG 内含 Radix Colors 的 MIT 许可头，复制时保留原样。',
    '- 本目录仅做静态展示，不修改图形语义。',
    '',
  ].join('\n'),
);

function gitHead() {
  try {
    return execFileSync('git', ['-C', AGH_REPO, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

function gitRemote() {
  try {
    return execFileSync('git', ['-C', AGH_REPO, 'remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

function normalizeRepoUrl(raw) {
  if (!raw) return null;
  const match = raw.match(/github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/);
  return match ? `https://github.com/${match[1]}/${match[2]}` : null;
}

const rootPkg = readJson(path.join(AGH_REPO, 'package.json'));
const webUiPkg = readJson(path.join(AGH_REPO, 'packages', 'web-ui', 'package.json'));
const readme = exists(path.join(AGH_REPO, 'README.zh-CN.md'))
  ? readText(path.join(AGH_REPO, 'README.zh-CN.md'))
  : '';
const appPkg = readJson(path.join(ROOT, 'package.json'));

const sourceCommit = gitHead();
const sourceRepoUrl = normalizeRepoUrl(gitRemote());
const graphCommit = diagrams[0]?.meta?.sourceCommit || null;
const releaseStatus = /pre-alpha|developer preview/i.test(readme)
  ? 'developer preview (pre-alpha)'
  : 'unknown';

const layerSummaries = curatedLayers.layers.map((layer) => ({
  ...layer,
  packages: layer.packages.map((dir) => {
    const pkg = packageByDir.get(dir);
    return {
      dir,
      name: pkg?.name || `packages/${dir}`,
      description: pkg?.description || '',
      exports: pkg?.exports || [],
      version: pkg?.version || '',
    };
  }),
}));

const counts = {
  packages: packages.length,
  layers: layerSummaries.length,
  behaviorRows: sourceMap.behaviors.length,
  entryRows: sourceMap.entries.length,
  diagrams: diagrams.length,
  diagramNodes: diagrams.reduce((sum, diagram) => sum + diagram.nodes.length, 0),
  diagramEdges: diagrams.reduce((sum, diagram) => sum + diagram.edges.length, 0),
  modules: modules.length,
  flows: flows.length,
};

const overview = {
  generatedAt: new Date().toISOString(),
  positioning: curatedSite.positioning,
  tagline: curatedSite.tagline,
  description: curatedSite.description,
  audience: curatedSite.audience,
  sourceNote: curatedSite.sourceNote,
  status: releaseStatus,
  license: rootPkg.license || 'UNKNOWN',
  repo: {
    path: AGH_REPO,
    repoUrl: sourceRepoUrl,
    sourceCommit,
    graphCommit,
    graphSourceRef: diagrams[0]?.meta?.sourceRef || null,
  },
  versions: {
    node: process.version,
    pnpm: (rootPkg.packageManager || '').replace(/^pnpm@/, ''),
    react: webUiPkg.devDependencies?.react || webUiPkg.dependencies?.react || '',
    antd: webUiPkg.dependencies?.antd || '',
    x: webUiPkg.dependencies?.['@ant-design/x'] || '',
    xyflow: appPkg.dependencies?.['@xyflow/react'] || '',
    recharts: appPkg.dependencies?.recharts || '',
  },
  counts,
  metrics: [
    { key: 'packages', label: 'packages', value: counts.packages, hint: 'pnpm monorepo' },
    { key: 'layers', label: '运行时分层', value: counts.layers, hint: '从客户端到发布' },
    { key: 'modules', label: '核心模块', value: counts.modules, hint: '每条都可溯源' },
    { key: 'flows', label: '关键流程', value: counts.flows, hint: '含失败与恢复' },
    { key: 'behaviors', label: '行为索引', value: counts.behaviorRows, hint: 'source-map 表 1' },
    { key: 'diagramNodes', label: '图谱节点', value: counts.diagramNodes, hint: '4 张既有视图' },
    { key: 'license', label: '许可证', value: overviewLicense(rootPkg.license), hint: 'Agnes Harness' },
    { key: 'status', label: '阶段', value: 'pre-alpha', hint: 'developer preview' },
  ],
};

function overviewLicense(license) {
  return license || 'Apache-2.0';
}

const layers = {
  layers: layerSummaries,
  totalPackages: packages.length,
};

function buildPackageChildren(dir) {
  const base = path.join(AGH_REPO, 'packages', dir);
  const preferred = ['src', 'test', 'testkit', 'README.md', 'package.json', 'tsconfig.json'];
  return fs.readdirSync(base, { withFileTypes: true })
    .filter((entry) => preferred.includes(entry.name))
    .map((entry) => {
      const childPath = `packages/${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        const inner = fs.readdirSync(path.join(base, entry.name), { withFileTypes: true })
          .filter((item) => item.isFile())
          .slice(0, 8)
          .map((item) => ({ key: `${childPath}/${item.name}`, title: item.name, path: `${childPath}/${item.name}`, type: 'file' }));
        return { key: childPath, title: entry.name, path: childPath, type: 'dir', children: inner };
      }
      return { key: childPath, title: entry.name, path: childPath, type: 'file' };
    });
}

function buildPackageNode(dir) {
  const pkg = packageByDir.get(dir);
  return {
    key: `packages/${dir}`,
    title: dir,
    path: `packages/${dir}`,
    type: 'package',
    packageName: pkg?.name,
    description: pkg?.description,
    exports: pkg?.exports || [],
    layerId: pkg?.layerId,
    children: buildPackageChildren(dir),
  };
}

function buildDocsNode() {
  const docsRoot = path.join(AGH_REPO, 'docs');
  const children = [];
  for (const entry of fs.readdirSync(docsRoot, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (entry.isFile() && entry.name.endsWith('.md')) {
      children.push({ key: `docs/${entry.name}`, title: entry.name, path: `docs/${entry.name}`, type: 'file' });
      continue;
    }
    if (!entry.isDirectory() || entry.name === 'assets') continue;
    const inner = [];
    for (const item of fs.readdirSync(path.join(docsRoot, entry.name), { withFileTypes: true })) {
      if (item.isFile() && item.name.endsWith('.md')) {
        inner.push({ key: `docs/${entry.name}/${item.name}`, title: item.name, path: `docs/${entry.name}/${item.name}`, type: 'file' });
      }
    }
    if (inner.length) children.push({ key: `docs/${entry.name}`, title: entry.name, path: `docs/${entry.name}`, type: 'dir', children: inner });
  }
  return { key: 'docs', title: 'docs', path: 'docs', type: 'dir', children };
}

function buildToolsNode() {
  const toolsRoot = path.join(AGH_REPO, 'tools');
  const children = [];
  for (const entry of fs.readdirSync(toolsRoot, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const childPath = `tools/${entry.name}`;
    if (entry.isDirectory()) {
      const inner = fs.readdirSync(path.join(toolsRoot, entry.name), { withFileTypes: true })
        .filter((item) => item.isFile())
        .slice(0, 8)
        .map((item) => ({ key: `${childPath}/${item.name}`, title: item.name, path: `${childPath}/${item.name}`, type: 'file' }));
      children.push({ key: childPath, title: entry.name, path: childPath, type: 'dir', children: inner });
    } else {
      children.push({ key: childPath, title: entry.name, path: childPath, type: 'file' });
    }
  }
  return { key: 'tools', title: 'tools', path: 'tools', type: 'dir', children };
}

const sourceTree = {
  packageCount: packages.length,
  tree: [
    { key: 'packages', title: 'packages', path: 'packages', type: 'dir', children: packageDirs.map(buildPackageNode) },
    buildDocsNode(),
    buildToolsNode(),
  ],
};

const searchEntries = [];
const pushEntry = (entry) => searchEntries.push(entry);

for (const module of modules) {
  pushEntry({
    id: `module:${module.id}`,
    type: 'module',
    title: module.title,
    subtitle: module.summary,
    keywords: [...(module.keywords || []), module.monogram, module.layerId],
    route: `/modules/${module.id}/`,
    text: [module.summary, ...(module.responsibilities || []), ...(module.invariants || [])].join(' '),
  });
}
for (const flow of flows) {
  pushEntry({
    id: `flow:${flow.id}`,
    type: 'flow',
    title: flow.title,
    subtitle: flow.summary,
    keywords: flow.keywords || [],
    route: `/flows/${flow.id}/`,
    text: [flow.summary, ...flow.steps.map((step) => step.label)].join(' '),
  });
}
for (const pkg of packages) {
  pushEntry({
    id: `package:${pkg.dir}`,
    type: 'package',
    title: pkg.name,
    subtitle: pkg.description || pkg.dir,
    keywords: [pkg.dir, pkg.layerId, ...pkg.exports.slice(0, 6)],
    route: `/source-tree/?path=${encodeURIComponent(`packages/${pkg.dir}`)}`,
    text: [pkg.description, pkg.dir, ...pkg.exports].join(' '),
  });
}
for (const behavior of sourceMap.behaviors) {
  const target = behavior.mainSources[0]?.path;
  pushEntry({
    id: `behavior:${behavior.behavior}`,
    type: 'behavior',
    title: behavior.behavior,
    subtitle: behavior.mainSources.map((item) => item.path).join(' · '),
    keywords: behavior.mainSources.map((item) => item.text),
    route: target ? `/source-tree/?path=${encodeURIComponent(target)}` : '/source-tree/',
    text: [behavior.behavior, ...behavior.mainSources.map((item) => `${item.text} ${item.path}`)].join(' '),
  });
}
for (const diagram of diagrams) {
  for (const node of diagram.nodes) {
    pushEntry({
      id: `diagram:${diagram.id}:${node.id}`,
      type: 'diagram',
      title: node.label || node.id,
      subtitle: `${diagram.title} · ${node.subtitle || node.kind || ''}`,
      keywords: [diagram.title, node.kind, node.module, ...(node.facts || [])],
      route: `/architecture/?view=${encodeURIComponent(diagram.id)}&node=${encodeURIComponent(node.id)}`,
      text: [node.label, node.subtitle, ...(node.facts || [])].filter(Boolean).join(' '),
    });
  }
}

const outputs = {
  overview,
  layers,
  modules: { modules },
  flows: { flows },
  diagrams: { diagrams },
  'source-tree': sourceTree,
  'source-index': {
    behaviors: sourceMap.behaviors,
    entries: sourceMap.entries,
    file: sourceMap.file,
  },
  'search-index': { entries: searchEntries },
};

for (const [key, value] of Object.entries(outputs)) {
  const serialized = `${JSON.stringify(value, null, 2)}\n`;
  fs.writeFileSync(path.join(GENERATED, `${key}.json`), serialized);
  fs.writeFileSync(path.join(PUBLIC_DATA, `${key}.json`), serialized);
}

console.log(`✓ 数据生成完成：${AGH_REPO}`);
console.log(`  packages=${counts.packages} layers=${counts.layers} modules=${counts.modules} flows=${counts.flows}`);
console.log(`  behaviors=${counts.behaviorRows} diagrams=${counts.diagrams} nodes=${counts.diagramNodes} edges=${counts.diagramEdges}`);
console.log(`  sourceCommit=${sourceCommit?.slice(0, 12) || 'unknown'} graphCommit=${graphCommit?.slice(0, 12) || 'unknown'}`);
console.log(`  输出：src/data/generated 与 public/data`);
