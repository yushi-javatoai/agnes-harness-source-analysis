import flowsJson from './data/generated/flows.json';
import modulesJson from './data/generated/modules.json';
import overviewJson from './data/generated/overview.json';
import type { FlowData, FlowsResponse, ModuleData, ModulesResponse, Overview } from './data/types';

export type CourseKind = 'overview' | 'architecture' | 'index' | 'module' | 'flow' | 'source';

export interface CourseLesson {
  key: string;
  no: string;
  volumeId: string;
  title: string;
  short: string;
  summary: string;
  path: string;
  kind: CourseKind;
  eyebrow?: string;
  monogram?: string;
  chips: string[];
}

export interface CourseVolume {
  id: string;
  badge: string;
  title: string;
  question: string;
  path: string;
  lessons: CourseLesson[];
}

const modules = (modulesJson as ModulesResponse).modules;
const flows = (flowsJson as FlowsResponse).flows;
const overview = overviewJson as Overview;

export const COURSE_META = overview;

const KIND_CHIP: Record<CourseKind, string> = {
  overview: '阅读',
  architecture: '交互图谱',
  index: '卷首',
  module: '模块',
  flow: '流程',
  source: '源码',
};

function lesson(
  no: number,
  volumeId: string,
  data: Omit<CourseLesson, 'key' | 'no' | 'volumeId' | 'chips'> & { chips?: string[] },
): CourseLesson {
  return {
    ...data,
    key: data.path,
    no: String(no).padStart(2, '0'),
    volumeId,
    chips: data.chips ?? [KIND_CHIP[data.kind]],
  };
}

const volumeOne: CourseVolume = {
  id: 'volume-1',
  badge: '卷一',
  title: '建立全貌',
  question: '先看懂它为什么存在、怎样组成。',
  path: '/overview/',
  lessons: [
    lesson(1, 'volume-1', {
      title: '系统一览',
      short: '系统一览',
      summary: '从一条提示出发，先看清分层、模块与流程的全局位置。',
      path: '/overview/',
      kind: 'overview',
      chips: ['阅读', `${overview.counts.packages} 包`],
    }),
    lesson(2, 'volume-1', {
      title: '架构图谱',
      short: '架构图谱',
      summary: '在四张可交互视图之间切换，点击节点核对事实与源码位置。',
      path: '/architecture/',
      kind: 'architecture',
    }),
  ],
};

const MODULE_SHORT: Record<string, string> = {
  'execution-loop': '执行循环与恢复',
  'daemon-sessions': 'daemon 与会话控制',
  'host-assembly': 'Host 装配与接缝',
  'tool-system': '工具系统',
  'plugin-runtime': '插件运行时',
  'permissions-approvals': '权限与审批',
  'protocol-sdk': '协议与 SDK',
  'web-frontend': 'Web 工作台',
  'memory-ledger': '账本与记忆',
  'ai-models': '模型接入',
  'mcp-skills': 'MCP 与 Skills',
  'runtime-release': '运行时与发布',
};

const moduleLessons: CourseLesson[] = modules.map((item: ModuleData, index) =>
  lesson(index + 4, 'volume-2', {
    title: item.title,
    short: MODULE_SHORT[item.id] ?? item.title,
    summary: item.summary,
    path: `/modules/${item.id}/`,
    kind: 'module',
    eyebrow: item.eyebrow,
    monogram: item.monogram,
    chips: [KIND_CHIP.module, ...item.keywords.slice(0, 1)],
  }),
);

const volumeTwo: CourseVolume = {
  id: 'volume-2',
  badge: '卷二',
  title: '拆解核心',
  question: '十二个核心模块，各自拥有什么、又拒绝什么。',
  path: '/modules/',
  lessons: [
    lesson(3, 'volume-2', {
      title: '核心模块总览',
      short: '模块总览',
      summary: '按职责、状态归属与失败语义浏览十二个核心模块。',
      path: '/modules/',
      kind: 'index',
      chips: ['卷首', `${modules.length} 模块`],
    }),
    ...moduleLessons,
  ],
};

const flowLessons: CourseLesson[] = flows.map((item: FlowData, index) =>
  lesson(index + 17, 'volume-3', {
    title: item.title,
    short: item.title,
    summary: item.summary,
    path: `/flows/${item.id}/`,
    kind: 'flow',
    eyebrow: item.eyebrow,
    chips: [KIND_CHIP.flow, `${item.steps.length} 步`],
  }),
);

