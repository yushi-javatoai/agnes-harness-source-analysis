import { useMemo, useState } from 'react';
import { Drawer, Tag } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useDatasets } from '../data/client';
import type { FlowStep, FlowsResponse, ModulesResponse } from '../data/types';
import { FlowCanvas } from '../components/FlowCanvas';
import { CitationList, ErrorState, LoadingState, ProseList } from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';
import { Station } from '../components/course/Station';
import { lessonByPath } from '../course';
import { NotFoundPage } from './NotFoundPage';

const TONE_LABELS: Record<string, string> = {
  indigo: '主路径',
  amber: '人工 / 保留',
  red: '失败 / 拒绝',
};

export function FlowDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { data, loading, error, reload } = useDatasets(['flows', 'modules']);
  const flows = data.flows as FlowsResponse | undefined;
  const modules = data.modules as ModulesResponse | undefined;
  const flow = flows?.flows.find((item) => item.id === id);
  const lesson = lessonByPath(location.pathname);
  const [selectedStep, setSelectedStep] = useState<FlowStep | null>(null);

  const stepLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const step of flow?.steps ?? []) map.set(step.id, step.label);
    return map;
  }, [flow]);

  if (loading && !flows) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在打开流程" />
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
  if (!flow) return <NotFoundPage />;

  const relatedModules = (modules?.modules ?? []).filter((module) => flow.relatedModules.includes(module.id));

  return (
    <LessonLayout
      wide
      hero={
        <LessonHero
          kicker={
            <>
              <span className="lesson-chip">卷三 · 走通流程</span>
              <span className="lesson-chip lesson-chip--muted">第 {lesson?.no ?? '—'} 讲</span>
              <span>{flow.eyebrow}</span>
            </>
          }
          title={flow.title}
          lede={flow.summary}
          meta={
            <>
              <Tag bordered={false}>{flow.steps.length} 步</Tag>
              <Tag bordered={false}>{flow.branches.length} 分支</Tag>
              <Tag bordered={false}>{flow.actors.length} 个参与者</Tag>
            </>
          }
        />
      }
    >
      <section className="flow-canvas-section">
        <FlowCanvas flow={flow} onStepSelect={setSelectedStep} height={700} />
      </section>

      <div className="flow-detail-grid">
        <Station id="steps" no="01" title="步骤" hint="点击任意步骤查看详细说明与来源。">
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
        </Station>

        <div className="flow-side">
          <Station id="branches" no="02" title="分支条件">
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
          </Station>

          <Station id="failures" no="03" title="失败模式">
            <div className="callout callout--amber">
              <ProseList items={flow.failureModes} tone="warn" />
            </div>
          </Station>

          <Station id="invariants" no="04" title="不变量">
            <div className="callout callout--indigo">
              <ProseList items={flow.invariants} />
            </div>
          </Station>

          <Station id="modules" no="05" title="关联模块">
            <div className="related-modules">
              {relatedModules.map((module) => (
                <Link key={module.id} to={`/modules/${module.id}/`}>
                  <span>{module.monogram}</span>
                  <strong>{module.title}</strong>
                  <ArrowRightOutlined />
                </Link>
              ))}
            </div>
          </Station>

          <Station id="sources" no="06" title="源码引用">
            <CitationList citations={flow.sources} compact />
          </Station>
        </div>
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
              <p className="muted">该步骤未单独挂源码引用；流程级引用见“源码引用”一栏。</p>
            )}
            <div className="step-detail__nav">
              <span>步骤 {flow.steps.findIndex((step) => step.id === selectedStep.id) + 1} / {flow.steps.length}</span>
            </div>
          </div>
        ) : null}
      </Drawer>
    </LessonLayout>
  );
}
