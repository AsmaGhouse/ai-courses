import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { AdminPage } from './features/admin-content/AdminPage';
import { AuthPage } from './features/auth/AuthPage';
import { CatalogPage } from './features/catalog/CatalogPage';
import { CourseOverviewPage } from './features/learning/CourseOverviewPage';
import { LessonPlayerPage } from './features/lesson-player/LessonPlayerPage';
import { DashboardPage } from './features/progress/DashboardPage';
import { apiClient } from './services/apiClient';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function AppShell() {
  const qc = useQueryClient();
  const { data: user = null } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => apiClient.me(),
  });

  function refreshAuth() {
    qc.invalidateQueries({ queryKey: ['current-user'] });
    qc.invalidateQueries({ queryKey: ['my-enrollments'] });
    qc.invalidateQueries({ queryKey: ['progress'] });
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-b from-slate-50 via-white to-indigo-50/40 text-slate-900">
      <Navbar user={user} onAuthChange={refreshAuth} />
      <main className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/auth" element={<AuthPage onSuccess={refreshAuth} />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/courses/:courseId" element={<CourseOverviewPage user={user} />} />
          <Route path="/learn/:courseId/:lessonId" element={<LessonPlayerPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </QueryClientProvider>
  );
}

export default App;
