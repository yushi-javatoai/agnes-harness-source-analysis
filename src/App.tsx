import { useEffect, useMemo, useState } from 'react';
import { App as AntApp, ConfigProvider, theme } from 'antd';
import { XProvider } from '@ant-design/x';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SiteChrome } from './components/course/SiteChrome';
import { SearchContext } from './components/course/SearchContext';
import { SearchModal } from './components/SearchModal';
import { COURSE_META } from './course';
import { RepoMetaContext } from './sourceLinks';
import { CourseHomePage } from './routes/CourseHomePage';
import { OverviewPage } from './routes/OverviewPage';
import { ArchitecturePage } from './routes/ArchitecturePage';
import { ModulesPage } from './routes/ModulesPage';
import { ModuleDetailPage } from './routes/ModuleDetailPage';
import { FlowsPage } from './routes/FlowsPage';
import { FlowDetailPage } from './routes/FlowDetailPage';
import { SourceTreePage } from './routes/SourceTreePage';
import { NotFoundPage } from './routes/NotFoundPage';

const ROUTER_BASE =
  import.meta.env.BASE_URL === '/' ? '/' : import.meta.env.BASE_URL.replace(/\/$/, '');

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, location.hash]);
  return null;
}

const THEME_CONFIG = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: '#C0481E',
    colorInfo: '#3E6B8F',
    colorSuccess: '#4F7A4A',
    colorWarning: '#B5721F',
    colorError: '#A83F2A',
    colorBgBase: '#F5EDDB',
    colorBgContainer: '#FFFDF8',
    colorBgElevated: '#FFFFFF',
    colorTextBase: '#1C1C1C',
    colorText: '#1C1C1C',
    colorTextSecondary: '#57544E',
    colorTextTertiary: '#8C8676',
    colorBorder: '#D8CEB6',
    colorBorderSecondary: '#E7DFCB',
    borderRadius: 10,
    fontFamily:
      "'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
    fontSize: 16,
    fontSizeSM: 13,
    fontSizeLG: 18,
    lineHeight: 1.75,
    controlHeight: 42,
    controlHeightSM: 34,
    controlHeightLG: 50,
  },
  components: {
    Layout: {
      headerBg: 'transparent',
      siderBg: 'transparent',
      bodyBg: 'transparent',
    },
    Menu: {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemSelectedBg: 'rgba(250, 201, 74, 0.34)',
      itemSelectedColor: '#9A3010',
    },
    Modal: {
      contentBg: '#FFFDF8',
      headerBg: 'transparent',
    },
    Drawer: {
      colorBgElevated: '#F5EDDB',
    },
    Tree: {
      nodeSelectedBg: '#FBE6C7',
      nodeHoverBg: '#F5EDDB',
    },
  },
};

export function App() {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const search = useMemo(() => ({ openSearch: () => setSearchOpen(true) }), []);

  return (
    <ConfigProvider theme={THEME_CONFIG}>
      <XProvider>
        <AntApp>
          <BrowserRouter basename={ROUTER_BASE}>
            <ScrollToTop />
            <SearchContext.Provider value={search}>
              <RepoMetaContext.Provider value={COURSE_META.repo}>
                <SiteChrome onOpenSearch={() => setSearchOpen(true)}>
                  <Routes>
                    <Route index element={<CourseHomePage />} />
                    <Route path="overview" element={<OverviewPage />} />
                    <Route path="architecture" element={<ArchitecturePage />} />
                    <Route path="modules" element={<ModulesPage />} />
                    <Route path="modules/:id" element={<ModuleDetailPage />} />
                    <Route path="flows" element={<FlowsPage />} />
                    <Route path="flows/:id" element={<FlowDetailPage />} />
                    <Route path="source-tree" element={<SourceTreePage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </SiteChrome>
                <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
              </RepoMetaContext.Provider>
            </SearchContext.Provider>
          </BrowserRouter>
        </AntApp>
      </XProvider>
    </ConfigProvider>
  );
}
