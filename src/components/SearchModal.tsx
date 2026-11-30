import { useEffect, useMemo, useRef, useState } from 'react';
import { Empty, Input, Modal, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DATA_SOURCE, searchEntries, useDataset } from '../data/client';
import type { SearchEntry, SearchEntryType, SearchIndexResponse } from '../data/types';

const TYPE_LABELS: Record<SearchEntryType, string> = {
  module: '模块',
  flow: '流程',
  package: '包',
  behavior: '行为',
  diagram: '图节点',
};

const SUGGESTIONS = ['decision/state', 'TOOL_NOT_STARTED', 'Cordis', '热更新', 'sandbox', 'MCP'];

function normalize(value: unknown) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreEntry(entry: SearchEntry, query: string) {
  const q = normalize(query);
  if (!q) return 0;
  const title = normalize(entry.title);
  const subtitle = normalize(entry.subtitle);
  const text = normalize(entry.text);
  const keywords = entry.keywords.map(normalize);
  let score = 0;
  if (title === q) score += 120;
  if (title.startsWith(q)) score += 60;
  if (title.includes(q)) score += 40;
  if (keywords.some((keyword) => keyword === q)) score += 34;
  if (keywords.some((keyword) => keyword.includes(q))) score += 20;
  if (subtitle.includes(q)) score += 12;
  if (text.includes(q)) score += 6;
  for (const token of q.split(' ')) {
    if (!token) continue;
    if (title.includes(token)) score += 8;
    if (text.includes(token)) score += 2;
  }
  return score;
}

function localSearch(entries: SearchEntry[], query: string) {
  return entries
    .map((entry) => ({ entry, score: scoreEntry(entry, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .map((item) => item.entry);
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const index = text.toLowerCase().indexOf(q.toLowerCase());
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + q.length)}</mark>
      {text.slice(index + q.length)}
    </>
  );
}

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { data } = useDataset<SearchIndexResponse>('search-index');
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<SearchEntry[] | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = data?.entries ?? [];
  const local = useMemo(() => localSearch(entries, query), [entries, query]);
  const results = remote ?? local;

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setRemote(null);
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!query.trim() || entries.length === 0) {
      setRemote(null);
      return;
    }
    if (DATA_SOURCE !== 'api') {
      setRemote(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchEntries(query, controller.signal)
        .then((items) => setRemote(items.slice(0, 16)))
        .catch(() => setRemote(null));
    }, 160);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, entries.length]);

  useEffect(() => {
    setActive(0);
  }, [query, results.length]);

  const openRoute = (entry: SearchEntry) => {
    navigate(entry.route);
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((value) => Math.min(value + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((value) => Math.max(value - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const entry = results[active];
      if (entry) openRoute(entry);
    } else if (event.key === 'Escape') {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={840}
      className="search-modal"
      title={null}
      closeIcon={null}
      styles={{ body: { padding: 0 } }}
    >
      <div className="search-box">
        <div className="search-box__input">
          <SearchOutlined />
          <Input
            ref={inputRef as never}
            variant="borderless"
            placeholder="搜索模块、流程、包名、行为或源码路径…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            aria-label="全站搜索"
            autoComplete="off"
          />
          <kbd>Esc</kbd>
        </div>

        {!query.trim() ? (
          <div className="search-empty">
            <p className="search-empty__label">试试这些入口</p>
            <div className="search-suggestions">
              {SUGGESTIONS.map((item) => (
                <button key={item} onClick={() => setQuery(item)}>
                  {item}
                </button>
              ))}
            </div>
            <p className="search-empty__hint">支持中文、英文标识符与源码路径；结果来自构建时索引。</p>
          </div>
        ) : results.length === 0 ? (
          <div className="search-empty">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配结果" />
          </div>
        ) : (
          <ul className="search-results" role="listbox" aria-label="搜索结果">
            {results.map((entry, index) => (
              <li key={entry.id}>
                <button
                  className={`search-result ${index === active ? 'is-active' : ''}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => openRoute(entry)}
                  role="option"
                  aria-selected={index === active}
                >
                  <span className={`search-result__type type-${entry.type}`}>{TYPE_LABELS[entry.type]}</span>
                  <span className="search-result__copy">
                    <strong>
                      <Highlight text={entry.title} query={query} />
                    </strong>
                    <small>
                      <Highlight text={entry.subtitle} query={query} />
                    </small>
                  </span>
                  <span className="search-result__enter">↵</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="search-foot">
          <span>↑↓ 选择</span>
          <span>↵ 打开</span>
          <span>
            <Tag bordered={false}>{DATA_SOURCE === 'api' ? '本地 API 索引' : '静态索引'}</Tag>
          </span>
        </div>
      </div>
    </Modal>
  );
}
