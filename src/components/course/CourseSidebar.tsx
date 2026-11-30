import { Link, useLocation } from 'react-router-dom';
import { COURSE_LESSON_COUNT, COURSE_META, COURSE_VOLUMES, isPathActive, lessonByPath } from '../../course';

export function CourseSidebar({
  variant = 'sidebar',
  onNavigate,
}: {
  variant?: 'sidebar' | 'drawer';
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  const active = lessonByPath(pathname);

  return (
    <aside className={`course-sidebar ${variant === 'drawer' ? 'course-sidebar--drawer' : ''}`} aria-label="课程目录">
      <Link className="course-sidebar__home" to="/" onClick={onNavigate}>
        <strong>Agnes Harness 源码解剖课</strong>
        <small>{COURSE_LESSON_COUNT} 讲 · 从提示到落账</small>
      </Link>

      {COURSE_VOLUMES.map((volume) => {
        const volumeActive = active?.volumeId === volume.id;
        return (
          <div className="course-vol" key={volume.id}>
            <Link
              className={`course-vol__head ${volumeActive ? 'is-active' : ''}`}
              to={volume.path}
              onClick={onNavigate}
            >
              <span className="course-vol__badge">{volume.badge}</span>
              {volume.title}
            </Link>
            <ul className="course-vol__lessons">
              {volume.lessons.map((item) => (
                <li className="course-lesson" key={item.key}>
                  <Link
                    className={isPathActive(pathname, item.path) ? 'is-active' : undefined}
                    to={item.path}
                    onClick={onNavigate}
                    title={item.title}
                  >
                    <span className="course-lesson__no">{item.no}</span>
                    <span>{item.short}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className="course-sidebar__meta">
        <span>{COURSE_META.counts.packages} packages</span>
        <span>{COURSE_META.license}</span>
      </div>
    </aside>
  );
}
