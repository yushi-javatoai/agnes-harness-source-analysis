import { useState, type ReactNode } from 'react';
import { Alert, Button, Skeleton, Space, Tag, Typography } from 'antd';
import { CheckOutlined, CopyOutlined, ExportOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { Citation } from '../data/types';
import { buildGitHubUrl, sourceLocation, useRepoMeta } from '../sourceLinks';

export function LoadingState({ label = '正在读取架构数据' }: { label?: string }) {
  return (
    <div className="state-card" role="status" aria-live="polite">
      <Skeleton active title={{ width: 220 }} paragraph={{ rows: 5 }} />
      <p className="state-card__hint">{label}…</p>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <Alert
      type="error"
      showIcon
      message="数据没有加载成功"
      description={
        <div className="state-error">
          <p>{error.message}</p>
          {onRetry ? (
            <Button size="small" onClick={onRetry}>
              重新加载
            </Button>
          ) : null}
        </div>
      }
    />
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header__copy">
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <h1 className="page-header__title">{title}</h1>
        {description ? <div className="page-header__desc">{description}</div> : null}
        {meta ? <div className="page-header__meta">{meta}</div> : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </header>
  );
}

export function SectionTitle({
  index,
  title,
  hint,
}: {
  index?: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="section-title">
      <div className="section-title__main">
        {index ? <span className="section-title__index">{index}</span> : null}
        <h2>{title}</h2>
      </div>
      {hint ? <p>{hint}</p> : null}
    </div>
  );
}

export function LayerTag({ name, color }: { name: string; color: string }) {
  return (
    <Tag
      className="layer-tag"
      style={{ borderColor: `${color}66`, background: `${color}14` }}
    >
      <span className="layer-tag__dot" style={{ background: color }} />
      {name}
    </Tag>
  );
}

export function Monogram({ text, color }: { text: string; color?: string }) {
  return (
    <span className="monogram" style={color ? { borderColor: `${color}55`, color } : undefined}>
      {text}
    </span>
  );
}

export function CommitBadge({ commit, label = 'commit' }: { commit?: string | null; label?: string }) {
  if (!commit) return <Tag bordered={false}>快照未知</Tag>;
  return (
    <span className="commit-badge" title={commit}>
      <span>{label}</span>
      <code>{commit.slice(0, 10)}</code>
    </span>
  );
}

export function CitationList({ citations, compact = false }: { citations: Citation[]; compact?: boolean }) {
  const repo = useRepoMeta();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  };

  return (
    <ul className={`citation-list ${compact ? 'is-compact' : ''}`}>
      {citations.map((citation) => {
        const location = sourceLocation(citation.path, citation.lineStart, citation.lineEnd);
        const githubUrl = buildGitHubUrl(repo, citation.path, {
          kind: citation.kind === 'dir' ? 'dir' : 'file',
          lineStart: citation.lineStart,
          lineEnd: citation.lineEnd,
        });
        return (
          <li key={`${citation.path}:${citation.lineStart ?? ''}`} className="citation">
            <div className="citation__main">
              {githubUrl ? (
                <a
                  className="citation__path"
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="在 GitHub 打开源码并定位到对应行"
                >
                  <code>{location}</code>
                  <ExportOutlined className="citation__external" />
                </a>
              ) : (
                <Link className="citation__path" to={`/source-tree/?path=${encodeURIComponent(citation.path)}`}>
                  <code>{location}</code>
                </Link>
              )}
              {citation.note ? <span className="citation__note">{citation.note}</span> : null}
            </div>
            <Button
              type="text"
              size="small"
              aria-label={`复制路径 ${location}`}
              icon={copied === location ? <CheckOutlined /> : <CopyOutlined />}
              onClick={() => copy(location)}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="key-value">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

export function ProseList({ items, tone }: { items: string[]; tone?: 'muted' | 'warn' }) {
  return (
    <ul className={`prose-list ${tone ? `is-${tone}` : ''}`}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function TagRow({ items }: { items: string[] }) {
  return (
    <Space size={[6, 6]} wrap>
      {items.map((item) => (
        <Tag key={item} bordered={false} className="quiet-tag">
          {item}
        </Tag>
      ))}
    </Space>
  );
}

export function ExternalHint({ children }: { children: ReactNode }) {
  return <Typography.Text type="secondary">{children}</Typography.Text>;
}
