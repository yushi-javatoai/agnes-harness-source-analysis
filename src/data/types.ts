export type DatasetKey =
  | 'overview'
  | 'layers'
  | 'modules'
  | 'flows'
  | 'diagrams'
  | 'source-tree'
  | 'source-index'
  | 'search-index';

export interface Citation {
  path: string;
  lineStart?: number;
  lineEnd?: number;
  symbol?: string;
  note?: string;
  exists?: boolean;
  kind?: 'file' | 'dir';
  lineCount?: number;
  symbolFound?: boolean;
}

export interface Metric {
  key: string;
  label: string;
  value: number | string;
  hint?: string;
}

export interface Overview {
  generatedAt: string;
  positioning: string;
  tagline: string;
  description: string;
  audience: string;
  sourceNote: string;
  status: string;
  license: string;
  repo: {
    path: string;
    repoUrl: string | null;
    sourceCommit: string | null;
    graphCommit: string | null;
    graphSourceRef: string | null;
  };
  versions: Record<string, string>;
  counts: {
    packages: number;
    layers: number;
    behaviorRows: number;
    entryRows: number;
    diagrams: number;
    diagramNodes: number;
    diagramEdges: number;
    modules: number;
    flows: number;
  };
  metrics: Metric[];
}

export interface LayerPackage {
  dir: string;
  name: string;
  description: string;
  exports: string[];
  version: string;
}

export interface Layer {
  id: string;
  name: string;
  description: string;
  color: string;
  packages: LayerPackage[];
}

export interface LayersResponse {
  layers: Layer[];
  totalPackages: number;
}

export interface ModuleData {
  id: string;
  title: string;
  monogram: string;
  eyebrow: string;
  layerId: string;
  summary: string;
  keywords: string[];
  responsibilities: string[];
  stateOwnership: string;
  lifecycle: string[];
  dependencies: string[];
  invariants: string[];
  pitfalls: string[];
  tests: string[];
  relatedFlows: string[];
  sources: Citation[];
}

export interface ModulesResponse {
  modules: ModuleData[];
}

export interface FlowActor {
  id: string;
  label: string;
  note: string;
}

export interface FlowStep {
  id: string;
  actor: string;
  label: string;
  detail: string;
  sources?: Citation[];
}

export interface FlowBranch {
  from: string;
  to: string;
  label: string;
  condition: string;
  tone: 'indigo' | 'amber' | 'red';
}

export interface FlowData {
  id: string;
  title: string;
  eyebrow: string;
  summary: string;
  keywords: string[];
  actors: FlowActor[];
  steps: FlowStep[];
  branches: FlowBranch[];
  failureModes: string[];
  invariants: string[];
  relatedModules: string[];
  sources: Citation[];
}

export interface FlowsResponse {
  flows: FlowData[];
}

export interface DiagramSource {
  file: string;
  lineStart?: number;
  lineEnd?: number;
  symbol?: string;
  kind?: string;
}

export interface DiagramNodeData {
  id: string;
  label: string;
  kind?: string;
  module?: string;
  subtitle?: string;
  facts?: string[];
  source?: DiagramSource;
  position: { x: number; y: number };
  size?: { width: number; height: number };
}

export interface DiagramEdgeData {
  id: string;
  source: string;
  target: string;
  kind?: string;
  label?: string;
  evidence?: string;
  site?: DiagramSource;
  route?: {
    via?: { x: number; y: number }[];
    labelAt?: { x: number; y: number };
    messageY?: number;
  };
}

export interface DiagramGroupData {
  id: string;
  label: string;
  kind?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export interface DiagramData {
  id: string;
  title: string;
  type: string;
  meta: {
    title?: string;
    viewId?: string;
    diagramType?: string;
    sourceRef?: string;
    locale?: string;
    scope?: string;
    notes?: string[];
    sourceFiles?: Record<string, string>;
    sourceCommit?: string;
  };
  layout: Record<string, unknown>;
  groups: DiagramGroupData[];
  nodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
  executions: unknown[];
}

export interface DiagramsResponse {
  diagrams: DiagramData[];
}

export interface SourceTreeNode {
  key: string;
  title: string;
  path: string;
  type: 'dir' | 'file' | 'package';
  packageName?: string;
  description?: string;
  exports?: string[];
  layerId?: string;
  children?: SourceTreeNode[];
}

export interface SourceTreeResponse {
  packageCount: number;
  tree: SourceTreeNode[];
}

export interface SourceMapLink {
  text: string;
  path: string;
}

export interface SourceIndexResponse {
  file: string;
  behaviors: {
    behavior: string;
    mainSources: SourceMapLink[];
    verification: SourceMapLink[];
  }[];
  entries: {
    entry: string;
    owners: SourceMapLink[];
  }[];
}

export type SearchEntryType = 'module' | 'flow' | 'package' | 'behavior' | 'diagram';

export interface SearchEntry {
  id: string;
  type: SearchEntryType;
  title: string;
  subtitle: string;
  keywords: string[];
  route: string;
  text: string;
}

export interface SearchIndexResponse {
  entries: SearchEntry[];
}
