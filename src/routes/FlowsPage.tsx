import { Tag } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useDataset } from '../data/client';
import type { FlowsResponse } from '../data/types';
import { ErrorState, LoadingState } from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';

export function FlowsPage() {
  const { data, loading, error, reload } = useDataset<FlowsResponse>('flows');

  if (loading && !data) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在装载关键流程" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="lesson-state">
        <ErrorState error={error ?? new Error('流程数据不完整')} onRetry={reload} />
      </div>
    );
  }

  return (
    <LessonLayout
      wide
      hero={
        <LessonHero
          kicker={
            <>
              <span className="lesson-chip">卷三 · 走通流程</span>
              <span className="lesson-chip lesson-chip--muted">第 16 讲</span>
              <span>VOLUME INDEX</span>
            </>
          }
          title="关键流程总览"
          lede="五条链路回答系统如何开始、如何被审批打断、如何热更新，以及失败后如何收敛。"
          meta={
            <>
              <Tag bordered={false}>{data.flows.length} 条流程</Tag>
              <Tag bordered={false}>
                {data.flows.reduce((sum, flow) => sum + flow.steps.length, 0)} 个步骤
              </Tag>
            </>
          }
        />
      }
    >
      <div className="flow-card-grid">
        {data.flows.map((flow, index) => (
          <Link className="flow-card" key={flow.id} to={`/flows/${flow.id}/`}>
            <div className="flow-card__head">
              <span className="flow-card__index">{String(index + 1).padStart(2, '0')}</span>
              <span className="flow-card__eyebrow">{flow.eyebrow}</span>
            </div>
            <h2>{flow.title}</h2>
            <p>{flow.summary}</p>
            <div className="flow-card__actors">
              {flow.actors.map((actor) => (
                <span key={actor.id}>{actor.label}</span>
              ))}
            </div>
            <div className="flow-card__foot">
              <span>{flow.steps.length} 步 · {flow.branches.length} 分支 · {flow.failureModes.length} 个失败模式</span>
              <ArrowRightOutlined />
            </div>
          </Link>
        ))}
      </div>
    </LessonLayout>
  );
}
