import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import DashboardLayout from './components/layout/DashboardLayout';
import Daily from './pages/Daily';
import Dashboard from './pages/dashboard/Dashboard';
import Posts from './pages/posts/Posts';
import CreatePost from './pages/posts/CreatePost';
import ContentCalendar from './pages/calendar/ContentCalendar';
import ConnectedAccounts from './pages/accounts/ConnectedAccounts';
import MediaLibrary from './pages/media/MediaLibrary';
import PublishingHistory from './pages/history/PublishingHistory';
import Analytics from './pages/analytics/Analytics';
import Notifications from './pages/notifications/Notifications';
import Settings from './pages/settings/Settings';
import NotFound from './pages/NotFound';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function AppRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/daily" element={<Daily />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/posts" element={<Posts />} />
        <Route path="/posts/new" element={<CreatePost />} />
        <Route path="/posts/:id/edit" element={<CreatePost />} />
        <Route path="/calendar" element={<ContentCalendar />} />
        <Route path="/accounts" element={<ConnectedAccounts />} />
        <Route path="/media" element={<MediaLibrary />} />
        <Route path="/history" element={<PublishingHistory />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="bottom-right" toastOptions={{ duration: 3500 }} />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
