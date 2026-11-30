import { useMemo } from 'react';
import { Tag } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useDatasets } from '../data/client';
import type { FlowsResponse, Layer, LayersResponse, ModulesResponse } from '../data/types';
import {
  CitationList,
  ErrorState,
  LayerTag,
  LoadingState,
  Monogram,
  ProseList,
  TagRow,
} from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';
import { Station } from '../components/course/Station';
import { COURSE_META, layerColor, lessonByPath } from '../course';
import { NotFoundPage } from './NotFoundPage';

const TOC = [
  { id: 'responsibilities', label: '01 · 职责' },
  { id: 'ownership', label: '02 · 状态归属' },
  { id: 'lifecycle', label: '03 · 生命周期与失败语义' },
  { id: 'dependencies', label: '04 · 依赖与不变量' },
  { id: 'pitfalls', label: '05 · 常见误区' },
  { id: 'tests', label: '06 · 相关测试' },
  { id: 'flows', label: '07 · 关联流程' },
  { id: 'sources', label: '08 · 源码入口' },
];

export function ModuleDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { data, loading, error, reload } = useDatasets(['modules', 'layers', 'flows']);
  const modules = data.modules as ModulesResponse | undefined;
  const layers = data.layers as LayersResponse | undefined;
  const flows = data.flows as FlowsResponse | undefined;
  const module = modules?.modules.find((item) => item.id === id);
  const lesson = lessonByPath(location.pathname);
  const layer = useMemo<Layer | undefined>(
    () => layers?.layers.find((item) => item.id === module?.layerId),
    [layers, module],
  );

  if (loading && !modules) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在打开模块详情" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="lesson-state">
        <ErrorState error={error} onRetry={reload} />
      </div>
    );
  }
  if (!module) return <NotFoundPage />;

  const relatedFlows = (flows?.flows ?? []).filter((flow) => module.relatedFlows.includes(flow.id));
  const accent = layer ? layerColor(layer) : undefined;

  return (
    <LessonLayout
      hero={
        <LessonHero
          kicker={
            <>
              <span className="lesson-chip">卷二 · 拆解核心</span>
              <span className="lesson-chip lesson-chip--muted">第 {lesson?.no ?? '—'} 讲</span>
              <span>{module.eyebrow}</span>
            </>
          }
          title={
            <>
              <Monogram text={module.monogram} color={accent} />
              {module.title}
            </>
          }
          lede={module.summary}
          meta={
            <>
              {layer ? <LayerTag name={layer.name} color={accent ?? layerColor(layer)} /> : null}
              <Tag bordered={false}>{module.sources.length} 条来源</Tag>
              <Tag bordered={false}>{module.relatedFlows.length} 条关联流程</Tag>
            </>
          }
        />
      }
      toc={TOC}
      facts={
        <>
          <div className="key-value"><span>分层</span><span>{layer?.name ?? module.layerId}</span></div>
          <div className="key-value"><span>来源</span><span>{module.sources.length}</span></div>
          <div className="key-value"><span>流程</span><span>{module.relatedFlows.length}</span></div>
          <div className="key-value"><span>关键词</span><span>{module.keywords.length}</span></div>
        </>
      }
      commit={COURSE_META.repo.sourceCommit}
    >
      <Station id="responsibilities" no="01" title="职责" hint="它负责推进什么，以及不负责什么。">
        <ProseList items={module.responsibilities} />
        <div className="module-keywords">
          <TagRow items={module.keywords} />
        </div>
      </Station>

      <Station id="ownership" no="02" title="状态归属" hint="权威只应存在于一个层。">
        <div className="callout callout--indigo">
          <span className="callout__label">STATE OWNERSHIP</span>
          <p>{module.stateOwnership}</p>
        </div>
      </Station>

      <Station id="lifecycle" no="03" title="生命周期与失败语义" hint="失败不是一句“重试”就能解决。">
        <ol className="step-list">
          {module.lifecycle.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </Station>

      <Station id="dependencies" no="04" title="依赖与不变量" hint="接缝缺失时应拒绝，而不是静默降级。">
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
      </Station>

      <Station id="pitfalls" no="05" title="常见误区" hint="这些假设最容易在真实交付中出错。">
        <div className="callout callout--amber">
          <span className="callout__label">PITFALLS</span>
          <ProseList items={module.pitfalls} tone="warn" />
        </div>
      </Station>

      <Station id="tests" no="06" title="相关测试" hint="从契约与失败路径开始检查。">
        <div className="test-list">
          {module.tests.map((test) => (
            <Link key={test} to={`/source-tree/?path=${encodeURIComponent(test)}`}>
              <code>{test}</code>
            </Link>
          ))}
        </div>
      </Station>

      <Station id="flows" no="07" title="关联流程" hint="模块在端到端链路中的位置。">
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
      </Station>

      <Station id="sources" no="08" title="源码入口" hint="路径与行号由构建脚本校验；点击直接跳到 GitHub 固定 commit 的对应行。">
        <CitationList citations={module.sources} />
      </Station>
    </LessonLayout>
  );
}
