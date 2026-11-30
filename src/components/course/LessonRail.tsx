import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CommitBadge } from '../ui';

export interface RailTocItem {
  id: string;
  label: string;
}

function useSectionSpy(items: RailTocItem[]) {
  const signature = items.map((item) => item.id).join('|');
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    const ids = signature.split('|').filter(Boolean);
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => Boolean(node));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-96px 0px -58% 0px', threshold: [0, 0.2, 1] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [signature]);

  return active;
}

export function LessonRail({
  title = '本讲目录',
  toc,
  facts,
  commit,
}: {
  title?: string;
  toc: RailTocItem[];
  facts?: ReactNode;
  commit?: string | null;
}) {
  const active = useSectionSpy(toc);

  return (
    <aside className="course-rail" aria-label={title}>
      <div className="rail-block">
        <div className="rail-block__head">{title}</div>
        <nav className="rail-toc">
          {toc.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={active === item.id ? 'is-active' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="rail-block">
        <div className="rail-block__head">快照</div>
        <div className="rail-facts">
          {facts}
          {commit ? <CommitBadge commit={commit} label="source" /> : null}
        </div>
        <Link className="rail-cta" to="/source-tree/">
          在源码地图中查看
        </Link>
      </div>
    </aside>
  );
}
