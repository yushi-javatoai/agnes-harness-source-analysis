import { useEffect, useMemo, useState } from 'react';
import { Alert, Drawer, Segmented, Tabs, Tag, Typography } from 'antd';
import { GithubOutlined, ExportOutlined } from '@ant-design/icons';
import { Link, useSearchParams } from 'react-router-dom';
import { useDataset } from '../data/client';
import type { DiagramData, DiagramNodeData, DiagramsResponse } from '../data/types';
import { buildGitHubUrl, useRepoMeta } from '../sourceLinks';
import { DiagramCanvas } from '../components/DiagramCanvas';
import { SvgViewer } from '../components/SvgViewer';
import { CommitBadge, ErrorState, LoadingState } from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';
import { Station } from '../components/course/Station';

const KIND_LABELS: Record<string, string> = {
  system: '子系统',
  actor: '参与者',
  process: '进程',
  store: '存储',
  external: '外部端点',
  device: '设备',
  network: '网络',
  host: '工作站',
  initial: '起点',
  state: '状态',
  final: '终点',
  runtime: '运行时',
  service: '服务',
  component: '组件',
  business: '业务模块',
  database: '数据库',
  gateway: '网关',
};

const SVG_BY_VIEW: Record<string, string> = {
  'request-flow': `${import.meta.env.BASE_URL}assets/diagrams/diagram-2-sequence.svg`,
};

function kindLabel(kind: string) {
  return KIND_LABELS[kind] ?? kind;
}

