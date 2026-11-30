import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { lessonNeighbors } from '../../course';
import { CourseSidebar } from './CourseSidebar';
import { LessonRail, type RailTocItem } from './LessonRail';

function LessonNav() {
  const { pathname } = useLocation();
  const { prev, next } = lessonNeighbors(pathname);
  if (!prev && !next) return null;

  return (
    <nav className="lesson-nav" aria-label="课程导航">
      {prev ? (
        <Link to={prev.path} className="prev">
          <small>上一讲 · {prev.no}</small>
          <strong>{prev.title}</strong>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link to={next.path} className="next">
          <small>下一讲 · {next.no}</small>
          <strong>{next.title}</strong>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function LessonLayout({
  hero,
  toc,
  facts,
  commit,
  wide = false,
  children,
}: {
  hero?: ReactNode;
  toc?: RailTocItem[];
  facts?: ReactNode;
  commit?: string | null;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`course-layout ${wide ? 'course-layout--panorama' : ''}`.trim()}>
      <CourseSidebar />
      <main id="main" className="course-content">
        {hero}
        {children}
        <LessonNav />
      </main>
      {!wide && toc?.length ? <LessonRail toc={toc} facts={facts} commit={commit} /> : null}
    </div>
  );
}
