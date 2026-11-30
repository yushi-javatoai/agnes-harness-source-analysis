import { useEffect, useMemo, useState } from 'react';
import { Button, Descriptions, Empty, Input, Tag, Tree } from 'antd';
import { CopyOutlined, ExportOutlined, FileOutlined, FolderOutlined, GithubOutlined, SearchOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { useDatasets } from '../data/client';
import type { Layer, LayersResponse, SourceTreeNode, SourceTreeResponse } from '../data/types';
import { buildGitHubUrl, useRepoMeta } from '../sourceLinks';
import { ErrorState, LayerTag, LoadingState, TagRow } from '../components/ui';
import { LessonLayout } from '../components/course/LessonLayout';
import { LessonHero } from '../components/course/LessonHero';
import { layerColor } from '../course';

function filterNodes(nodes: SourceTreeNode[], query: string): SourceTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const result: SourceTreeNode[] = [];
  for (const node of nodes) {
    const children = filterNodes(node.children ?? [], q);
    const haystack = `${node.title} ${node.path} ${node.description ?? ''} ${node.packageName ?? ''}`.toLowerCase();
    if (haystack.includes(q) || children.length) {
      result.push({ ...node, children: haystack.includes(q) ? node.children : children });
    }
  }
  return result;
}

function toTreeData(nodes: SourceTreeNode[], repo: ReturnType<typeof useRepoMeta>): any[] {
  return nodes.map((node) => {
    const githubUrl = buildGitHubUrl(repo, node.path, { kind: node.type === 'file' ? 'file' : 'dir' });
    return {
      key: node.key,
      title: (
        <span className={`tree-node tree-node--${node.type}`}>
          <span className="tree-node__icon">
            {node.type === 'package' ? 'PKG' : node.type === 'dir' ? <FolderOutlined /> : <FileOutlined />}
          </span>
          <span className="tree-node__label">{node.title}</span>
          {node.type === 'package' && node.layerId ? <span className="tree-node__layer">{node.layerId}</span> : null}
          {node.children?.length ? <span className="tree-node__count">{node.children.length}</span> : null}
          {githubUrl ? (
            <a
              className="tree-node__github"
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              title={`在 GitHub 打开 ${node.path}`}
              aria-label={`在 GitHub 打开 ${node.path}`}
              onClick={(event) => event.stopPropagation()}
            >
              <ExportOutlined />
            </a>
          ) : null}
        </span>
      ),
      children: node.children ? toTreeData(node.children, repo) : undefined,
      isLeaf: !node.children?.length,
    };
  });
}

function findNode(nodes: SourceTreeNode[], key: string): SourceTreeNode | null {
  for (const node of nodes) {
    if (node.key === key || node.path === key) return node;
    const child = findNode(node.children ?? [], key);
    if (child) return child;
  }
  return null;
}

