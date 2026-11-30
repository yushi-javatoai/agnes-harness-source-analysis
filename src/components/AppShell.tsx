import { useMemo, useState, type ReactNode } from 'react';
import { Button, Drawer, Grid, Layout, Menu, Tag, Tooltip } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  CompassOutlined,
  FolderOpenOutlined,
  MenuOutlined,
  MoonOutlined,
  NodeIndexOutlined,
  SearchOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDataset } from '../data/client';
import type { Overview } from '../data/types';
import { RepoMetaContext } from '../sourceLinks';
import { CommitBadge } from './ui';

const NAV_ITEMS = [
  { key: '/', label: '概览', icon: <CompassOutlined /> },
  { key: '/architecture/', label: '架构图谱', icon: <ApartmentOutlined /> },
  { key: '/modules/', label: '核心模块', icon: <AppstoreOutlined /> },
  { key: '/flows/', label: '关键流程', icon: <NodeIndexOutlined /> },
  { key: '/source-tree/', label: '源码地图', icon: <FolderOpenOutlined /> },
];

function selectedKey(pathname: string) {
  if (pathname === '/') return '/';
  const item = NAV_ITEMS.find(
    (nav) => pathname === nav.key || pathname === nav.key.replace(/\/$/, '') || pathname.startsWith(nav.key),
  );
  return item?.key ?? '/';
}

export function AppShell({
  children,
  mode,
  onToggleTheme,
  onOpenSearch,
}: {
  children: ReactNode;
  mode: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.lg;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: overview } = useDataset<Overview>('overview');

  const nav = useMemo(
    () => (
      <Menu
        mode="inline"
        selectedKeys={[selectedKey(location.pathname)]}
        items={NAV_ITEMS.map((item) => ({
          key: item.key,
          icon: item.icon,
          label: item.label,
        }))}
        onClick={({ key }) => {
          navigate(key);
          setDrawerOpen(false);
        }}
      />
    ),
    [location.pathname, navigate],
  );

  const brand = (
    <button className="brand" onClick={() => navigate('/')} aria-label="回到概览">
      <span className="brand__mark">A</span>
      <span className="brand__text">
        <strong>Agnes Harness</strong>
        <small>Source Analysis · 源码分析</small>
      </span>
    </button>
  );

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>
      <Layout className="app-layout">
        {!isMobile ? (
          <Layout.Sider width={268} className="app-sider" theme="light">
            <div className="sider-inner">
              {brand}
              <div className="sider-caption">
                <span className="sider-caption__line" />
                系统解剖图 · 2026
              </div>
              <nav aria-label="主导航">{nav}</nav>
              <div className="sider-foot">
                <div className="sider-foot__status">
                  <span className="status-dot" />
                  {overview?.status ?? 'developer preview'}
                </div>
                <div className="sider-foot__meta">
                  <span>{overview?.counts.packages ?? 70} packages</span>
                  <span>{overview?.license ?? 'Apache-2.0'}</span>
                </div>
                <CommitBadge commit={overview?.repo.sourceCommit} label="source" />
              </div>
            </div>
          </Layout.Sider>
        ) : null}

        <Layout className="app-main">
          <Layout.Header className="app-header">
            <div className="app-header__left">
              {isMobile ? (
                <Button
                  type="text"
                  aria-label="打开导航"
                  icon={<MenuOutlined />}
                  onClick={() => setDrawerOpen(true)}
                />
              ) : null}
              <div className="header-breadcrumb">
                <span className="header-breadcrumb__dot" />
                <span>{NAV_ITEMS.find((item) => item.key === selectedKey(location.pathname))?.label}</span>
                <span className="header-breadcrumb__sep">/</span>
                <span className="header-breadcrumb__muted">
                  {overview?.repo.sourceCommit?.slice(0, 8) ?? 'snapshot'}
                </span>
              </div>
            </div>
            <div className="app-header__right">
              <button className="search-trigger" onClick={onOpenSearch} aria-label="全站搜索">
                <SearchOutlined />
                <span className="search-trigger__label">搜索模块、流程与路径</span>
                <kbd>Ctrl K</kbd>
              </button>
              <Tooltip title={mode === 'light' ? '切换到夜间蓝图' : '切换到日间蓝图'}>
                <Button
                  type="text"
                  className="theme-toggle"
                  aria-label="切换主题"
                  icon={mode === 'light' ? <MoonOutlined /> : <SunOutlined />}
                  onClick={onToggleTheme}
                />
              </Tooltip>
              <Tag className="license-tag" bordered={false}>
                {overview?.license ?? 'Apache-2.0'}
              </Tag>
            </div>
          </Layout.Header>

          <Layout.Content className="app-content">
            <main id="main" className="main-canvas">
              <RepoMetaContext.Provider value={overview?.repo ?? null}>
                {children}
              </RepoMetaContext.Provider>
            </main>
            <footer className="app-footer">
              <span>Agnes Harness Source Analysis</span>
              <span className="app-footer__sep">·</span>
              <span>资料来自仓库文档与源码，构建时校验引用</span>
              <span className="app-footer__sep">·</span>
              <span>{overview?.repo.graphCommit?.slice(0, 10) ?? 'graph snapshot'}</span>
              <span className="app-footer__sep">·</span>
              <a
                className="app-footer__link"
                href="https://github.com/yushi-javatoai/agnes-harness-source-analysis"
                target="_blank"
                rel="noreferrer"
              >
                GitHub 开源仓库
              </a>
            </footer>
          </Layout.Content>
        </Layout>
      </Layout>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        width={300}
        title={brand}
        className="mobile-nav"
      >
        <nav aria-label="移动端主导航">{nav}</nav>
        <div className="sider-foot">
          <div className="sider-foot__meta">
            <span>{overview?.counts.packages ?? 70} packages</span>
            <span>{overview?.license ?? 'Apache-2.0'}</span>
          </div>
          <CommitBadge commit={overview?.repo.sourceCommit} label="source" />
        </div>
      </Drawer>
    </div>
  );
}
