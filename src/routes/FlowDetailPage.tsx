import { useMemo, useState } from 'react';
import { Drawer, Tag } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import { useDatasets } from '../data/client';
import type { FlowStep, FlowsResponse, ModulesResponse } from '../data/types';
import { FlowCanvas } from '../components/FlowCanvas';
import {
  CitationList,
  ErrorState,
  LoadingState,
  PageHeader,
  ProseList,
  SectionTitle,
} from '../components/ui';
import { useThemeMode } from '../theme';
import { NotFoundPage } from './NotFoundPage';

const TONE_LABELS: Record<string, string> = {
  indigo: '主路径',
  amber: '人工 / 保留',
  red: '失败 / 拒绝',
};

export function FlowDetailPage() {
  const { id } = useParams();
  const mode = useThemeMode();
  const { data, loading, error, reload } = useDatasets(['flows', 'modules']);
  const flows = data.flows as FlowsResponse | undefined;
  const modules = data.modules as ModulesResponse | undefined;
  const flow = flows?.flows.find((item) => item.id === id);
  const [selectedStep, setSelectedStep] = useState<FlowStep | null>(null);

  const stepLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const step of flow?.steps ?? []) map.set(step.id, step.label);
    return map;
  }, [flow]);

  if (loading && !flows) return <LoadingState label="正在打开流程" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!flow) return <NotFoundPage />;

  const relatedModules = (modules?.modules ?? []).filter((module) => flow.relatedModules.includes(module.id));

  return (
    <div className="page flow-detail-page">
      <PageHeader
        eyebrow={flow.eyebrow}
        title={flow.title}
        description={flow.summary}
        meta={
          <>
            <Tag bordered={false}>{flow.steps.length} 步</Tag>
            <Tag bordered={false}>{flow.branches.length} 分支</Tag>
            <Tag bordered={false}>{flow.actors.length} 个参与者</Tag>
          </>
        }
        actions={
          <Link className="back-link" to="/flows/">
            <ArrowLeftOutlined /> 返回流程索引
          </Link>
        }
      />

      <section className="flow-canvas-section">
        <FlowCanvas flow={flow} mode={mode} onStepSelect={setSelectedStep} height={700} />
      </section>

      <div className="flow-detail-grid">
        <section id="steps">
          <SectionTitle index="01" title="步骤" hint="点击任意步骤查看详细说明与来源。" />
          <ol className="flow-step-list">
            {flow.steps.map((step, index) => {
              const actor = flow.actors.find((item) => item.id === step.actor);
              return (
                <li key={step.id}>
                  <button onClick={() => setSelectedStep(step)}>
                    <span className="flow-step-list__index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="flow-step-list__actor">{actor?.label ?? step.actor}</span>
                    <strong>{step.label}</strong>
                    <small>{step.detail}</small>
                    <ArrowRightOutlined />
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="flow-side">
          <section id="branches">
            <SectionTitle index="02" title="分支条件" />
            <ul className="branch-list">
              {flow.branches.map((branch) => (
                <li key={`${branch.from}-${branch.to}`} className={`branch branch--${branch.tone}`}>
                  <div className="branch__head">
                    <span>{stepLabels.get(branch.from)}</span>
                    <ArrowRightOutlined />
                    <span>{stepLabels.get(branch.to)}</span>
                  </div>
                  <strong>{branch.label}</strong>
                  <p>{branch.condition}</p>
                  <Tag bordered={false}>{TONE_LABELS[branch.tone]}</Tag>
                </li>
              ))}
            </ul>
          </section>

          <section id="failures">
            <SectionTitle index="03" title="失败模式" />
            <div className="callout callout--amber">
              <ProseList items={flow.failureModes} tone="warn" />
            </div>
          </section>

          <section id="invariants">
            <SectionTitle index="04" title="不变量" />
            <div className="callout callout--indigo">
              <ProseList items={flow.invariants} />
            </div>
          </section>

          <section id="modules">
            <SectionTitle index="05" title="关联模块" />
            <div className="related-modules">
              {relatedModules.map((module) => (
                <Link key={module.id} to={`/modules/${module.id}/`}>
                  <span>{module.monogram}</span>
                  <strong>{module.title}</strong>
                  <ArrowRightOutlined />
                </Link>
              ))}
            </div>
          </section>

          <section id="sources">
            <SectionTitle index="06" title="源码引用" />
            <CitationList citations={flow.sources} compact />
          </section>
        </aside>
      </div>

      <Drawer
        open={Boolean(selectedStep)}
        onClose={() => setSelectedStep(null)}
        width={window.innerWidth < 768 ? '100%' : 520}
        title={selectedStep?.label}
        destroyOnHidden
      >
        {selectedStep ? (
          <div className="step-detail">
            <Tag>{flow.actors.find((actor) => actor.id === selectedStep.actor)?.label ?? selectedStep.actor}</Tag>
            <p>{selectedStep.detail}</p>
            {selectedStep.sources?.length ? (
              <>
                <h3>来源</h3>
                <CitationList citations={selectedStep.sources} compact />
              </>
            ) : (
              <p className="muted">该步骤未单独挂源码引用；流程级引用见右侧“源码引用”。</p>
            )}
            <div className="step-detail__nav">
              <span>步骤 {flow.steps.findIndex((step) => step.id === selectedStep.id) + 1} / {flow.steps.length}</span>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