export function SourceTreePage() {
  const repo = useRepoMeta();
  const { data, loading, error, reload } = useDatasets(['source-tree', 'layers']);
  const source = data['source-tree'] as SourceTreeResponse | undefined;
  const layers = data.layers as LayersResponse | undefined;
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string>(params.get('path') ?? '');
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => (source ? filterNodes(source.tree, query) : []), [source, query]);
  const treeData = useMemo(() => toTreeData(filtered, repo), [filtered, repo]);
  const selected = useMemo(() => {
    if (!source) return null;
    const fromKey = selectedKey ? findNode(source.tree, selectedKey) : null;
    if (fromKey) return fromKey;
    const path = params.get('path');
    if (!path) return null;
    return {
      key: path,
      title: path.split('/').pop() ?? path,
      path,
      type: 'file' as const,
    };
  }, [source, selectedKey, params]);

  const layerById = useMemo(() => {
    const map = new Map<string, Layer>();
    for (const layer of layers?.layers ?? []) map.set(layer.id, layer);
    return map;
  }, [layers]);

  useEffect(() => {
    const path = params.get('path');
    if (path) setSelectedKey(path);
  }, [params]);

  const selectNode = (key: string) => {
    setSelectedKey(key);
    const node = source ? findNode(source.tree, key) : null;
    setParams({ path: node?.path ?? key });
  };

  const copyPath = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.path);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (loading && !source) {
    return (
      <div className="lesson-state">
        <LoadingState label="正在读取源码树" />
      </div>
    );
  }
  if (error || !source) {
    return (
      <div className="lesson-state">
        <ErrorState error={error ?? new Error('源码树数据不完整')} onRetry={reload} />
      </div>
    );
  }

  const layer = selected?.layerId ? layerById.get(selected.layerId) : undefined;
  const githubUrl = selected
    ? buildGitHubUrl(repo, selected.path, { kind: selected.type === 'file' ? 'file' : 'dir' })
    : null;

  return (
    <LessonLayout
      wide
      hero={
        <LessonHero
          kicker={
            <>
              <span className="lesson-chip">卷四 · 深入源码</span>
              <span className="lesson-chip lesson-chip--muted">第 22 讲</span>
              <span>SOURCE / PACKAGE MAP</span>
            </>
          }
          title="源码地图"
          lede="按包、文档与工具展开仓库结构。包节点带公开 exports 与所属分层；文件可直接跳到 GitHub 固定 commit 的源码位置。"
          meta={
            <>
              <Tag bordered={false}>{source.packageCount} packages</Tag>
              <Tag bordered={false}>{source.tree.length} 个根节点</Tag>
            </>
          }
        />
      }
    >
      <div className="source-layout">
        <div className="panel source-browser">
          <div className="source-browser__head">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="过滤路径、包名或描述…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="过滤源码树"
            />
            <span className="source-browser__hint">{query.trim() ? '已过滤' : '全部'}</span>
          </div>
          {treeData.length === 0 ? (
            <Empty description="没有匹配的目录或文件" />
          ) : (
            <Tree
              key={query ? 'filtered' : 'full'}
              className="source-tree"
              treeData={treeData as never}
              showLine
              blockNode
              defaultExpandAll
              selectedKeys={selectedKey ? [selectedKey] : []}
              onSelect={(keys) => {
                if (keys[0]) selectNode(String(keys[0]));
              }}
              height={640}
            />
          )}
        </div>

        <aside className="panel source-detail">
          {selected ? (
            <>
              <div className="source-detail__head">
                <span className={`source-type type-${selected.type}`}>{selected.type}</span>
                <h2>{selected.title}</h2>
              </div>
              <div className="source-detail__actions">
                {githubUrl ? (
                  <a className="source-open" href={githubUrl} target="_blank" rel="noreferrer">
                    <GithubOutlined />
                    {selected.type === 'file' ? '在 GitHub 查看源码' : '在 GitHub 浏览目录'}
                    <ExportOutlined />
                  </a>
                ) : null}
                <Button size="small" icon={<CopyOutlined />} onClick={copyPath}>
                  {copied ? '已复制' : '复制路径'}
                </Button>
              </div>
              {githubUrl ? (
                <a className="source-detail__path" href={githubUrl} target="_blank" rel="noreferrer">
                  <code>{selected.path}</code>
                  <ExportOutlined />
                </a>
              ) : (
                <code className="source-detail__path">{selected.path}</code>
              )}
              <div className="source-detail__snapshot">
                <span className="status-dot" />
                AGH 源码快照
                <code>{repo?.sourceCommit?.slice(0, 10) ?? 'unknown'}</code>
              </div>
              {layer ? <LayerTag name={layer.name} color={layerColor(layer)} /> : null}
              <Descriptions column={1} size="small" className="source-detail__desc">
                {selected.packageName ? (
                  <Descriptions.Item label="包名"><code>{selected.packageName}</code></Descriptions.Item>
                ) : null}
                {selected.description ? (
                  <Descriptions.Item label="描述">{selected.description}</Descriptions.Item>
                ) : null}
                <Descriptions.Item label="类型">
                  {selected.type === 'package' ? 'npm 包' : selected.type === 'dir' ? '目录' : '文件'}
                </Descriptions.Item>
              </Descriptions>
              {selected.exports?.length ? (
                <div className="source-detail__exports">
                  <h3>公开 exports</h3>
                  <TagRow items={selected.exports} />
                </div>
              ) : null}
              <div className="source-detail__note">
                引用校验会检查此路径是否存在；源码内容仍以仓库当前 revision 为准。
              </div>
            </>
          ) : (
            <div className="source-detail__empty">
              <span>SELECT A NODE</span>
              <h2>选择一个包或目录</h2>
              <p>左侧树支持展开与过滤；右侧显示包描述、公开 exports 与所属分层。</p>
              <div className="source-detail__stats">
                <div><strong>{source.packageCount}</strong><span>packages</span></div>
                <div><strong>{layers?.layers.length ?? 10}</strong><span>layers</span></div>
                <div><strong>{source.tree.length}</strong><span>root groups</span></div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </LessonLayout>
  );
}
