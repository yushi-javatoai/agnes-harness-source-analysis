import { useEffect, useMemo, useState } from 'react';
import { App as AntApp, ConfigProvider, theme } from 'antd';
import { XProvider } from '@ant-design/x';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { SearchModal } from './components/SearchModal';
import { OverviewPage } from './routes/OverviewPage';
import { ArchitecturePage } from './routes/ArchitecturePage';
import { ModulesPage } from './routes/ModulesPage';
import { ModuleDetailPage } from './routes/ModuleDetailPage';
import { FlowsPage } from './routes/FlowsPage';
import { FlowDetailPage } from './routes/FlowDetailPage';
import { SourceTreePage } from './routes/SourceTreePage';
import { NotFoundPage } from './routes/NotFoundPage';
import { ThemeContext, type ThemeMode } from './theme';

function initialTheme(): ThemeMode {
  const stored = window.localStorage.getItem('agh-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);
  return null;
}

export function App() {
  const [mode, setMode] = useState<ThemeMode>(initialTheme);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.classList.toggle('dark', mode === 'dark');
    window.localStorage.setItem('agh-theme', mode);
  }, [mode]);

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

  const themeConfig = useMemo(
    () => ({
      algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        colorPrimary: mode === 'dark' ? '#8A93FF' : '#4F5BD5',
        colorInfo: mode === 'dark' ? '#8A93FF' : '#4F5BD5',
        colorSuccess: '#3C8C5A',
        colorWarning: '#C77B35',
        colorError: '#B04A4A',
        borderRadius: 12,
        fontFamily:
          "'Inter', 'Segoe UI Variable Text', 'Segoe UI', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', system-ui, -apple-system, sans-serif",
        fontSize: 15,
        fontSizeSM: 13,
        fontSizeLG: 17,
        controlHeight: 40,
        controlHeightSM: 32,
        controlHeightLG: 48,
        colorBgBase: mode === 'dark' ? '#0E131A' : '#F7F4EC',
        colorTextBase: mode === 'dark' ? '#E7EBF2' : '#171B21',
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
          itemSelectedBg: mode === 'dark' ? 'rgba(138,147,255,.16)' : 'rgba(79,91,213,.1)',
          itemSelectedColor: mode === 'dark' ? '#B6BCFF' : '#3B46B8',
        },
        Modal: {
          contentBg: mode === 'dark' ? '#111821' : '#FBF9F3',
          headerBg: 'transparent',
        },
        Drawer: {
          colorBgElevated: mode === 'dark' ? '#111821' : '#FBF9F3',
        },
        Tree: {
          nodeSelectedBg: mode === 'dark' ? 'rgba(138,147,255,.16)' : 'rgba(79,91,213,.1)',
        },
      },
    }),
    [mode],
  );

  return (
    <ThemeContext.Provider value={mode}>
      <ConfigProvider theme={themeConfig}>
        <XProvider>
          <AntApp>
            <BrowserRouter>
              <ScrollToTop />
              <AppShell
              mode={mode}
                onToggleTheme={() => setMode((value) => (value === 'light' ? 'dark' : 'light'))}
                onOpenSearch={() => setSearchOpen(true)}
              >
                <Routes>
                  <Route index element={<OverviewPage onOpenSearch={() => setSearchOpen(true)} />} />
                  <Route path="architecture" element={<ArchitecturePage />} />
                  <Route path="modules" element={<ModulesPage />} />
                  <Route path="modules/:id" element={<ModuleDetailPage />} />
                  <Route path="flows" element={<FlowsPage />} />
                  <Route path="flows/:id" element={<FlowDetailPage />} />
                  <Route path="source-tree" element={<SourceTreePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </AppShell>
              <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
            </BrowserRouter>
          </AntApp>
        </XProvider>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}
