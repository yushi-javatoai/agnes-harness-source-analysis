# Agnes Harness Source Analysis · 源码解剖课

<p align="center">
  <a href="https://yushi-javatoai.github.io/agnes-harness-source-analysis/">
    <img src="docs/assets/hero.webp" alt="Agnes Harness 源码解剖课首页：从一条提示，读成一张系统地图" width="100%" />
  </a>
</p>

<div align="center">

### 把 Agnes Harness 的 70 个包，读成四卷 22 讲的系统地图。

**课程式首页 · 四卷 22 讲 · 12 个核心模块 · 5 条端到端流程 · 全站可搜索、逐条可追溯。**

**[在线体验](https://yushi-javatoai.github.io/agnes-harness-source-analysis/)** · **[GitHub 仓库](https://github.com/yushi-javatoai/agnes-harness-source-analysis)**

<img src="https://img.shields.io/badge/live-agnes--harness--source--analysis-C0481E?style=flat-square" alt="在线站点" />
<img src="https://img.shields.io/badge/course-4_volumes_%C2%B7_22_lessons-FAC94A?style=flat-square" alt="四卷 22 讲" />
<img src="https://img.shields.io/badge/license-Apache--2.0-2F4F4F?style=flat-square" alt="Apache-2.0" />
<img src="https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square" alt="React 18.3" />
<img src="https://img.shields.io/badge/Vite-7-646CFF?style=flat-square" alt="Vite 7" />
<img src="https://img.shields.io/badge/antd-6-1677FF?style=flat-square" alt="antd 6" />
<img src="https://img.shields.io/badge/React_Flow-13-FF0072?style=flat-square" alt="React Flow 13" />
<img src="https://img.shields.io/badge/Node-%E2%89%A5%2024.10-339933?style=flat-square" alt="Node.js 24.10 及以上" />
<img src="https://img.shields.io/badge/status-public_preview-f59e0b?style=flat-square" alt="公开预览" />

</div>

> Agnes Harness Source Analysis 是一个独立、开源的源码分析站点。它不修改 [Agnes Harness](https://github.com/AgnesAI-Labs/agnes-harness)，只把公开文档、源码结构与既有架构图整理成可阅读、可搜索、可核对的界面。

<details>
<summary><kbd>目录</kbd></summary>

- [为什么做这个](#为什么做这个)
- [30 秒看懂](#30-秒看懂)
- [开发现场](#开发现场)
- [核心能力](#核心能力)
- [截图](#截图)
- [源码直达](#源码直达)
- [数据如何变成页面](#数据如何变成页面)
- [快速开始](#快速开始)
- [技术栈](#技术栈)
- [设计说明](#设计说明)
- [目录结构](#目录结构)
- [数据来源与许可](#数据来源与许可)
- [贡献与路线图](#贡献与路线图)
- [Star 趋势](#star-趋势)
- [License](#license)

</details>

## 为什么做这个

Agnes Harness 是一个面向前线交付工程（FDE）的插件化智能体框架。它的复杂度不集中在某个函数，而分散在跨层接缝里：

- Core 的状态机与账本，决定什么事实可以恢复；
- Host 的装配与 provider 选择，决定缺什么接缝时必须拒绝；
- daemon / worker 的控制面，决定会话、审批与取消如何路由；
- `decision/state` 的审批权威，决定人工答案何时被消费、何时以 `approval-resume` 续接；
- PackageManager 的 generation 与热更新，决定保留会话如何不被新代码静默替换。

读源码时，真正难的不是找到一个文件，而是同时回答：**谁拥有状态？谁只能提供接缝？失败后谁来恢复？**

这个站点把这些问题变成一张可交互的地图：从一条提示词出发，沿着 SDK、daemon、Host 与 Core 的接缝，抵达模型、工具、审批与账本。

## 30 秒看懂

- **课程式结构**：深色 Hero、四卷课程地图、左侧章节目录与右侧本讲目录，22 讲连续编号并支持上一讲/下一讲。
- **一张图看懂运行时**：客户端、daemon、Host、Core、AI、插件与资源治理的关系，节点可点击查看事实与源码。
- **12 个核心模块**：执行循环、daemon/会话、Host 装配、工具系统、插件运行时、权限审批、协议/SDK、Web、账本、模型、MCP/Skills、发布。
- **5 条关键流程**：请求往返、Web 双通道、审批/挂起/未知结果对账、插件热更新、取消与恢复。
- **70 个包 + 源码地图**：包名、描述、公开 exports、所属分层，支持路径与关键词过滤。
- **全站搜索**：`Ctrl/Cmd + K` 搜索模块、流程、包、行为索引与图节点，直接跳转。
- **源码直达**：点击源码树文件、模块引用或图谱节点的源码入口，跳到 Agnes Harness 公开仓库的固定 commit 与行号。
- **事实可核对**：每条结论带仓库路径与行号；构建时校验失效引用，而不是把推测写成结论。

## 开发现场



<table align="center">
  <tr>
    <td align="center"><img src="docs/assets/memes/readme.webp" height="150" alt="README 试错梗图" /><br /><sub>README 先读，再试</sub></td>
    <td align="center"><img src="docs/assets/memes/works-on-my-machine.webp" height="150" alt="It works on my computer 梗图" /><br /><sub>本地能跑 ≠ 线上能跑</sub></td>
    <td align="center"><img src="docs/assets/memes/code-comments.webp" height="150" alt="代码注释梗图" /><br /><sub>代码注释的真相</sub></td>
  </tr>
</table>



## 核心能力

| 能力 | 你可以做什么 |
| --- | --- |
| **课程式阅读** | 从课程首页进入四卷 22 讲；每讲有站点式章节、右栏目录、快照信息与上一讲/下一讲。 |
| **交互式架构图谱** | 在 4 张视图之间切换；默认「阅读模式」放大节点，也可切回「全图」总览；点击节点查看事实、源码位置与关联模块。 |
| **核心模块详解** | 每个模块都有职责、状态归属、生命周期与失败语义、依赖、不变量、常见误区、相关测试和源码入口。 |
| **关键流程** | 用 React Flow 呈现主路径与分支：审批等待期、`approval-resume`、`TOOL_NOT_STARTED`、未知结果人工核对、热更新补偿。 |
| **源码地图** | 展开 `packages/`、`docs/`、`tools/`；包节点展示描述、exports 与所属层。点击文件右侧箭头或详情里的「在 GitHub 查看源码」，跳到固定 commit 的对应文件；带行号的引用会直接定位到 `#Lx-Ly`。 |
| **全站搜索** | 本地与静态构建都可用；输入中文、英文标识符或源码路径，按模块/流程/包/行为/图节点分组跳转。 |
| **可追溯数据** | 从 AGH 仓库抽取包、`source-map` 行为索引与 qgraphflow 图谱，再与人工策展的模块/流程合并；`data:check` 逐条校验。 |

## 截图

<p align="center">
  <img src="docs/assets/tour.gif" alt="Agnes Harness 源码解剖课动态导览：课程首页、课程地图、搜索、系统一览、架构图谱、模块详情、关键流程与源码地图" width="88%" />
</p>

<p align="center"><sub>动态导览：课程首页 → 课程地图 → 搜索 → 系统一览 → 架构图谱 → 模块详情 → 关键流程 → 源码地图</sub></p>

### 静态页面

| 架构图谱（阅读模式） | 核心模块索引 |
| --- | --- |
| <img src="docs/assets/architecture.webp" alt="架构图谱阅读模式" width="100%" /> | <img src="docs/assets/modules.webp" alt="核心模块索引" width="100%" /> |

| 模块详情 | 关键流程 |
| --- | --- |
| <img src="docs/assets/module-detail.webp" alt="执行循环与恢复模块详情" width="100%" /> | <img src="docs/assets/flow-detail.webp" alt="审批、挂起与未知结果对账流程" width="100%" /> |

| 源码地图 | 全站搜索 |
| --- | --- |
| <img src="docs/assets/source-tree.webp" alt="源码地图与包详情" width="100%" /> | <img src="docs/assets/search.webp" alt="全站搜索 decision/state" width="100%" /> |

| 移动端课程首页 | 移动端架构图谱 |
| --- | --- |
| <img src="docs/assets/mobile.webp" alt="移动端课程首页" width="180" /> | <img src="docs/assets/mobile-architecture.webp" alt="移动端架构图谱" width="180" /> |

## 源码直达

<p align="center">
  <img src="docs/assets/sources.webp" alt="模块源码入口：每条引用带 GitHub 外链，固定到 AGH 源码 commit 与行号" width="100%" />
</p>

<p align="center"><sub>源码树文件、模块引用和图谱节点都固定到 <code>sourceCommit</code>；带行号的引用会直接定位到 GitHub 的 <code>#Lx-Ly</code>。</sub></p>

## 数据如何变成页面

```mermaid
flowchart LR
  A[agnes-harness 仓库] --> B[scripts/extract.mjs]
  C[data/curated/*.json] --> B
  B --> D[src/data/generated + public/data]
  D --> E[React + Vite]
  D --> F[Fastify /api 仅本地]
  E --> G[dist 静态站点]
  C --> H[pnpm data:check]
  D --> H
  H --> G
```

数据来源分为两类：

- **自动抽取的机器事实**：`packages/*/package.json`（70 个包与 exports）、`docs/develop/source-map.zh-CN.md`（29 条行为索引 + 7 条入口归属）、qgraphflow 的 4 张图（33 个节点、49 条边）与四张 SVG。
- **人工策展的判断与文案**：`data/curated/layers.json`、`modules.json`、`flows.json`。它们只覆盖文案字段；路径、行号、包名与计数以抽取结果为准。

`pnpm data:check` 会检查：

- 引用文件存在、行号有效、可选 `symbol` 命中；
- 70 个包恰好归入 10 个分层；
- 图谱边端点存在，搜索索引指向的模块/流程/图节点存在；
- 源码树路径存在；
- 生产 `dist` 中没有混入 `/api` 请求，单 JSON 与整站体积在上限内。

## 快速开始

需要 Node.js `>= 24.10` 与 pnpm `10.34.5`。

```sh
git clone https://github.com/yushi-javatoai/agnes-harness-source-analysis.git
cd agnes-harness-source-analysis
pnpm install

# 从本地 Agnes Harness checkout 重新抽取数据
AGH_REPO=/path/to/agnes-harness pnpm data:build
pnpm data:check
pnpm dev
```

Windows PowerShell：

```powershell
$env:AGH_REPO = "D:\path\to\agnes-harness"
pnpm data:build
```

`pnpm dev` 同时启动 Vite（`127.0.0.1:5173`）与本地只读 Fastify API（`127.0.0.1:8787`）。Vite 将 `/api` 代理到本地 API。

> 仓库已提交 `public/data` 的生成结果，因此没有 AGH checkout 也能直接 `pnpm dev` / `pnpm build`。设置 `AGH_REPO` 后运行 `pnpm data:check` 才会执行完整的仓库路径与行号校验。

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm data:build` | 从 `AGH_REPO` 重新生成数据，并同步到 `src/data/generated` 与 `public/data` |
| `pnpm data:check` | 校验引用、分层、图谱端点、搜索索引、源码树与产物体积 |
| `pnpm dev` | 启动前端与本地只读 API |
| `pnpm typecheck` | TypeScript 全量类型检查 |
| `pnpm build` | data check → typecheck → Vite build → dist 静态断言 |
| `pnpm preview` | 以静态数据预览 `dist` |
| `pnpm build:pages` | 生成 GitHub Pages 子路径版本到 `dist-pages`（含 404.html 深链回退） |

可选的浏览器巡检（需要本机 Chrome）：

```sh
pnpm preview
pnpm audit:ui
```

## 技术栈

| 层 | 选择 |
| --- | --- |
| 前端 | React 18.3 + TypeScript + Vite 7 |
| UI | antd 6.6 + `@ant-design/x` 2.9 |
| 图谱 | `@xyflow/react` 13 |
| 图表 | recharts 3 |
| 本地 API | Fastify 5 + tsx（只读，仅用于开发） |
| 数据管线 | Node.js ESM 脚本 + JSON |
| 发布 | GitHub Pages（`dist-pages` + `404.html` SPA 深链回退） |
| 设计契约 | 参考站同源的纸感课程设计系统：`tokens.css` + `course.css` 双层 token |

## 设计说明

站点采用课程式 Neo-brutalist 纸感方向：奶油纸底（`#F5EDDB`）、墨黑正文、明黄 CTA（`#FAC94A`）、锈橙编号（`#C0481E`）、Alimama 数黑标题与硬投影胶囊按钮。

- 课程页三栏：260px 章节目录 | 788px 正文 | 220px 本讲目录；交互图谱与源码地图使用无右栏的全宽变体。
- 正文 16–17.5px / 行高 1.95，导航与目录 13.5–14.5px，元信息不低于 11px；100% 浏览器缩放下优先保证可读性。
- 标题字体自托管 `public/fonts/AlimamaShuHeiTi-Bold.woff2`，正文回退 PingFang SC / Microsoft YaHei，代码回退 JetBrains Mono / Consolas，站点不依赖外部字体 CDN。
- 1600 / 1440 / 1024 / 390 四档响应式；≤1100 隐藏左右栏，移动端使用课程抽屉。
- 滚动揭示、卡片硬投影位移与 `prefers-reduced-motion` 降级；可见焦点与非颜色单一编码。

## 目录结构

```text
agnes-harness-source-analysis/
├─ src/                    React 页面、组件、数据客户端与样式
│  ├─ course.ts            四卷 22 讲课程清单、层级色映射与上一讲/下一讲
│  ├─ components/course/   课程外壳、章节目录、右栏目录、Station 与 Reveal
│  ├─ routes/              课程首页 / 概览 / 架构 / 模块 / 流程 / 源码树
│  └─ data/                types、client、generated JSON
├─ server/                 本地 Fastify 只读 API
├─ scripts/                extract、check、visual-audit
├─ data/curated/           分层、12 个模块、5 条流程
├─ public/data/            静态数据产物
├─ public/assets/diagrams/ qgraphflow SVG、graph.json 与归属说明
├─ docs/assets/            README 截图与静态表情图
├─ dist/                   构建产物（不提交）
└─ LICENSE / NOTICE
```

## 数据来源与许可

- 本项目是独立的源码分析站点，不是 [Agnes Harness](https://github.com/AgnesAI-Labs/agnes-harness) 官方仓库，也不修改 AGH 源码。站点内的源码链接固定到 `sourceCommit`，避免上游 `main` 漂移后指向错误行号。
- Agnes Harness 以 **Apache-2.0** 许可发布；本仓库对其公开文档与源码结构的整理遵循同一许可。
- `public/assets/diagrams/` 中的四张 SVG 与 `graph.json` 来自 AGH 仓库的 `docs/qgraphflow/agnes-harness-architecture/`，保留原有来源说明与嵌入式 Radix Colors MIT 许可头；详见 [`public/assets/diagrams/ATTRIBUTIONS.md`](public/assets/diagrams/ATTRIBUTIONS.md)。
- README 静态截图由 `scripts/readme-shots.mjs` 从本地预览捕获，动态导览为本地预览录制的 GIF；均随仓库以 Apache-2.0 发布。
- 站点只展示公开源码路径与架构事实，不包含凭据、客户数据或私有轨迹。

## 贡献与路线图

欢迎 Issue、PR 与架构纠错。提交前请至少运行：

```sh
AGH_REPO=/path/to/agnes-harness pnpm data:build
AGH_REPO=/path/to/agnes-harness pnpm data:check
pnpm typecheck
pnpm build
```

后续可以继续做：

- 增加更多跨层流程：MCP 调用生命周期、Skills 刷新、内存审批；
- 为 70 个包增加包级深潜页与依赖关系视图；
- 导出可分享的架构快照、增加中英双语；
- 把引用校验接入 CI，在 AGH 上游变更时自动提示失效引用。

## 📈 Star 趋势

<a href="https://star-history.com/#yushi-javatoai/agnes-harness-source-analysis&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=yushi-javatoai/agnes-harness-source-analysis&type=Date&theme=dark">
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=yushi-javatoai/agnes-harness-source-analysis&type=Date">
    <img alt="agnes-harness-source-analysis 的 GitHub Star 增长曲线" src="https://api.star-history.com/svg?repos=yushi-javatoai/agnes-harness-source-analysis&type=Date">
  </picture>
</a>

## License

[Apache-2.0](LICENSE)。详见 [NOTICE](NOTICE)。
