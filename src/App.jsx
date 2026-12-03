import { Component, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { ProjectsProvider } from './store/projects';
import { ToastProvider } from './store/toast';
import DesktopGate from './ui/DesktopGate';
import { Spinner } from './ui';
import LandingPage from './pages/LandingPage';

const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const EditorPage = lazy(() => import('./pages/EditorPage'));
const PreviewPage = lazy(() => import('./pages/PreviewPage'));
const SharedViewPage = lazy(() => import('./pages/SharedViewPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ResumePage = lazy(() => import('./pages/ResumePage'));
const ResumesPage = lazy(() => import('./pages/ResumesPage'));

const isChunkError = (e) => /dynamically imported module|Loading chunk|Importing a module script failed/i.test(String(e?.message || e));

class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(error, info);
    // A page's code failed to download (new version deployed, or offline before it was cached):
    // reload once automatically — usually that's all it takes.
    if (isChunkError(error) && !sessionStorage.getItem('buildit:chunk-reload')) {
      sessionStorage.setItem('buildit:chunk-reload', '1');
      window.location.reload();
    }
  }
  render() {
    if (!this.state.error) return this.props.children;
    if (isChunkError(this.state.error)) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-paper p-8">
          <div className="max-w-md">
            <p className="font-display text-4xl text-ink">{navigator.onLine ? 'BuildIt was just updated.' : 'You’re offline.'}</p>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-700">
              {navigator.onLine
                ? 'This page needs the latest version. Reload to continue — your work is safe in this browser.'
                : 'This page hasn’t been saved for offline use yet. Reconnect and reload; your work is safe in this browser.'}
            </p>
            <div className="mt-6 flex gap-2">
              <button className="btn btn-md btn-primary" onClick={() => { sessionStorage.removeItem('buildit:chunk-reload'); window.location.reload(); }}>Reload</button>
              <a className="btn btn-md btn-secondary" href="/projects">My work</a>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-8">
        <div className="max-w-md">
          <p className="font-display text-4xl text-ink">Something broke.</p>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-700">
            Your work is saved in this browser and should be safe. Reloading usually fixes this.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-lg bg-white p-3 font-mono text-[12px] text-ink-700 ring-1 ring-ink/10">{String(this.state.error?.message || this.state.error)}</pre>
          <div className="mt-6 flex gap-2">
            <button className="btn btn-md btn-primary" onClick={() => window.location.reload()}>Reload</button>
            <a className="btn btn-md btn-secondary" href="/projects">My work</a>
          </div>
        </div>
      </div>
    );
  }
}

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-8 text-center">
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-600">404</p>
        <p className="mt-3 font-display text-5xl text-ink">This page doesn’t exist.</p>
        <Link to="/" className="btn btn-md btn-primary mt-8">Back to BuildIt</Link>
      </div>
    </div>
  );
}

const Fallback = () => (
  <div className="flex h-screen items-center justify-center bg-paper text-ink-600">
    <Spinner className="h-5 w-5" />
  </div>
);

// Portfolio pages (what visitors see) must work on phones; the builder itself is desktop-only.
const PUBLIC_PORTFOLIO = /^\/(view|preview|resume)(\/|$)/;

function Gate({ children }) {
  const { pathname } = useLocation();
  return PUBLIC_PORTFOLIO.test(pathname) ? children : <DesktopGate>{children}</DesktopGate>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ProjectsProvider>
          <Gate>
            <Suspense fallback={<Fallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/templates" element={<TemplatesPage />} />
                <Route path="/resumes" element={<ResumesPage />} />
                <Route path="/projects" element={<DashboardPage />} />
                <Route path="/editor/:id" element={<EditorPage />} />
                <Route path="/editor" element={<Navigate to="/projects" replace />} />
                <Route path="/preview/:id" element={<PreviewPage />} />
                <Route path="/view" element={<SharedViewPage />} />
                <Route path="/resume/:id" element={<ResumePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Gate>
        </ProjectsProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