export function ArchitecturePage() {
  const repo = useRepoMeta();
  const { data, loading, error, reload } = useDataset<DiagramsResponse>('diagrams');
  const [params, setParams] = useSearchParams();
  const [kind, setKind] = useState('all');
  const [density, setDensity] = useState<'overview' | 'reading'>('reading');
  const [selected, setSelected] = useState<DiagramNodeData | null>(null);

  const view = params.get('view') ?? 'architecture';
  const diagram = useMemo(
    () => data?.diagrams.find((item) => item.id === view) ?? data?.diagrams[0],
    [data, view],
  );

  useEffect(() => {
    const nodeId = params.get('node');
    if (!nodeId || !diagram) return;
    const node = diagram.nodes.find((item) => item.id === nodeId);
    if (node) setSelected(node);
  }, [params, diagram]);

  const kinds = useMemo(
    () => Array.from(new Set((diagram?.nodes ?? []).map((node) => node.kind ?? 'system'))),
    [diagram],
  );

  const filtered = useMemo<DiagramData | undefined>(() => {
    if (!diagram || kind === 'all') return diagram;
    const nodes = diagram.nodes.filter((node) => (node.kind ?? 'system') === kind);
    const ids = new Set(nodes.map((node) => node.id));
    return {
      ...diagram,
      nodes,
      edges: diagram.edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)),
    };
  }, [diagram, kind]);

  const changeView = (next: string) => {
    setKind('all');
    setParams(next === 'architecture' ? {} : { view: next });
    setSelected(null);
  };

  const openNode = (node: DiagramNodeData) => {
    setSelected(node);
    const next = new URLSearchParams(params);
    next.set('view', view);
    next.set('node', node.id);
    setParams(next);
  };

  const closeNode = () => {
    setSelected(null);
    const next = new URLSearchParams(params);
    next.delete('node');
    setParams(next);
  };

  if (loading && !data) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在装载架构视图" />
      </div>
    );
  }
  if (error || !data || !diagram) {
    return (
      <div className="lesson-state">
        <ErrorState error={error ?? new Error('架构数据不完整')} onRetry={reload} />
      </div>
    );
  }

  const tabs = data.diagrams.map((item) => ({
    key: item.id,
    label: item.meta.title ?? item.id,
    children:
      item.id === 'request-flow' ? (
        <div className="sequence-view">
          <SvgViewer src={SVG_BY_VIEW[item.id]} title={item.meta.title ?? item.id} />
          <div className="sequence-node-list panel">
            <div className="panel-head">
              <span>节点索引</span>
              <span className="panel-head__muted">点击查看事实与来源</span>
            </div>
            <div className="sequence-node-grid">
              {item.nodes.map((node) => (
                <button key={node.id} onClick={() => openNode(node)}>
                  <span>{node.label}</span>
                  <small>{node.subtitle ?? node.kind ?? '节点'}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <DiagramCanvas
          diagram={kind === 'all' ? item : item.id === diagram.id ? filtered! : item}
          onSelect={openNode}
          height={860}
          reading={item.id === diagram.id && density === 'reading'}
        />
      ),
  }));

  return (
    <LessonLayout
      wide
      hero={
        <LessonHero
          kicker={
            <>
              <span className="lesson-chip">卷一 · 建立全貌</span>
              <span className="lesson-chip lesson-chip--muted">第 02 讲</span>
              <span>INTERACTIVE MAP</span>
            </>
          }
          title="架构图谱"
          lede="运行时架构、请求时序、会话状态与部署位置。默认阅读模式放大节点；切换「全图」查看整体结构，点击节点查看事实与源码。"
          meta={
            <>
              <CommitBadge commit={data.diagrams[0]?.meta.sourceCommit} label="graph" />
              <Tag bordered={false}>{data.diagrams.length} 张视图</Tag>
              <Tag bordered={false}>
                {data.diagrams.reduce((sum, item) => sum + item.nodes.length, 0)} 节点
              </Tag>
              <Tag bordered={false}>
                {data.diagrams.reduce((sum, item) => sum + item.edges.length, 0)} 边
              </Tag>
            </>
          }
        />
      }
    >
      <div className="architecture-toolbar">
        {diagram.id !== 'request-flow' ? (
          <div className="kind-filter">
            <div className="kind-filter__row">
              <span>视图</span>
              <Segmented
                value={density}
                onChange={(value) => setDensity(String(value) as 'overview' | 'reading')}
                options={[
                  { label: '全图', value: 'overview' },
                  { label: '阅读', value: 'reading' },
                ]}
              />
              {density === 'reading' ? (
                <span className="kind-filter__hint">拖拽平移 · 滚轮缩放</span>
              ) : null}
            </div>
            <div className="kind-filter__row">
              <span>节点类型</span>
              <Segmented
                value={kind}
                onChange={(value) => setKind(String(value))}
                options={[{ label: '全部', value: 'all' }, ...kinds.map((item) => ({ label: kindLabel(item), value: item }))]}
              />
            </div>
          </div>
        ) : null}
        <Tabs
          activeKey={diagram.id}
          onChange={changeView}
          items={tabs}
          className="architecture-tabs"
        />
      </div>

      <section className="diagram-notes panel">
        <div className="panel-head">
          <span>视图说明</span>
          <Link to={`/source-tree/?path=${encodeURIComponent('docs/qgraphflow/agnes-harness-architecture/graph.json')}`}>
            查看图谱数据 →
          </Link>
        </div>
        <p className="diagram-notes__scope">{diagram.meta.scope}</p>
        {diagram.meta.notes?.length ? (
          <ul className="diagram-notes__list">
            {diagram.meta.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
        <div className="diagram-notes__meta">
          <span>来源：{diagram.meta.sourceRef}</span>
          <span>快照：{diagram.meta.sourceCommit?.slice(0, 12)}</span>
        </div>
      </section>

      <Station no="01" title="如何阅读这张图" hint="图展示事实与接缝，不替你做权限判断。">
        <div className="reader-grid">
          <Alert
            type="info"
            showIcon
            message="先看状态归属"
            description="节点回答“谁运行”，边回答“如何交接”。审批、沙箱与账本分别拥有不同权威。"
          />
          <Alert
            type="warning"
            showIcon
            message="蓝图表不是部署保证"
            description="qgraphflow 视图来自源码与文档交叉核对；本地部署仍以实际配置与测试为准。"
          />
          <Alert
            type="success"
            showIcon
            message="所有引用可追溯"
            description="节点与边带 source 字段；站点构建时校验路径与行号，失效引用会阻断发布。"
          />
        </div>
      </Station>

      <Drawer
        open={Boolean(selected)}
        onClose={closeNode}
        width={window.innerWidth < 768 ? '100%' : 520}
        title={selected?.label}
        className="node-drawer"
        destroyOnHidden
      >
        {selected ? (
          <div className="node-detail">
            <div className="node-detail__tags">
              <Tag>{kindLabel(selected.kind ?? 'system')}</Tag>
              {selected.module ? <Tag>{selected.module}</Tag> : null}
            </div>
            {selected.subtitle ? <Typography.Paragraph>{selected.subtitle}</Typography.Paragraph> : null}
            {selected.facts?.length ? (
              <div className="node-detail__facts">
                <h3>事实</h3>
                <ul>
                  {selected.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {selected.source ? (
              <div className="node-detail__source">
                <h3>源码</h3>
                <a
                  className="source-open source-open--compact"
                  href={
                    buildGitHubUrl(repo, selected.source.file, {
                      kind: 'file',
                      lineStart: selected.source.lineStart,
                      lineEnd: selected.source.lineEnd,
                    }) ?? undefined
                  }
                  target="_blank"
                  rel="noreferrer"
                  aria-label="在 GitHub 上打开源码"
                >
                  <GithubOutlined />
                  在 GitHub 查看
                  <ExportOutlined />
                </a>
                <code className="node-detail__source-path">
                  {selected.source.file}
                  {selected.source.lineStart ? `:${selected.source.lineStart}-${selected.source.lineEnd}` : ''}
                </code>
                {selected.source.symbol ? <p>符号：<code>{selected.source.symbol}</code></p> : null}
                <Link
                  className="source-secondary"
                  to={`/source-tree/?path=${encodeURIComponent(selected.source.file)}`}
                >
                  在源码地图中查看
                </Link>
              </div>
            ) : null}
            <div className="node-detail__hint">
              想找关联模块？用右上角搜索，输入 <code>{selected.module ?? selected.label}</code>。
            </div>
          </div>
        ) : null}
      </Drawer>
    </LessonLayout>
  );
}
