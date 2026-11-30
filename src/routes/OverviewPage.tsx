import { useEffect, useMemo, useState } from 'react';
import { Button, Tag } from 'antd';
import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';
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
import { CommitBadge, ErrorState, LayerTag, LoadingState, Monogram, SectionTitle } from '../components/ui';
import { useThemeMode } from '../theme';

const NUMBER = new Intl.NumberFormat('zh-CN');

function AnimatedNumber({ value }: { value: number }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduce || typeof document === 'undefined' || document.visibilityState !== 'visible') {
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

export function OverviewPage({ onOpenSearch }: { onOpenSearch: () => void }) {
  const mode = useThemeMode();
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
    () => (layers?.layers ?? []).map((layer) => ({ id: layer.id, name: layer.name, count: layer.packages.length, color: layer.color })),
    [layers],
  );

  if (loading && !overview) return <LoadingState label="正在解剖 Agnes Harness" />;
  if (error || !overview || !layers || !modules || !flows) {
    return <ErrorState error={error ?? new Error('概览数据不完整')} onRetry={reload} />;
  }

  return (
    <div className="page overview-page">
      <section className="overview-hero">
        <div className="hero-copy">
          <div className="eyebrow">AGH / ARCHITECTURE ATLAS · {overview.repo.sourceCommit?.slice(0, 8)}</div>
          <h1>
            从提示到落账，
            <br />
            一张可追溯的<span className="hero-accent">系统地图</span>
          </h1>
          <p className="hero-lede">{overview.description}</p>
          <div className="hero-actions">
            <Button type="primary" size="large" href="/architecture/">
              打开架构图谱 <ArrowRightOutlined />
            </Button>
            <Button size="large" icon={<SearchOutlined />} onClick={onOpenSearch}>
              搜索模块与路径
            </Button>
          </div>
          <p className="hero-tagline">{overview.tagline}</p>
          <div className="hero-provenance">
            <CommitBadge commit={overview.repo.sourceCommit} label="source" />
            <CommitBadge commit={overview.repo.graphCommit} label="graph" />
            <Tag bordered={false}>{overview.status}</Tag>
            <Tag bordered={false}>{overview.license}</Tag>
          </div>
        </div>

        <aside className="hero-plate" aria-label="系统剖面">
          <div className="hero-plate__head">
            <span>SYSTEM SECTION</span>
            <span>{layers.totalPackages} PACKAGES</span>
          </div>
          <div className="plate-rows">
            {layerData.map((layer, index) => (
              <div className="plate-row" key={layer.id}>
                <span className="plate-row__index">{String(index + 1).padStart(2, '0')}</span>
                <span className="plate-row__bar" style={{ background: layer.color }} />
                <span className="plate-row__name">{layer.name}</span>
                <span className="plate-row__count">{layer.count}</span>
              </div>
            ))}
          </div>
          <div className="hero-plate__foot">
            <span>LLM 是大脑</span>
            <span>Harness 是记忆</span>
          </div>
        </aside>
      </section>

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

      <section className="overview-section">
        <SectionTitle
          index="01"
          title="系统剖面"
          hint="包数量只是入口；分层说明谁拥有状态、谁提供接缝、谁只负责呈现。"
        />
        <div className="layer-grid">
          <div className="layer-chart panel">
            <div className="panel-head">
              <span>PACKAGES BY LAYER</span>
              <span className="panel-head__muted">{layers.totalPackages} total</span>
            </div>
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={layerData} layout="vertical" margin={{ top: 6, right: 54, left: 8, bottom: 6 }}>
                <CartesianGrid strokeDasharray="2 6" horizontal={false} stroke="var(--chart-grid)" />
                <XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12.5 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fill: 'var(--chart-axis)', fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--chart-hover)' }}
                  contentStyle={{
                    background: 'var(--panel-bg-solid)',
                    border: '1px solid var(--panel-border)',
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                  formatter={(value) => [`${value} packages`, '数量']}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                  {layerData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    fill={mode === 'dark' ? '#D6DEE9' : '#2F353E'}
                    fontSize={12}
                    fontFamily="var(--mono)"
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
            {layers.layers.map((layer) => (
              <article className="layer-note" key={layer.id}>
                <div className="layer-note__head">
                  <LayerTag name={layer.name} color={layer.color} />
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
      </section>

      <section className="overview-section">
        <SectionTitle index="02" title="核心模块" hint="每个模块都有职责、状态归属、失败语义与源码引用。" />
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
      </section>

      <section className="overview-section">
        <SectionTitle index="03" title="关键流程" hint="包含主链路、Web 双通道、审批、热更新与恢复。" />
        <div className="flow-list">
          {flows.flows.map((flow) => (
            <FlowRow key={flow.id} flow={flow} />
          ))}
        </div>
      </section>

      <section className="overview-section">
        <SectionTitle index="04" title="数据与快照" hint="站点内容来自仓库文档、源码与既有图谱；构建时逐条校验引用。" />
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
      </section>
    </div>
  );
}

function ModuleCard({ module, layer }: { module: ModuleData; layer?: Layer }) {
  return (
    <Link className="module-card" to={`/modules/${module.id}/`}>
      <div className="module-card__top">
        <Monogram text={module.monogram} color={layer?.color} />
        {layer ? <LayerTag name={layer.name} color={layer.color} /> : null}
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
