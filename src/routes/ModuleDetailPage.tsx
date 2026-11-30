import { useMemo } from 'react';
import { Result, Tag } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import { useDatasets } from '../data/client';
import type { FlowsResponse, Layer, LayersResponse, ModulesResponse } from '../data/types';
import {
  CitationList,
  ErrorState,
  KeyValue,
  LayerTag,
  LoadingState,
  Monogram,
  PageHeader,
  ProseList,
  SectionTitle,
  TagRow,
} from '../components/ui';
import { NotFoundPage } from './NotFoundPage';

const TOC = [
  { id: 'responsibilities', label: '职责' },
  { id: 'ownership', label: '状态归属' },
  { id: 'lifecycle', label: '生命周期与失败语义' },
  { id: 'dependencies', label: '依赖与不变量' },
  { id: 'pitfalls', label: '常见误区' },
  { id: 'tests', label: '相关测试' },
  { id: 'flows', label: '关联流程' },
  { id: 'sources', label: '源码入口' },
];

export function ModuleDetailPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useDatasets(['modules', 'layers', 'flows']);
  const modules = data.modules as ModulesResponse | undefined;
  const layers = data.layers as LayersResponse | undefined;
  const flows = data.flows as FlowsResponse | undefined;
  const module = modules?.modules.find((item) => item.id === id);
  const layer = useMemo<Layer | undefined>(
    () => layers?.layers.find((item) => item.id === module?.layerId),
    [layers, module],
  );

  if (loading && !modules) return <LoadingState label="正在打开模块详情" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!module) return <NotFoundPage />;

  const relatedFlows = (flows?.flows ?? []).filter((flow) => module.relatedFlows.includes(flow.id));

  return (
    <div className="page module-detail-page">
      <PageHeader
        eyebrow={module.eyebrow}
        title={
          <span className="title-with-mono">
            <Monogram text={module.monogram} color={layer?.color} />
            {module.title}
          </span>
        }
        description={module.summary}
        meta={
          <>
            {layer ? <LayerTag name={layer.name} color={layer.color} /> : null}
            <Tag bordered={false}>{module.sources.length} 条来源</Tag>
            <Tag bordered={false}>{module.relatedFlows.length} 条关联流程</Tag>
          </>
        }
        actions={
          <Link className="back-link" to="/modules/">
            <ArrowLeftOutlined /> 返回模块索引
          </Link>
        }
      />

      <div className="module-layout">
        <article className="module-body">
          <section id="responsibilities">
            <SectionTitle index="01" title="职责" hint="它负责推进什么，以及不负责什么。" />
            <ProseList items={module.responsibilities} />
            <div className="module-keywords">
              <TagRow items={module.keywords} />
            </div>
          </section>

          <section id="ownership">
            <SectionTitle index="02" title="状态归属" hint="权威只应存在于一个层。" />
            <div className="callout callout--indigo">
              <span className="callout__label">STATE OWNERSHIP</span>
              <p>{module.stateOwnership}</p>
            </div>
          </section>

          <section id="lifecycle">
            <SectionTitle index="03" title="生命周期与失败语义" hint="失败不是一句“重试”就能解决。" />
            <ol className="step-list">
              {module.lifecycle.map((step, index) => (
                <li key={step}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="dependencies">
            <SectionTitle index="04" title="依赖与不变量" hint="接缝缺失时应拒绝，而不是静默降级。" />
            <div className="two-panel">
              <div className="panel">
                <div className="panel-head"><span>依赖</span></div>
                <ProseList items={module.dependencies} />
              </div>
              <div className="panel">
                <div className="panel-head"><span>不变量</span></div>
                <ProseList items={module.invariants} />
              </div>
            </div>
          </section>

          <section id="pitfalls">
            <SectionTitle index="05" title="常见误区" hint="这些假设最容易在真实交付中出错。" />
            <div className="callout callout--amber">
              <span className="callout__label">PITFALLS</span>
              <ProseList items={module.pitfalls} tone="warn" />
            </div>
          </section>

          <section id="tests">
            <SectionTitle index="06" title="相关测试" hint="从契约与失败路径开始检查。" />
            <div className="test-list">
              {module.tests.map((test) => (
                <Link key={test} to={`/source-tree/?path=${encodeURIComponent(test)}`}>
                  <code>{test}</code>
                </Link>
              ))}
            </div>
          </section>

          <section id="flows">
            <SectionTitle index="07" title="关联流程" hint="模块在端到端链路中的位置。" />
            <div className="related-flows">
              {relatedFlows.map((flow) => (
                <Link key={flow.id} to={`/flows/${flow.id}/`} className="related-flow">
                  <span>{flow.eyebrow}</span>
                  <strong>{flow.title}</strong>
                  <small>{flow.summary}</small>
                  <ArrowRightOutlined />
                </Link>
              ))}
            </div>
          </section>

          <section id="sources">
            <SectionTitle index="08" title="源码入口" hint="路径与行号由构建脚本校验；点击直接跳到 GitHub 固定 commit 的对应行。" />
            <CitationList citations={module.sources} />
          </section>
        </article>

        <aside className="module-toc" aria-label="本页目录">
          <div className="module-toc__head">本页目录</div>
          <nav>
            {TOC.map((item) => (
              <a key={item.id} href={`#${item.id}`}>{item.label}</a>
            ))}
          </nav>
          <div className="module-toc__note">
            <KeyValue label="分层">{layer?.name ?? module.layerId}</KeyValue>
            <KeyValue label="来源">{module.sources.length}</KeyValue>
            <KeyValue label="流程">{module.relatedFlows.length}</KeyValue>
          </div>
        </aside>
      </div>
    </div>
  );
}
