import { useMemo, useState, type ReactNode } from 'react';
import { Drawer } from 'antd';
import { MenuOutlined, SearchOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { COURSE_LESSON_COUNT, COURSE_META } from '../../course';
import { CourseSidebar } from './CourseSidebar';

const SITE_REPO = 'https://github.com/yushi-javatoai/agnes-harness-source-analysis';

const NAV = [
  { label: '课程地图', to: '/#course-map', match: (path: string) => path === '/' || path.startsWith('/overview') },
  { label: '架构图谱', to: '/architecture/', match: (path: string) => path.startsWith('/architecture') },
  { label: '核心模块', to: '/modules/', match: (path: string) => path.startsWith('/modules') },
  { label: '关键流程', to: '/flows/', match: (path: string) => path.startsWith('/flows') },
  { label: '源码地图', to: '/source-tree/', match: (path: string) => path.startsWith('/source-tree') },
];

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link className="brand" to="/" aria-label="回到课程首页" onClick={onClick}>
      <span className="brand__mark">A</span>
      <span className="brand__text">
        <strong>Agnes Harness</strong>
        <small>源码解剖课 · Source Analysis</small>
      </span>
    </Link>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="footer-brand">
            <span className="footer-brand__mark">A</span>
            <div>
              <div className="footer-brand__title">
                Agnes Harness <span>源码解剖课</span>
              </div>
              <p className="footer-brand__note">
                {COURSE_META.description}
              </p>
            </div>
          </div>
          <div className="footer-col">
            <h3>课程</h3>
            <ul>
              <li><Link to="/#course-map">课程地图</Link></li>
              <li><Link to="/overview/">系统一览</Link></li>
              <li><Link to="/architecture/">架构图谱</Link></li>
              <li><Link to="/overview/">{COURSE_LESSON_COUNT} 讲目录</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h3>深入</h3>
            <ul>
              <li><Link to="/modules/">核心模块</Link></li>
              <li><Link to="/flows/">关键流程</Link></li>
              <li><Link to="/source-tree/">源码地图</Link></li>
              <li>
                <a href={SITE_REPO} target="_blank" rel="noreferrer">
                  GitHub 开源仓库
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-meta">
          <span>{COURSE_META.counts.packages} packages</span>
          <span>{COURSE_META.counts.modules} modules</span>
          <span>{COURSE_META.counts.flows} flows</span>
          <span>{COURSE_META.license}</span>
          <span>source {COURSE_META.repo.sourceCommit?.slice(0, 10) ?? 'snapshot'}</span>
          <span>资料来自仓库文档与源码，构建时逐条校验引用</span>
        </div>
      </div>
    </footer>
  );
}

export function SiteChrome({
  children,
  onOpenSearch,
}: {
  children: ReactNode;
  onOpenSearch: () => void;
}) {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const path = location.pathname;

  const nav = useMemo(
    () =>
      NAV.map((item) => (
        <Link key={item.to} to={item.to} className={item.match(path) ? 'is-active' : undefined}>
          {item.label}
        </Link>
      )),
    [path],
  );

  return (
    <div className="course-root">
      <header className="site-header">
        <div className="site-header__inner">
          <Brand />
          <nav className="site-nav" aria-label="主导航">
            {nav}
          </nav>
          <div className="site-header__actions">
            <button className="header-search" type="button" onClick={onOpenSearch} aria-label="搜索课程">
              <SearchOutlined />
              <span className="header-search__label">搜索课程</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Link className="header-cta" to="/overview/">
              从第 1 讲出发
            </Link>
            <button
              className="header-icon-button"
              type="button"
              aria-label="打开课程目录"
              onClick={() => setDrawerOpen(true)}
            >
              <MenuOutlined />
            </button>
          </div>
        </div>
      </header>

      <div className="site-main">{children}</div>
      <SiteFooter />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        width={320}
        className="mobile-nav"
        title={<Brand onClick={() => setDrawerOpen(false)} />}
      >
        <CourseSidebar variant="drawer" onNavigate={() => setDrawerOpen(false)} />
      </Drawer>
    </div>
  );
}
