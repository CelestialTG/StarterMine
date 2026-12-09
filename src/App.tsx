import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { PageLoader } from './components/ui/PageLoader';
import { asset } from './lib/paths';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Roster = lazy(() => import('./pages/Roster'));
const Charter = lazy(() => import('./pages/Charter'));
const Apply = lazy(() => import('./pages/Apply'));
const ApplyForm = lazy(() => import('./pages/ApplyForm'));
const Stats = lazy(() => import('./pages/Stats'));
const News = lazy(() => import('./pages/News'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Мгновенный скролл наверх при смене маршрута */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter basename={asset('').replace(/\/$/, '') || '/'}>
      <ScrollToTop />
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" className="flex-1">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/roster" element={<Roster />} />
              <Route path="/charter" element={<Charter />} />
              <Route path="/apply" element={<Apply />} />
              <Route path="/apply/form" element={<ApplyForm />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/news" element={<News />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
