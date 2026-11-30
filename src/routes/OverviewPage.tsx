import { useEffect, useMemo, useState } from 'react';
import { Tag } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDatasets } from '../data/client';
import type { FlowData, FlowsResponse, Layer, LayersResponse, ModuleData, ModulesResponse, Overview } from '../data/types';
import { CommitBadge, ErrorState, LayerTag, LoadingState, Monogram } from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';
import { Station } from '../components/course/Station';
import { layerColor } from '../course';

const NUMBER = new Intl.NumberFormat('zh-CN');

const TOC = [
  { id: 'layers', label: '01 · 系统剖面' },
  { id: 'modules', label: '02 · 核心模块' },
  { id: 'flows', label: '03 · 关键流程' },
  { id: 'provenance', label: '04 · 数据与快照' },
];

function AnimatedNumber({ value }: { value: number }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (typeof document === 'undefined' || reduce || document.hidden || document.visibilityState !== 'visible') {
      setDisplay(value);
      return;
    }
    let frame = 0;
    let done = false;
    const duration = 900;
    const finish = () => {
      if (done) return;
      done = true;
      setDisplay(value);
    };
    const start = performance.now();
    setDisplay(0);
    const tick = (now: number) => {
      if (done) return;
      const elapsed = Math.min(Math.max(now - start, 0), duration);
      const progress = elapsed / duration;
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
    const timer = window.setTimeout(finish, duration + 250);
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [value, reduce]);

  return <>{NUMBER.format(display)}</>;
}

function MetricValue({ value }: { value: number | string }) {
  if (typeof value === 'number') return <AnimatedNumber value={value} />;
  return <span className="metric-card__text">{value}</span>;
}