const volumeThree: CourseVolume = {
  id: 'volume-3',
  badge: '卷三',
  title: '走通流程',
  question: '五条端到端链路，主路径与失败分支怎样收口。',
  path: '/flows/',
  lessons: [
    lesson(16, 'volume-3', {
      title: '关键流程总览',
      short: '流程总览',
      summary: '请求往返、双通道、审批、热更新与恢复：五条链路一次看全。',
      path: '/flows/',
      kind: 'index',
      chips: ['卷首', `${flows.length} 流程`],
    }),
    ...flowLessons,
  ],
};

const volumeFour: CourseVolume = {
  id: 'volume-4',
  badge: '卷四',
  title: '深入源码',
  question: '把结论落回固定 commit 的路径与行号。',
  path: '/source-tree/',
  lessons: [
    lesson(22, 'volume-4', {
      title: '源码地图',
      short: '源码地图',
      summary: '按包、目录与文件浏览源码树，每条引用都能落到 GitHub 固定行号。',
      path: '/source-tree/',
      kind: 'source',
    }),
  ],
};

export const COURSE_VOLUMES: CourseVolume[] = [volumeOne, volumeTwo, volumeThree, volumeFour];

export const COURSE_LESSONS: CourseLesson[] = COURSE_VOLUMES.flatMap((volume) => volume.lessons);

export const COURSE_LESSON_COUNT = COURSE_LESSONS.length;

function normalizePath(pathname: string) {
  const clean = pathname.split('?')[0].split('#')[0];
  if (clean === '/') return '/';
  return clean.endsWith('/') ? clean : `${clean}/`;
}

export function lessonByPath(pathname: string): CourseLesson | undefined {
  const path = normalizePath(pathname);
  return COURSE_LESSONS.find((item) => item.path === path);
}

export function volumeByPath(pathname: string): CourseVolume | undefined {
  const current = lessonByPath(pathname);
  if (!current) return undefined;
  return COURSE_VOLUMES.find((volume) => volume.id === current.volumeId);
}

export function lessonNeighbors(pathname: string): { prev?: CourseLesson; next?: CourseLesson } {
  const path = normalizePath(pathname);
  const index = COURSE_LESSONS.findIndex((item) => item.path === path);
  if (index < 0) return {};
  return {
    prev: index > 0 ? COURSE_LESSONS[index - 1] : undefined,
    next: index < COURSE_LESSONS.length - 1 ? COURSE_LESSONS[index + 1] : undefined,
  };
}

export function lessonPath(path: string) {
  return normalizePath(path);
}

export function isPathActive(current: string, target: string) {
  return normalizePath(current) === normalizePath(target);
}

const LAYER_COLORS: Record<string, string> = {
  clients: '#c0481e',
  daemon: '#3e6b8f',
  host: '#b5721f',
  core: '#7d5a83',
  'ai-base-code': '#5b7a4a',
  protocol: '#53687f',
  'plugin-runtime': '#a2573f',
  'resource-governance': '#6b7a2f',
  'web-ui': '#2f6fa8',
  supporting: '#7a6a58',
};

const FALLBACK_COLORS = ['#c0481e', '#3e6b8f', '#b5721f', '#7d5a83', '#5b7a4a', '#53687f', '#a2573f', '#6b7a2f', '#2f6fa8', '#7a6a58'];

export function layerColor(layer: { id?: string; color?: string } | string | undefined, fallbackIndex = 0): string {
  const id = typeof layer === 'string' ? layer : layer?.id;
  if (id && LAYER_COLORS[id]) return LAYER_COLORS[id];
  return FALLBACK_COLORS[fallbackIndex % FALLBACK_COLORS.length];
}

export function chartColor(index: number) {
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

export const THREAD_STEPS = [
  { no: '01', title: '客户端发起', body: 'SDK 或 Web 把一条提示与上下文送进 daemon。' },
  { no: '02', title: 'daemon 路由', body: '控制面绑定会话、审批与取消，选择可用的 Host。' },
  { no: '03', title: 'Host 装配', body: '按配置装载插件，把模型、工具与存储接成运行底座。' },
  { no: '04', title: 'Core 执行', body: 'Agent Loop 调用模型与工具，在接缝处留下状态。' },
  { no: '05', title: '账本落定', body: '事件写入可恢复的账本，界面与记忆读取同一事实。' },
];
