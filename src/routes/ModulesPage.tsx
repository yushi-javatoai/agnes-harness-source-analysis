import { useMemo, useState } from 'react';
import { Empty, Input, Select, Tag } from 'antd';
import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useDatasets } from '../data/client';
import type { Layer, LayersResponse, ModuleData, ModulesResponse } from '../data/types';
import { ErrorState, LayerTag, LoadingState, Monogram, TagRow } from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';
import { layerColor } from '../course';

export function ModulesPage() {
  const { data, loading, error, reload } = useDatasets(['modules', 'layers']);
  const modules = data.modules as ModulesResponse | undefined;
  const layers = data.layers as LayersResponse | undefined;
  const [layerId, setLayerId] = useState('all');
  const [query, setQuery] = useState('');

  const layerById = useMemo(() => {
    const map = new Map<string, Layer>();
    for (const layer of layers?.layers ?? []) map.set(layer.id, layer);
    return map;
  }, [layers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (modules?.modules ?? []).filter((module) => {
      if (layerId !== 'all' && module.layerId !== layerId) return false;
      if (!q) return true;
      return [module.title, module.summary, ...module.keywords, ...module.responsibilities]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [modules, layerId, query]);

  if (loading && !modules) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在装载模块索引" />
      </div>
    );
  }
  if (error || !modules || !layers) {
    return (
      <div className="lesson-state">
        <ErrorState error={error ?? new Error('模块数据不完整')} onRetry={reload} />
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
              <span className="lesson-chip">卷二 · 拆解核心</span>
              <span className="lesson-chip lesson-chip--muted">第 03 讲</span>
              <span>VOLUME INDEX</span>
            </>
          }
          title="核心模块总览"
          lede="从执行循环到发布快照，每个模块都回答：它拥有什么状态、依赖哪些接缝、失败时如何收敛。"
          meta={
            <>
              <Tag bordered={false}>{modules.modules.length} 个模块</Tag>
              <Tag bordered={false}>{layers.layers.length} 个分层</Tag>
            </>
          }
          actions={
            <div className="module-filters">
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="过滤模块名称或关键词"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="过滤模块"
              />
              <Select
                value={layerId}
                onChange={setLayerId}
                options={[
                  { value: 'all', label: '全部层' },
                  ...layers.layers.map((layer) => ({ value: layer.id, label: layer.name })),
                ]}
              />
            </div>
          }
        />
      }
    >
      {filtered.length === 0 ? (
        <Empty description="没有匹配的模块，试试清空过滤条件。" />
      ) : (
        <div className="module-grid module-grid--full">
          {filtered.map((module) => (
            <ModuleTile key={module.id} module={module} layer={layerById.get(module.layerId)} />
          ))}
        </div>
      )}
    </LessonLayout>
  );
}

function ModuleTile({ module, layer }: { module: ModuleData; layer?: Layer }) {
  return (
    <Link className="module-card module-card--tile" to={`/modules/${module.id}/`}>
      <div className="module-card__top">
        <Monogram text={module.monogram} color={layer ? layerColor(layer) : undefined} />
        {layer ? <LayerTag name={layer.name} color={layerColor(layer)} /> : null}
      </div>
      <div className="module-card__eyebrow">{module.eyebrow}</div>
      <h3>{module.title}</h3>
      <p>{module.summary}</p>
      <div className="module-card__tags">
        <TagRow items={module.keywords.slice(0, 4)} />
      </div>
      <div className="module-card__foot">
        <span>{module.sources.length} 条来源 · {module.responsibilities.length} 项职责</span>
        <ArrowRightOutlined />
      </div>
    </Link>
  );
}