export function OverviewPage() {
  const { data, loading, error, reload } = useDatasets(['overview', 'layers', 'modules', 'flows']);

  const overview = data.overview as Overview | undefined;
  const layers = data.layers as LayersResponse | undefined;
  const modules = data.modules as ModulesResponse | undefined;
  const flows = data.flows as FlowsResponse | undefined;

  const layerById = useMemo(() => {
    const map = new Map<string, Layer>();
    for (const layer of layers?.layers ?? []) map.set(layer.id, layer);
    return map;
  }, [layers]);

  const layerData = useMemo(
    () =>
      (layers?.layers ?? []).map((layer, index) => ({
        id: layer.id,
        name: layer.name,
        count: layer.packages.length,
        color: layerColor(layer, index),
      })),
    [layers],
  );

  if (loading && !overview) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在解剖 Agnes Harness" />
      </div>
    );
  }
  if (error || !overview || !layers || !modules || !flows) {
    return (
      <div className="lesson-state">
        <ErrorState error={error ?? new Error('概览数据不完整')} onRetry={reload} />
      </div>
    );
  }

  return (
    <LessonLayout
      hero={
        <LessonHero
          kicker={
            <>
              <span className="lesson-chip">卷一 · 建立全貌</span>
              <span className="lesson-chip lesson-chip--muted">第 01 讲</span>
              <span>{overview.repo.sourceCommit?.slice(0, 8) ?? 'SNAPSHOT'}</span>
            </>
          }
          title="系统一览：从提示到落账"
          lede={overview.description}
          meta={
            <>
              <CommitBadge commit={overview.repo.sourceCommit} label="source" />
              <CommitBadge commit={overview.repo.graphCommit} label="graph" />
              <Tag bordered={false}>{overview.status}</Tag>
              <Tag bordered={false}>{overview.license}</Tag>
            </>
          }
        />
      }
      toc={TOC}
      facts={
        <>
          <div className="key-value"><span>包</span><span>{overview.counts.packages}</span></div>
          <div className="key-value"><span>模块</span><span>{overview.counts.modules}</span></div>
          <div className="key-value"><span>流程</span><span>{overview.counts.flows}</span></div>
          <div className="key-value"><span>分层</span><span>{overview.counts.layers}</span></div>
        </>
      }
      commit={overview.repo.sourceCommit}
    >
      <section className="metric-strip" aria-label="关键指标">
        {overview.metrics.map((metric) => (
          <div className="metric-card" key={metric.key}>
            <span className="metric-card__label">{metric.label}</span>
            <strong className="metric-card__value">
              <MetricValue value={metric.value} />
            </strong>
            {metric.hint ? <span className="metric-card__hint">{metric.hint}</span> : null}
          </div>
        ))}
      </section>

      <Station
        id="layers"
        no="01"
        title="系统剖面"
        hint="包数量只是入口；分层说明谁拥有状态、谁提供接缝、谁只负责呈现。"
      >
        <div className="layer-grid">
          <div className="layer-chart panel">
            <div className="panel-head">
              <span>PACKAGES BY LAYER</span>
              <span className="panel-head__muted">{layers.totalPackages} total</span>
            </div>
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={layerData} layout="vertical" margin={{ top: 6, right: 54, left: 8, bottom: 6 }}>
                <CartesianGrid strokeDasharray="2 6" horizontal={false} stroke="var(--chart-grid)" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 13.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={132}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 13.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--chart-hover)' }}
                  contentStyle={{
                    background: 'var(--paper-card)',
                    border: '1px solid var(--ink)',
                    borderRadius: 8,
                    boxShadow: '3px 3px 0 rgba(28,28,28,.18)',
                    fontSize: 13,
                  }}
                  formatter={(value) => [`${value} packages`, '数量']}
                />
                <Bar dataKey="count" radius={[0, 3, 3, 0]} barSize={18}>
                  {layerData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    fill="var(--ink-soft)"
                    fontSize={12.5}
                    fontFamily="var(--font-mono)"
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="chart-alternative" aria-label="分层包数量文字列表">
              {layerData.map((layer) => (
                <span key={layer.id}>
                  {layer.name} {layer.count}
                </span>
              ))}
            </div>
          </div>

          <div className="layer-notes">
            {layers.layers.map((layer, index) => (
              <article className="layer-note" key={layer.id}>
                <div className="layer-note__head">
                  <LayerTag name={layer.name} color={layerColor(layer, index)} />
                  <span>{layer.packages.length} packages</span>
                </div>
                <p>{layer.description}</p>
                <div className="layer-note__packages">
                  {layer.packages.slice(0, 5).map((pkg) => (
                    <code key={pkg.dir}>{pkg.dir}</code>
                  ))}
                  {layer.packages.length > 5 ? <span>+{layer.packages.length - 5}</span> : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </Station>

      <Station
        id="modules"
        no="02"
        title="核心模块"
        hint="每个模块都有职责、状态归属、失败语义与源码引用。"
      >
        <div className="module-grid">
          {modules.modules.slice(0, 6).map((module) => (
            <ModuleCard key={module.id} module={module} layer={layerById.get(module.layerId)} />
          ))}
        </div>
        <div className="section-more">
          <Link to="/modules/">
            查看全部 {modules.modules.length} 个模块 <ArrowRightOutlined />
          </Link>
        </div>
      </Station>

      <Station
        id="flows"
        no="03"
        title="关键流程"
        hint="包含主链路、Web 双通道、审批、热更新与恢复。"
      >
        <div className="flow-list">
          {flows.flows.map((flow) => (
            <FlowRow key={flow.id} flow={flow} />
          ))}
        </div>
      </Station>

      <Station
        id="provenance"
        no="04"
        title="数据与快照"
        hint="站点内容来自仓库文档、源码与既有图谱；构建时逐条校验引用。"
      >
        <div className="provenance-grid">
          <div className="panel provenance-panel">
            <div className="panel-head">
              <span>PROVENANCE</span>
              <span className="panel-head__muted">{new Date(overview.generatedAt).toLocaleString('zh-CN')}</span>
            </div>
            <dl className="provenance-list">
              <div>
                <dt>仓库</dt>
                <dd><code>{overview.repo.path}</code></dd>
              </div>
              <div>
                <dt>源码 HEAD</dt>
                <dd><code>{overview.repo.sourceCommit ?? 'unknown'}</code></dd>
              </div>
              <div>
                <dt>图谱快照</dt>
                <dd><code>{overview.repo.graphCommit ?? 'unknown'}</code></dd>
              </div>
              <div>
                <dt>行为索引</dt>
                <dd>{overview.counts.behaviorRows} 条 · {overview.counts.entryRows} 条入口归属</dd>
              </div>
            </dl>
            <p className="provenance-note">{overview.sourceNote}</p>
          </div>
          <div className="panel versions-panel">
            <div className="panel-head">
              <span>RUNTIME FACTS</span>
              <span className="panel-head__muted">from package.json</span>
            </div>
            <div className="version-grid">
              {Object.entries(overview.versions)
                .filter(([, value]) => Boolean(value))
                .map(([key, value]) => (
                  <div className="version-row" key={key}>
                    <span>{key}</span>
                    <code>{value}</code>
                  </div>
                ))}
            </div>
            <div className="audience-note">
              <span>读者</span>
              <p>{overview.audience}</p>
            </div>
          </div>
        </div>
      </Station>
    </LessonLayout>
  );
}

function ModuleCard({ module, layer }: { module: ModuleData; layer?: Layer }) {
  return (
    <Link className="module-card" to={`/modules/${module.id}/`}>
      <div className="module-card__top">
        <Monogram text={module.monogram} color={layer ? layerColor(layer) : undefined} />
        {layer ? <LayerTag name={layer.name} color={layerColor(layer)} /> : null}
      </div>
      <h3>{module.title}</h3>
      <p>{module.summary}</p>
      <span className="module-card__cta">
        进入模块 <ArrowRightOutlined />
      </span>
    </Link>
  );
}

function FlowRow({ flow }: { flow: FlowData }) {
  return (
    <Link className="flow-row" to={`/flows/${flow.id}/`}>
      <span className="flow-row__eyebrow">{flow.eyebrow}</span>
      <span className="flow-row__title">{flow.title}</span>
      <span className="flow-row__summary">{flow.summary}</span>
      <span className="flow-row__meta">{flow.steps.length} 步 · {flow.branches.length} 分支</span>
      <ArrowRightOutlined className="flow-row__arrow" />
    </Link>
  );
}
